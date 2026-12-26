import { db } from '../../db/database';
import type {
  Exercise,
  PresetExerciseItem,
  SessionExerciseBlock,
  SetLog,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../../types/workout';
import {
  generateId,
  getLocalDateISO,
  parseMinTargetReps,
} from '../../utils/calculations';

interface CarryOverDefaults {
  sets: SetLog[];
  machineSettingNote?: string;
}

/**
 * Queries the most recent completed session containing `exerciseId`
 * and returns carry-over set defaults (weight, reps, unit, machineSetting, or cardio stats).
 */
export async function findLastExerciseCarryOver(
  exerciseId: string
): Promise<CarryOverDefaults | null> {
  const completedSessions = await db.sessions
    .where('status')
    .equals('completed')
    .toArray();

  completedSessions.sort((a, b) =>
    (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
  );

  for (const session of completedSessions) {
    const matchingBlock = session.blocks.find((b) => b.exerciseId === exerciseId);
    const matchingSets = session.sets.filter(
      (s) => s.exerciseId === exerciseId && s.completed && !s.isWarmup
    );
    if (matchingSets.length > 0 || matchingBlock) {
      return {
        sets: matchingSets,
        machineSettingNote:
          matchingBlock?.machineSettingNote ??
          matchingSets.find((s) => s.machineSetting)?.machineSetting,
      };
    }
  }
  return null;
}

export function buildInitialSetsForBlock(params: {
  blockId: string;
  exercise: Exercise;
  targetSets: number;
  targetRepRange?: string;
  fallbackWeight?: number;
  fallbackUnit: WeightUnit;
  carryOver: CarryOverDefaults | null;
}): SetLog[] {
  const {
    blockId,
    exercise,
    targetSets,
    targetRepRange,
    fallbackWeight,
    fallbackUnit,
    carryOver,
  } = params;

  const historySets = carryOver?.sets ?? [];

  if (exercise.isCardio) {
    const prev = historySets[0];
    return [
      {
        id: generateId('set'),
        sessionExerciseId: blockId,
        exerciseId: exercise.id,
        setNumber: 1,
        side: 'both',
        unit: fallbackUnit,
        durationSec: prev?.durationSec ?? 900, // 15 min default
        speed: prev?.speed,
        inclinePct: prev?.inclinePct,
        distance: prev?.distance,
        machineSetting: carryOver?.machineSettingNote,
        completed: false,
      },
    ];
  }

  const defaultReps = parseMinTargetReps(targetRepRange);
  const count = Math.max(1, targetSets);
  const result: SetLog[] = [];

  if (exercise.loadMode === 'unilateral') {
    const prevL = historySets.filter((s) => s.side === 'L');
    const prevR = historySets.filter((s) => s.side === 'R');
    const fallbackHist = historySets[0];

    for (let i = 1; i <= count; i++) {
      const refL = prevL[i - 1] ?? prevL[prevL.length - 1] ?? fallbackHist;
      const refR = prevR[i - 1] ?? prevR[prevR.length - 1] ?? fallbackHist;
      result.push({
        id: generateId('set'),
        sessionExerciseId: blockId,
        exerciseId: exercise.id,
        setNumber: i,
        side: 'L',
        weight: refL?.weight ?? fallbackWeight,
        unit: refL?.unit ?? fallbackUnit,
        reps: refL?.reps ?? defaultReps,
        machineSetting: carryOver?.machineSettingNote,
        completed: false,
      });
      result.push({
        id: generateId('set'),
        sessionExerciseId: blockId,
        exerciseId: exercise.id,
        setNumber: i,
        side: 'R',
        weight: refR?.weight ?? refL?.weight ?? fallbackWeight,
        unit: refR?.unit ?? refL?.unit ?? fallbackUnit,
        reps: refR?.reps ?? refL?.reps ?? defaultReps,
        machineSetting: carryOver?.machineSettingNote,
        completed: false,
      });
    }
    return result;
  }

  for (let i = 1; i <= count; i++) {
    const ref = historySets[i - 1] ?? historySets[historySets.length - 1];
    result.push({
      id: generateId('set'),
      sessionExerciseId: blockId,
      exerciseId: exercise.id,
      setNumber: i,
      side: 'both',
      weight: ref?.weight ?? fallbackWeight,
      unit: ref?.unit ?? fallbackUnit,
      reps: ref?.reps ?? defaultReps,
      machineSetting: carryOver?.machineSettingNote,
      completed: false,
    });
  }
  return result;
}

export async function startSessionFromPreset(
  preset: WorkoutPreset,
  exerciseMap: Map<string, Exercise>,
  defaultUnit: WeightUnit
): Promise<WorkoutSession> {
  const now = new Date().toISOString();
  const blocks: SessionExerciseBlock[] = [];
  const sets: SetLog[] = [];

  for (let idx = 0; idx < preset.items.length; idx++) {
    const item: PresetExerciseItem = preset.items[idx];
    const exercise = exerciseMap.get(item.exerciseId);
    if (!exercise) continue;

    const carryOver = await findLastExerciseCarryOver(exercise.id);
    const blockId = generateId('blk');

    blocks.push({
      id: blockId,
      exerciseId: exercise.id,
      targetSets: item.targetSets,
      targetRepRange: item.targetRepRange,
      restSec: item.restSec ?? exercise.defaultRestSec,
      machineSettingNote: carryOver?.machineSettingNote ?? item.notes,
      order: idx,
    });

    const initialSets = buildInitialSetsForBlock({
      blockId,
      exercise,
      targetSets: item.targetSets,
      targetRepRange: item.targetRepRange,
      fallbackWeight: item.defaultWeight,
      fallbackUnit: item.unit ?? defaultUnit,
      carryOver,
    });
    sets.push(...initialSets);
  }

  const session: WorkoutSession = {
    id: generateId('sess'),
    dateISO: getLocalDateISO(),
    title: preset.name,
    presetId: preset.id,
    location: preset.location === 'gym' ? 'gym' : 'home',
    status: 'in_progress',
    blocks,
    sets,
    startedAt: now,
  };

  await db.sessions.put(session);
  return session;
}

export async function startBlankGymSession(): Promise<WorkoutSession> {
  const now = new Date().toISOString();
  const session: WorkoutSession = {
    id: generateId('sess'),
    dateISO: getLocalDateISO(),
    title: 'Gym Session',
    location: 'gym',
    status: 'in_progress',
    blocks: [],
    sets: [],
    startedAt: now,
  };

  await db.sessions.put(session);
  return session;
}

export async function addExerciseToSession(
  session: WorkoutSession,
  exercise: Exercise,
  defaultUnit: WeightUnit
): Promise<WorkoutSession> {
  const carryOver = await findLastExerciseCarryOver(exercise.id);
  const blockId = generateId('blk');
  const nextOrder =
    session.blocks.length > 0
      ? Math.max(...session.blocks.map((b) => b.order)) + 1
      : 0;

  const newBlock: SessionExerciseBlock = {
    id: blockId,
    exerciseId: exercise.id,
    targetSets: exercise.isCardio ? 1 : 3,
    targetRepRange: exercise.isCardio ? undefined : '10-12',
    restSec: exercise.defaultRestSec,
    machineSettingNote: carryOver?.machineSettingNote,
    order: nextOrder,
  };

  const newSets = buildInitialSetsForBlock({
    blockId,
    exercise,
    targetSets: exercise.isCardio ? 1 : 3,
    targetRepRange: exercise.isCardio ? undefined : '10-12',
    fallbackWeight: undefined,
    fallbackUnit: defaultUnit,
    carryOver,
  });

  const updated: WorkoutSession = {
    ...session,
    blocks: [...session.blocks, newBlock],
    sets: [...session.sets, ...newSets],
  };
  await db.sessions.put(updated);
  return updated;
}

/**
 * Non-destructively swaps an exercise block inside the active session only.
 * Sets swappedFromExerciseId without modifying any preset in IndexedDB.
 */
export async function swapExerciseInSession(
  session: WorkoutSession,
  blockId: string,
  replacement: Exercise,
  defaultUnit: WeightUnit
): Promise<WorkoutSession> {
  const existingBlock = session.blocks.find((b) => b.id === blockId);
  if (!existingBlock) return session;

  const carryOver = await findLastExerciseCarryOver(replacement.id);
  const originalExerciseId =
    existingBlock.swappedFromExerciseId ?? existingBlock.exerciseId;

  const updatedBlock: SessionExerciseBlock = {
    ...existingBlock,
    exerciseId: replacement.id,
    swappedFromExerciseId:
      originalExerciseId === replacement.id ? undefined : originalExerciseId,
    restSec: replacement.defaultRestSec,
    machineSettingNote: carryOver?.machineSettingNote ?? existingBlock.machineSettingNote,
  };

  const existingWeight = session.sets.find(
    (s) => s.sessionExerciseId === blockId && s.weight !== undefined
  )?.weight;
  const existingUnit =
    session.sets.find((s) => s.sessionExerciseId === blockId)?.unit ??
    defaultUnit;

  const replacementSets = buildInitialSetsForBlock({
    blockId,
    exercise: replacement,
    targetSets: existingBlock.targetSets ?? 3,
    targetRepRange: existingBlock.targetRepRange,
    fallbackWeight: existingWeight,
    fallbackUnit: existingUnit,
    carryOver,
  });

  const updated: WorkoutSession = {
    ...session,
    blocks: session.blocks.map((b) => (b.id === blockId ? updatedBlock : b)),
    sets: [
      ...session.sets.filter((s) => s.sessionExerciseId !== blockId),
      ...replacementSets,
    ],
  };

  await db.sessions.put(updated);
  return updated;
}
