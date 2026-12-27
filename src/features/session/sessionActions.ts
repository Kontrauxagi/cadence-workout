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
  getSetTag,
  isNonWorkingSetTag,
  parseMinTargetReps,
} from '../../utils/calculations';

interface CarryOverDefaults {
  sets: SetLog[];
  machineSettingNote?: string;
  pulleyRatio?: SessionExerciseBlock['pulleyRatio'];
  attachment?: SessionExerciseBlock['attachment'];
  baseWeightLb?: number;
  fromSamePreset: boolean;
}

/**
 * Queries completed sessions for carry-over defaults:
 * - Prefers the most recent completed session matching `presetId` first (keeps Day A 3×12–15 separate from Day B 2×12–15).
 * - Excludes 'warmup' and 'test' sets so exploratory test sets never corrupt future defaults.
 */
export async function findLastExerciseCarryOver(
  exerciseId: string,
  presetId?: string
): Promise<CarryOverDefaults | null> {
  const completedSessions = await db.sessions
    .where('status')
    .equals('completed')
    .toArray();

  completedSessions.sort((a, b) =>
    (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
  );

  const searchOrder = presetId
    ? [
        ...completedSessions
          .filter((s) => s.presetId === presetId)
          .map((s) => ({ s, same: true })),
        ...completedSessions
          .filter((s) => s.presetId !== presetId)
          .map((s) => ({ s, same: false })),
      ]
    : completedSessions.map((s) => ({ s, same: false }));

  for (const { s: session, same } of searchOrder) {
    const matchingBlock = session.blocks.find((b) => b.exerciseId === exerciseId);
    const matchingSets = session.sets.filter((set) => {
      if (set.exerciseId !== exerciseId || !set.completed) return false;
      const tag = getSetTag(set);
      if (isNonWorkingSetTag(tag)) return false;
      if (tag === 'drop' || tag === 'myo_mini') return false;
      return true;
    });
    if (matchingSets.length > 0 || matchingBlock) {
      return {
        sets: matchingSets,
        machineSettingNote:
          matchingBlock?.machineSettingNote ??
          matchingSets.find((st) => st.machineSetting)?.machineSetting,
        pulleyRatio: matchingBlock?.pulleyRatio,
        attachment: matchingBlock?.attachment,
        baseWeightLb: matchingBlock?.baseWeightLb,
        fromSamePreset: same,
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
  userBodyweightLb?: number;
}): SetLog[] {
  const {
    blockId,
    exercise,
    targetSets,
    targetRepRange,
    fallbackWeight,
    fallbackUnit,
    carryOver,
    userBodyweightLb,
  } = params;

  const historySets = carryOver?.sets ?? [];
  const loadMode = exercise.defaultLoadMode ?? exercise.loadMode;

  if (exercise.isCardio || exercise.mechanism === 'cardio_console') {
    const prev = historySets[0];
    return [
      {
        id: generateId('set'),
        sessionExerciseId: blockId,
        exerciseId: exercise.id,
        setNumber: 1,
        setTag: 'working',
        side: 'both',
        unit: fallbackUnit,
        durationSec: prev?.durationSec ?? 900,
        speed: prev?.speed,
        speedMphOrKph: prev?.speedMphOrKph ?? prev?.speed,
        inclinePct: prev?.inclinePct,
        distance: prev?.distance,
        distanceMeters: prev?.distanceMeters,
        splitSec: prev?.splitSec,
        wattsAvg: prev?.wattsAvg,
        floors: prev?.floors,
        calories: prev?.calories,
        cadenceOrSpm: prev?.cadenceOrSpm,
        levelOrDamper: prev?.levelOrDamper,
        machineSetting: carryOver?.machineSettingNote,
        completed: false,
      },
    ];
  }

  const defaultReps = parseMinTargetReps(targetRepRange);
  const count = Math.max(1, targetSets);
  const result: SetLog[] = [];
  const baseSnapshot =
    loadMode === 'plates_plus_base'
      ? carryOver?.baseWeightLb ?? exercise.defaultBaseWeightLb
      : loadMode === 'assisted_bw' || loadMode === 'weighted_bw'
      ? userBodyweightLb
      : undefined;

  if (loadMode === 'unilateral') {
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
        setTag: 'working',
        side: 'L',
        weight: refL?.weight ?? fallbackWeight,
        baseWeightSnapshot: baseSnapshot,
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
        setTag: 'working',
        side: 'R',
        weight: refR?.weight ?? refL?.weight ?? fallbackWeight,
        baseWeightSnapshot: baseSnapshot,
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
      setTag: 'working',
      side: 'both',
      weight: ref?.weight ?? fallbackWeight,
      baseWeightSnapshot: ref?.baseWeightSnapshot ?? baseSnapshot,
      microAddOnWeight: ref?.microAddOnWeight,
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
  defaultUnit: WeightUnit,
  options?: { userBodyweightLb?: number; equipmentProfileId?: string }
): Promise<WorkoutSession> {
  const now = new Date().toISOString();
  const blocks: SessionExerciseBlock[] = [];
  const sets: SetLog[] = [];

  for (let idx = 0; idx < preset.items.length; idx++) {
    const item: PresetExerciseItem = preset.items[idx];
    const exercise = exerciseMap.get(item.exerciseId);
    if (!exercise) continue;

    const carryOver = await findLastExerciseCarryOver(exercise.id, preset.id);
    const blockId = generateId('blk');

    blocks.push({
      id: blockId,
      exerciseId: exercise.id,
      targetSets: item.targetSets,
      targetRepRange: item.targetRepRange,
      restSec: item.restSec ?? exercise.defaultRestSec,
      machineSettingNote: carryOver?.machineSettingNote ?? item.notes,
      pulleyRatio: carryOver?.pulleyRatio ?? exercise.defaultPulleyRatio,
      attachment: carryOver?.attachment ?? exercise.defaultAttachment,
      baseWeightLb: carryOver?.baseWeightLb ?? exercise.defaultBaseWeightLb,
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
      userBodyweightLb: options?.userBodyweightLb,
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
    mode: 'live',
    equipmentProfileId:
      options?.equipmentProfileId ??
      (preset.location === 'gym' ? 'profile-gym' : 'profile-home'),
    userBodyweightSnapshotLb: options?.userBodyweightLb,
    blocks,
    sets,
    startedAt: now,
  };

  await db.sessions.put(session);
  return session;
}

export async function startBlankGymSession(options?: {
  userBodyweightLb?: number;
  equipmentProfileId?: string;
}): Promise<WorkoutSession> {
  const now = new Date().toISOString();
  const session: WorkoutSession = {
    id: generateId('sess'),
    dateISO: getLocalDateISO(),
    title: 'Gym Session',
    location: 'gym',
    status: 'in_progress',
    mode: 'live',
    equipmentProfileId: options?.equipmentProfileId ?? 'profile-gym',
    userBodyweightSnapshotLb: options?.userBodyweightLb,
    blocks: [],
    sets: [],
    startedAt: now,
  };

  await db.sessions.put(session);
  return session;
}

export async function startQuickLogSession(options?: {
  dateISO?: string;
  userBodyweightLb?: number;
  equipmentProfileId?: string;
}): Promise<WorkoutSession> {
  const now = new Date().toISOString();
  const session: WorkoutSession = {
    id: generateId('sess'),
    dateISO: options?.dateISO ?? getLocalDateISO(),
    title: 'Quick Log',
    location: 'home',
    status: 'in_progress',
    mode: 'quick_log',
    equipmentProfileId: options?.equipmentProfileId ?? 'profile-home',
    userBodyweightSnapshotLb: options?.userBodyweightLb,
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
  defaultUnit: WeightUnit,
  userBodyweightLb?: number
): Promise<WorkoutSession> {
  const carryOver = await findLastExerciseCarryOver(exercise.id, session.presetId);
  const blockId = generateId('blk');
  const nextOrder =
    session.blocks.length > 0
      ? Math.max(...session.blocks.map((b) => b.order)) + 1
      : 0;
  const isCardio = Boolean(exercise.isCardio || exercise.mechanism === 'cardio_console');

  const newBlock: SessionExerciseBlock = {
    id: blockId,
    exerciseId: exercise.id,
    targetSets: isCardio ? 1 : 3,
    targetRepRange: isCardio ? undefined : '10-12',
    restSec: exercise.defaultRestSec,
    machineSettingNote: carryOver?.machineSettingNote,
    pulleyRatio: carryOver?.pulleyRatio ?? exercise.defaultPulleyRatio,
    attachment: carryOver?.attachment ?? exercise.defaultAttachment,
    baseWeightLb: carryOver?.baseWeightLb ?? exercise.defaultBaseWeightLb,
    order: nextOrder,
  };

  const newSets = buildInitialSetsForBlock({
    blockId,
    exercise,
    targetSets: isCardio ? 1 : 3,
    targetRepRange: isCardio ? undefined : '10-12',
    fallbackWeight: undefined,
    fallbackUnit: defaultUnit,
    carryOver,
    userBodyweightLb: session.userBodyweightSnapshotLb ?? userBodyweightLb,
  });

  const updated: WorkoutSession = {
    ...session,
    blocks: [...session.blocks, newBlock],
    sets: [...session.sets, ...newSets],
  };
  await db.sessions.put(updated);
  return updated;
}

export async function swapExerciseInSession(
  session: WorkoutSession,
  blockId: string,
  replacement: Exercise,
  defaultUnit: WeightUnit,
  userBodyweightLb?: number
): Promise<WorkoutSession> {
  const existingBlock = session.blocks.find((b) => b.id === blockId);
  if (!existingBlock) return session;

  const carryOver = await findLastExerciseCarryOver(replacement.id, session.presetId);
  const originalExerciseId =
    existingBlock.swappedFromExerciseId ?? existingBlock.exerciseId;

  const updatedBlock: SessionExerciseBlock = {
    ...existingBlock,
    exerciseId: replacement.id,
    swappedFromExerciseId:
      originalExerciseId === replacement.id ? undefined : originalExerciseId,
    restSec: replacement.defaultRestSec,
    machineSettingNote: carryOver?.machineSettingNote ?? existingBlock.machineSettingNote,
    pulleyRatio: carryOver?.pulleyRatio ?? replacement.defaultPulleyRatio,
    attachment: carryOver?.attachment ?? replacement.defaultAttachment,
    baseWeightLb: carryOver?.baseWeightLb ?? replacement.defaultBaseWeightLb,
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
    userBodyweightLb: session.userBodyweightSnapshotLb ?? userBodyweightLb,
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
