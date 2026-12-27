import type {
  Exercise,
  MuscleId,
  SessionExerciseBlock,
  SetLog,
  WorkoutPreset,
  WorkoutSession,
} from '../types/workout';
import {
  daysBetweenISO,
  getLocalDateISO,
  getSetTag,
  parseMaxTargetReps,
} from './calculations';

export type MuscleGroupBucket =
  | 'Upper Push'
  | 'Upper Pull'
  | 'Arms'
  | 'Lower'
  | 'Core';

export const MUSCLE_BUCKET_MAP: Record<MuscleId, MuscleGroupBucket> = {
  chest_mid: 'Upper Push',
  chest_upper: 'Upper Push',
  chest_lower: 'Upper Push',
  front_delts: 'Upper Push',
  side_delts: 'Upper Push',
  lats: 'Upper Pull',
  mid_back_rhomboids: 'Upper Pull',
  upper_traps: 'Upper Pull',
  lower_back_erectors: 'Upper Pull',
  rear_delts: 'Upper Pull',
  rotator_cuff: 'Upper Pull',
  neck: 'Upper Pull',
  biceps: 'Arms',
  brachialis_forearms: 'Arms',
  triceps: 'Arms',
  quads: 'Lower',
  hamstrings: 'Lower',
  glute_max: 'Lower',
  glute_med_abductors: 'Lower',
  adductors: 'Lower',
  calves_gastroc: 'Lower',
  calves_soleus: 'Lower',
  tibialis: 'Lower',
  abs: 'Core',
  obliques_hip_flexors: 'Core',
};

export interface FractionalMuscleSummary {
  muscleId: MuscleId;
  sets: number;
  bucket: MuscleGroupBucket;
  isHighVolume: boolean;
}

/**
 * Computes rolling 7-day fractional working sets across all 25 muscle groups:
 * - Primary muscles receive 1.0 credit per working set
 * - Secondary muscles receive 0.5 credit per working set
 * - Warm-up, drop, myo_mini, test sets and sets with RIR > 4 receive 0 credit
 * - Unilateral L+R rows sharing the same setNumber within a block count as 1.0 set total (not 2.0)
 */
export function computeWeeklyFractionalVolume(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  referenceDateISO: string = getLocalDateISO()
): Map<MuscleId, number> {
  const totals = new Map<MuscleId, number>();

  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    const diff = daysBetweenISO(session.dateISO, referenceDateISO);
    if (diff < 0 || diff > 6) continue;

    // Deduplicate unilateral L+R sets sharing the same (block, setNumber)
    const countedUnilateralKeys = new Set<string>();

    for (const set of session.sets) {
      if (!set.completed) continue;
      const ex = exerciseMap.get(set.exerciseId);
      if (!ex || ex.isCardio || ex.mechanism === 'cardio_console') continue;

      const tag = getSetTag(set);
      if (tag === 'warmup' || tag === 'drop' || tag === 'myo_mini' || tag === 'test') {
        continue;
      }
      if (set.rir !== undefined && set.rir > 4) continue;

      if (set.side === 'L' || set.side === 'R') {
        const key = `${set.sessionExerciseId}:${set.setNumber}`;
        if (countedUnilateralKeys.has(key)) continue;
        countedUnilateralKeys.add(key);
      }

      const primaries = ex.primaryMuscles ?? [];
      const secondaries = ex.secondaryMuscles ?? [];

      for (const m of primaries) {
        totals.set(m, Math.round(((totals.get(m) ?? 0) + 1) * 10) / 10);
      }
      for (const m of secondaries) {
        totals.set(m, Math.round(((totals.get(m) ?? 0) + 0.5) * 10) / 10);
      }
    }
  }

  return totals;
}

export function groupFractionalVolume(
  totals: Map<MuscleId, number>
): Record<MuscleGroupBucket, FractionalMuscleSummary[]> {
  const grouped: Record<MuscleGroupBucket, FractionalMuscleSummary[]> = {
    'Upper Push': [],
    'Upper Pull': [],
    Arms: [],
    Lower: [],
    Core: [],
  };

  for (const [muscleId, sets] of totals.entries()) {
    if (sets <= 0) continue;
    const bucket = MUSCLE_BUCKET_MAP[muscleId];
    grouped[bucket].push({
      muscleId,
      sets,
      bucket,
      isHighVolume: sets >= 20,
    });
  }

  for (const bucket of Object.keys(grouped) as MuscleGroupBucket[]) {
    grouped[bucket].sort((a, b) => b.sets - a.sets);
  }
  return grouped;
}

export interface ProgressionSuggestion {
  ready: boolean;
  reason: string;
  nextWeight?: number;
  unit?: string;
}

/**
 * Checks whether the previous completed session for `exerciseId` cleanly hit
 * the top of `targetRepRange` on all working sets with NO jointFlag warning.
 */
export function getDoubleProgressionSuggestion(params: {
  exerciseId: string;
  targetRepRange?: string;
  completedSessions: WorkoutSession[];
  discreteWeights?: number[];
  presetId?: string;
}): ProgressionSuggestion | null {
  const { exerciseId, targetRepRange, completedSessions, discreteWeights, presetId } = params;
  if (!targetRepRange) return null;
  const maxTarget = parseMaxTargetReps(targetRepRange);
  if (!maxTarget || maxTarget <= 0) return null;

  const sorted = [...completedSessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) =>
      (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
    );

  // Prefer same-preset history first
  const candidates = presetId
    ? [
        ...sorted.filter((s) => s.presetId === presetId),
        ...sorted.filter((s) => s.presetId !== presetId),
      ]
    : sorted;

  for (const session of candidates) {
    const sets = session.sets.filter(
      (s) =>
        s.exerciseId === exerciseId &&
        s.completed &&
        !['warmup', 'test', 'drop', 'myo_mini'].includes(getSetTag(s))
    );
    if (sets.length === 0) continue;

    // Suppress progression banner if any joint discomfort flag was recorded
    const hasJointFlag = sets.some(
      (s) => s.jointFlag && s.jointFlag.level !== 'none'
    );
    if (hasJointFlag) return null;

    const allHitTop = sets.every((s) => (s.reps ?? 0) >= maxTarget);
    if (!allHitTop) return null;

    const lastWeight = sets[0].weight ?? 0;
    const unit = sets[0].unit;
    let nextWeight: number | undefined;
    if (discreteWeights && discreteWeights.length > 0 && lastWeight > 0) {
      const sortedW = [...discreteWeights].sort((a, b) => a - b);
      nextWeight = sortedW.find((w) => w > lastWeight);
    } else if (lastWeight > 0) {
      nextWeight = lastWeight + (unit === 'kg' ? 2.5 : 5);
    }

    return {
      ready: true,
      nextWeight,
      unit,
      reason: nextWeight
        ? `Hit ${maxTarget} reps cleanly last session — try ${nextWeight} ${unit} or slower 3-1-1-0 tempo`
        : `Hit ${maxTarget} reps cleanly last session — try slower 3-1-1-0 tempo or +1 set`,
    };
  }

  return null;
}

export interface PresetDiffSummary {
  hasChanges: boolean;
  changes: string[];
}

/**
 * Compares a finished session against its originating preset to power the
 * End-of-Workout Preset Diff prompt ("Keep today only" vs. "Update saved Preset").
 */
export function computePresetDiff(
  session: WorkoutSession,
  preset: WorkoutPreset | undefined,
  exerciseMap: Map<string, Exercise>
): PresetDiffSummary {
  if (!preset) return { hasChanges: false, changes: [] };

  const changes: string[] = [];
  const sortedBlocks: SessionExerciseBlock[] = [...session.blocks].sort(
    (a, b) => a.order - b.order
  );

  if (sortedBlocks.length !== preset.items.length) {
    changes.push(
      `Exercise count changed (${preset.items.length} → ${sortedBlocks.length})`
    );
  }

  const compareCount = Math.min(sortedBlocks.length, preset.items.length);
  for (let i = 0; i < compareCount; i++) {
    const block = sortedBlocks[i];
    const item = preset.items[i];
    const blockEx = exerciseMap.get(block.exerciseId)?.name ?? block.exerciseId;
    const itemEx = exerciseMap.get(item.exerciseId)?.name ?? item.exerciseId;

    if (block.exerciseId !== item.exerciseId) {
      changes.push(`Slot ${i + 1}: ${itemEx} → ${blockEx}`);
      continue;
    }

    const workingSets = session.sets.filter(
      (s) =>
        s.sessionExerciseId === block.id &&
        s.completed &&
        !['warmup', 'test', 'drop', 'myo_mini'].includes(getSetTag(s))
    );
    const actualSetCount =
      workingSets.length > 0
        ? workingSets.some((s) => s.side === 'L' || s.side === 'R')
          ? Math.round(workingSets.length / 2)
          : workingSets.length
        : 0;
    if (actualSetCount > 0 && actualSetCount !== item.targetSets) {
      changes.push(`${blockEx}: ${item.targetSets} → ${actualSetCount} sets`);
    }

    const topWeight = workingSets.find((s) => s.weight !== undefined)?.weight;
    if (
      topWeight !== undefined &&
      item.defaultWeight !== undefined &&
      Math.abs(topWeight - item.defaultWeight) > 0.01
    ) {
      changes.push(
        `${blockEx}: ${item.defaultWeight}${item.unit} → ${topWeight}${item.unit}`
      );
    }
  }

  if (sortedBlocks.length > preset.items.length) {
    for (let i = preset.items.length; i < sortedBlocks.length; i++) {
      const name =
        exerciseMap.get(sortedBlocks[i].exerciseId)?.name ??
        sortedBlocks[i].exerciseId;
      changes.push(`Added: ${name}`);
    }
  }

  return { hasChanges: changes.length > 0, changes };
}

/**
 * Applies a finished session's structure and weights back onto a saved WorkoutPreset.
 */
export function buildUpdatedPresetFromSession(
  session: WorkoutSession,
  preset: WorkoutPreset,
  exerciseMap: Map<string, Exercise>
): WorkoutPreset {
  const sortedBlocks = [...session.blocks].sort((a, b) => a.order - b.order);
  const newItems = sortedBlocks.map((block, idx) => {
    const prevItem = preset.items[idx];
    const ex = exerciseMap.get(block.exerciseId);
    const workingSets: SetLog[] = session.sets.filter(
      (s) =>
        s.sessionExerciseId === block.id &&
        !['warmup', 'test', 'drop', 'myo_mini'].includes(getSetTag(s))
    );
    const completedWorking = workingSets.filter((s) => s.completed);
    const refSets = completedWorking.length > 0 ? completedWorking : workingSets;
    const isUnilateral =
      ex?.loadMode === 'unilateral' ||
      refSets.some((s) => s.side === 'L' || s.side === 'R');
    const targetSets =
      refSets.length > 0
        ? Math.max(1, isUnilateral ? Math.round(refSets.length / 2) : refSets.length)
        : prevItem?.targetSets ?? 3;
    const defaultWeight =
      refSets.find((s) => s.weight !== undefined)?.weight ??
      prevItem?.defaultWeight;
    const unit = refSets[0]?.unit ?? prevItem?.unit ?? 'lb';

    return {
      id: prevItem?.id ?? `pitem-${idx + 1}`,
      exerciseId: block.exerciseId,
      targetSets,
      targetRepRange: block.targetRepRange ?? prevItem?.targetRepRange ?? '10-12',
      defaultWeight,
      unit,
      restSec: block.restSec ?? prevItem?.restSec ?? 75,
      notes: block.machineSettingNote ?? prevItem?.notes,
    };
  });

  return {
    ...preset,
    items: newItems,
    updatedAt: new Date().toISOString(),
  };
}
