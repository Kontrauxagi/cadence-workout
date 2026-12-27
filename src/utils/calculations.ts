import type {
  Exercise,
  LoadTrackingMode,
  SetLog,
  SetTypeTag,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../types/workout';

const LB_PER_KG = 2.2046226218;

/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats YYYY-MM-DD into a short weekday label like "Sun" or "Sat".
 */
export function getWeekdayShort(dateISO: string): string {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getSetTag(set: Pick<SetLog, 'setTag' | 'isWarmup'>): SetTypeTag {
  if (set.setTag) return set.setTag;
  return set.isWarmup ? 'warmup' : 'working';
}

export function isNonWorkingSetTag(tag: SetTypeTag): boolean {
  return tag === 'warmup' || tag === 'test';
}

/**
 * Resolves the effective LoadTrackingMode for a specific set row,
 * honoring per-set loadModeOverride (e.g., mid-exercise pair -> single switch).
 */
export function resolveSetLoadMode(
  set: Pick<SetLog, 'loadModeOverride'>,
  exercise?: Pick<Exercise, 'defaultLoadMode' | 'loadMode'>
): LoadTrackingMode {
  return (
    set.loadModeOverride ??
    exercise?.defaultLoadMode ??
    exercise?.loadMode ??
    'bilateral_single'
  );
}

/**
 * Computes effective resistance load for a set across all 6 LoadTrackingModes:
 * - 'bilateral_single' | 'unilateral': weight + microAddOnWeight
 * - 'bilateral_pair': (weight + microAddOnWeight) * 2
 * - 'plates_plus_base': baseWeightSnapshot + weight + microAddOnWeight
 * - 'assisted_bw': Math.max(0, (baseWeightSnapshot ?? userBodyweightLb) - weight)
 * - 'weighted_bw': (baseWeightSnapshot ?? userBodyweightLb) + weight
 */
export function calculateEffectiveSetLoad(
  set: Pick<SetLog, 'weight' | 'microAddOnWeight' | 'baseWeightSnapshot' | 'unit'>,
  loadMode: LoadTrackingMode,
  userBodyweightLb = 150
): number {
  const w = set.weight ?? 0;
  const micro = set.microAddOnWeight ?? 0;
  const bwFallback =
    set.unit === 'kg' ? roundToTwo(userBodyweightLb / LB_PER_KG) : userBodyweightLb;

  switch (loadMode) {
    case 'bilateral_pair':
      return roundToTwo((w + micro) * 2);
    case 'plates_plus_base':
      return roundToTwo((set.baseWeightSnapshot ?? 0) + w + micro);
    case 'assisted_bw':
      return roundToTwo(Math.max(0, (set.baseWeightSnapshot ?? bwFallback) - w));
    case 'weighted_bw':
      return roundToTwo((set.baseWeightSnapshot ?? bwFallback) + w);
    case 'bilateral_single':
    case 'unilateral':
    default:
      return roundToTwo(w + micro);
  }
}

/**
 * Computes set volume according to LoadTrackingMode and setTag.
 * Excludes 'warmup' and 'test' sets unless includeWarmup is true.
 */
export function calculateSetVolume(
  set: Pick<
    SetLog,
    | 'weight'
    | 'reps'
    | 'isWarmup'
    | 'setTag'
    | 'microAddOnWeight'
    | 'baseWeightSnapshot'
    | 'loadModeOverride'
    | 'unit'
  >,
  loadMode: LoadTrackingMode,
  includeWarmup = false,
  userBodyweightLb = 150
): number {
  const tag = getSetTag(set);
  if (!includeWarmup && isNonWorkingSetTag(tag)) return 0;
  const reps = set.reps ?? 0;
  if (reps <= 0) return 0;
  const effectiveLoad = calculateEffectiveSetLoad(set, loadMode, userBodyweightLb);
  if (effectiveLoad <= 0) return 0;
  return roundToTwo(effectiveLoad * reps);
}

/**
 * Hybrid RIR-adjusted 1RM estimator:
 * - Effective reps to failure: r = reps + RIR
 * - 1 effective rep: actual load
 * - 2..10 effective reps: Epley = w * (1 + r / 30)
 * - 11..20 effective reps: Mayhew = 100 * w / (52.2 + 41.9 * exp(-0.055 * r))
 * - >20 effective reps: returns null (disables unreliable extrapolation)
 */
export function estimateOneRepMax(
  effectiveLoad: number,
  reps: number,
  rir = 0
): number | null {
  const r = reps + Math.max(0, rir);
  if (effectiveLoad <= 0 || r <= 0 || r > 20) return null;
  if (r === 1) return roundToTwo(effectiveLoad);
  if (r <= 10) {
    return roundToTwo(effectiveLoad * (1 + r / 30));
  }
  return roundToTwo((100 * effectiveLoad) / (52.2 + 41.9 * Math.exp(-0.055 * r)));
}

export function convertWeight(
  value: number,
  from: WeightUnit,
  to: WeightUnit
): number {
  if (from === to) return value;
  return from === 'kg' ? value * LB_PER_KG : value / LB_PER_KG;
}

export function roundToTwo(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface SessionStats {
  completedWorkingSets: number;
  totalReps: number;
  totalVolume: number;
  volumeUnit: WeightUnit;
  cardioMinutes: number;
}

/**
 * Calculates aggregate completed working sets, total reps, and volume for a session.
 * Uses per-set loadModeOverride and session userBodyweightSnapshotLb when present.
 */
export function calculateSessionStats(
  session: WorkoutSession,
  exerciseMap: Map<string, Exercise>,
  targetUnit: WeightUnit = 'lb',
  defaultBodyweightLb = 150
): SessionStats {
  let completedWorkingSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let cardioSeconds = 0;
  const bw = session.userBodyweightSnapshotLb ?? defaultBodyweightLb;

  for (const set of session.sets) {
    if (!set.completed) continue;
    const exercise = exerciseMap.get(set.exerciseId);

    if (exercise?.isCardio || exercise?.mechanism === 'cardio_console') {
      completedWorkingSets += 1;
      cardioSeconds += set.durationSec ?? 0;
      continue;
    }

    const tag = getSetTag(set);
    if (isNonWorkingSetTag(tag)) continue;

    // Drop & myo mini-sets add tonnage/reps, while working sets count distinctly
    if (tag !== 'drop' && tag !== 'myo_mini') {
      completedWorkingSets += 1;
    }

    totalReps += set.reps ?? 0;
    const loadMode = resolveSetLoadMode(set, exercise);
    const rawVol = calculateSetVolume(set, loadMode, false, bw);
    totalVolume += convertWeight(rawVol, set.unit, targetUnit);
  }

  return {
    completedWorkingSets,
    totalReps,
    totalVolume: Math.round(totalVolume),
    volumeUnit: targetUnit,
    cardioMinutes: Math.round((cardioSeconds / 60) * 10) / 10,
  };
}

export interface UnilateralBalance {
  leftReps: number;
  rightReps: number;
  leftVolume: number;
  rightVolume: number;
  totalReps: number;
  totalVolume: number;
  isBalanced: boolean;
}

/**
 * Summarizes Left vs Right totals for unilateral exercises.
 */
export function calculateUnilateralBalance(
  sets: SetLog[],
  loadMode: LoadTrackingMode = 'unilateral',
  userBodyweightLb = 150
): UnilateralBalance {
  let leftReps = 0;
  let rightReps = 0;
  let leftVolume = 0;
  let rightVolume = 0;

  for (const s of sets) {
    if (!s.completed) continue;
    if (isNonWorkingSetTag(getSetTag(s))) continue;
    const vol = calculateSetVolume(s, loadMode, false, userBodyweightLb);
    const reps = s.reps ?? 0;
    if (s.side === 'L') {
      leftReps += reps;
      leftVolume += vol;
    } else if (s.side === 'R') {
      rightReps += reps;
      rightVolume += vol;
    }
  }

  const totalReps = leftReps + rightReps;
  const totalVolume = roundToTwo(leftVolume + rightVolume);
  const isBalanced =
    leftReps === rightReps && Math.abs(leftVolume - rightVolume) < 0.01;

  return {
    leftReps,
    rightReps,
    leftVolume: roundToTwo(leftVolume),
    rightVolume: roundToTwo(rightVolume),
    totalReps,
    totalVolume,
    isBalanced,
  };
}

/**
 * Determines which home preset (Day A or Day B) is next in rotation
 * based on the most recent completed preset session.
 */
export function getNextSuggestedPreset(
  completedSessions: WorkoutSession[],
  presets: WorkoutPreset[]
): WorkoutPreset | undefined {
  const dayA = presets.find((p) => p.id === 'preset-day-a' || p.code === 'A');
  const dayB = presets.find((p) => p.id === 'preset-day-b' || p.code === 'B');
  if (!dayA && !dayB) return presets[0];

  const sorted = [...completedSessions]
    .filter((s) => s.status === 'completed' && s.presetId)
    .sort((a, b) =>
      (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
    );

  for (const session of sorted) {
    if (session.presetId === dayA?.id) return dayB ?? dayA;
    if (session.presetId === dayB?.id) return dayA ?? dayB;
  }

  return dayA ?? dayB;
}

export interface ExercisePersonalBest {
  exerciseId: string;
  maxWeight: number;          // Effective load (for assisted_bw, higher = LESS assistance pin)
  maxWeightUnit: WeightUnit;
  maxRawAssistPin?: number;   // Track lowest assistance pin for assisted_bw display
  maxSetVolume: number;
  maxSessionVolume: number;
  bestE1RM: number | null;
}

/**
 * Computes historical bests using effective resistance load so assisted_bw lifts
 * properly award PRs when assistance pin weight decreases.
 */
export function computeExercisePersonalBests(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  excludeSessionId?: string,
  defaultBodyweightLb = 150
): Map<string, ExercisePersonalBest> {
  const bests = new Map<string, ExercisePersonalBest>();

  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    if (excludeSessionId && session.id === excludeSessionId) continue;

    const bw = session.userBodyweightSnapshotLb ?? defaultBodyweightLb;
    const sessionVolByEx = new Map<string, number>();

    for (const set of session.sets) {
      if (!set.completed) continue;
      if (isNonWorkingSetTag(getSetTag(set))) continue;
      const ex = exerciseMap.get(set.exerciseId);
      if (ex?.isCardio || ex?.mechanism === 'cardio_console') continue;

      const loadMode = resolveSetLoadMode(set, ex);
      const effectiveLoad = calculateEffectiveSetLoad(set, loadMode, bw);
      const setVol = calculateSetVolume(set, loadMode, false, bw);
      const e1rm =
        set.reps !== undefined
          ? estimateOneRepMax(effectiveLoad, set.reps, set.rir ?? 0)
          : null;

      const current = bests.get(set.exerciseId) ?? {
        exerciseId: set.exerciseId,
        maxWeight: 0,
        maxWeightUnit: set.unit,
        maxSetVolume: 0,
        maxSessionVolume: 0,
        bestE1RM: null,
      };

      const effInCurrentUnit = convertWeight(
        effectiveLoad,
        set.unit,
        current.maxWeightUnit
      );
      if (effInCurrentUnit > current.maxWeight) {
        current.maxWeight = effectiveLoad;
        current.maxWeightUnit = set.unit;
        if (loadMode === 'assisted_bw' && set.weight !== undefined) {
          current.maxRawAssistPin = set.weight;
        }
      }
      if (setVol > current.maxSetVolume) {
        current.maxSetVolume = setVol;
      }
      if (e1rm !== null) {
        const e1rmInUnit = convertWeight(e1rm, set.unit, current.maxWeightUnit);
        if (current.bestE1RM === null || e1rmInUnit > current.bestE1RM) {
          current.bestE1RM = e1rm;
        }
      }
      bests.set(set.exerciseId, current);

      sessionVolByEx.set(
        set.exerciseId,
        (sessionVolByEx.get(set.exerciseId) ?? 0) + setVol
      );
    }

    for (const [exerciseId, totalVol] of sessionVolByEx.entries()) {
      const current = bests.get(exerciseId);
      if (current && totalVol > current.maxSessionVolume) {
        current.maxSessionVolume = roundToTwo(totalVol);
      }
    }
  }

  return bests;
}

export interface SessionPRSummary {
  exerciseId: string;
  exerciseName: string;
  type: 'weight' | 'volume' | 'e1rm';
  valueLabel: string;
}

/**
 * Finds new personal records achieved in a given session compared to prior completed sessions.
 * Handles inverted PRs for assisted_bw (less assistance = greater effective load = PR).
 */
export function detectSessionPRs(
  session: WorkoutSession,
  allSessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  defaultBodyweightLb = 150
): SessionPRSummary[] {
  const priorSessions = allSessions.filter(
    (s) =>
      s.status === 'completed' &&
      s.id !== session.id &&
      (s.completedAt ?? s.startedAt) < (session.completedAt ?? session.startedAt)
  );
  if (priorSessions.length === 0) return [];

  const priorBests = computeExercisePersonalBests(
    priorSessions,
    exerciseMap,
    undefined,
    defaultBodyweightLb
  );
  const bw = session.userBodyweightSnapshotLb ?? defaultBodyweightLb;
  const prs: SessionPRSummary[] = [];
  const seenEx = new Set<string>();

  const sessionByEx = new Map<
    string,
    {
      vol: number;
      maxEffLoad: number;
      minAssistPin?: number;
      loadMode: LoadTrackingMode;
      unit: WeightUnit;
      bestE1RM: number | null;
    }
  >();

  for (const set of session.sets) {
    if (!set.completed) continue;
    if (isNonWorkingSetTag(getSetTag(set))) continue;
    const ex = exerciseMap.get(set.exerciseId);
    if (!ex || ex.isCardio || ex.mechanism === 'cardio_console') continue;

    const loadMode = resolveSetLoadMode(set, ex);
    const effLoad = calculateEffectiveSetLoad(set, loadMode, bw);
    const setVol = calculateSetVolume(set, loadMode, false, bw);
    const e1rm =
      set.reps !== undefined
        ? estimateOneRepMax(effLoad, set.reps, set.rir ?? 0)
        : null;

    const entry = sessionByEx.get(set.exerciseId) ?? {
      vol: 0,
      maxEffLoad: 0,
      loadMode,
      unit: set.unit,
      bestE1RM: null,
    };
    entry.vol += setVol;
    if (effLoad > entry.maxEffLoad) {
      entry.maxEffLoad = effLoad;
      entry.unit = set.unit;
      if (loadMode === 'assisted_bw' && set.weight !== undefined) {
        entry.minAssistPin = set.weight;
      }
    }
    if (e1rm !== null && (entry.bestE1RM === null || e1rm > entry.bestE1RM)) {
      entry.bestE1RM = e1rm;
    }
    sessionByEx.set(set.exerciseId, entry);
  }

  for (const [exerciseId, stats] of sessionByEx.entries()) {
    const prior = priorBests.get(exerciseId);
    if (!prior) continue;
    const ex = exerciseMap.get(exerciseId);
    if (!ex) continue;

    const priorMaxInUnit = convertWeight(
      prior.maxWeight,
      prior.maxWeightUnit,
      stats.unit
    );
    if (stats.maxEffLoad > priorMaxInUnit && stats.maxEffLoad > 0) {
      const valueLabel =
        stats.loadMode === 'assisted_bw' && stats.minAssistPin !== undefined
          ? `${stats.minAssistPin} ${stats.unit} assist (${stats.maxEffLoad} ${stats.unit} eff)`
          : `${stats.maxEffLoad} ${stats.unit}`;
      prs.push({
        exerciseId,
        exerciseName: ex.name,
        type: 'weight',
        valueLabel,
      });
      seenEx.add(exerciseId);
    } else if (
      !seenEx.has(exerciseId) &&
      stats.bestE1RM !== null &&
      prior.bestE1RM !== null &&
      stats.bestE1RM > convertWeight(prior.bestE1RM, prior.maxWeightUnit, stats.unit)
    ) {
      prs.push({
        exerciseId,
        exerciseName: ex.name,
        type: 'e1rm',
        valueLabel: `${Math.round(stats.bestE1RM)} ${stats.unit} e1RM`,
      });
      seenEx.add(exerciseId);
    } else if (
      !seenEx.has(exerciseId) &&
      stats.vol > prior.maxSessionVolume &&
      stats.vol > 0
    ) {
      prs.push({
        exerciseId,
        exerciseName: ex.name,
        type: 'volume',
        valueLabel: `${Math.round(stats.vol).toLocaleString()} ${stats.unit} vol`,
      });
    }
  }

  return prs;
}

/**
 * Formats seconds as MM:SS.
 */
export function formatSecondsMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Computes weekly completed session count (last 7 days) and current active day streak.
 */
export function computeActivitySummary(completedSessions: WorkoutSession[]): {
  weeklyCount: number;
  lastSession?: WorkoutSession;
  streakWeeksOrDays: number;
} {
  const completed = [...completedSessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) =>
      (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
    );

  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const weeklyCount = completed.filter((s) => {
    const t = new Date(s.completedAt ?? s.startedAt).getTime();
    return !Number.isNaN(t) && t >= sevenDaysAgo;
  }).length;

  const uniqueDates = Array.from(new Set(completed.map((s) => s.dateISO))).sort(
    (a, b) => b.localeCompare(a)
  );

  let streak = 0;
  if (uniqueDates.length > 0) {
    const todayISO = getLocalDateISO();
    const diffFromToday = daysBetweenISO(uniqueDates[0], todayISO);
    if (diffFromToday <= 2) {
      streak = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const gap = daysBetweenISO(uniqueDates[i], uniqueDates[i - 1]);
        if (gap <= 2) {
          streak += 1;
        } else {
          break;
        }
      }
    }
  }

  return {
    weeklyCount,
    lastSession: completed[0],
    streakWeeksOrDays: streak,
  };
}

export function daysBetweenISO(earlierISO: string, laterISO: string): number {
  const [y1, m1, d1] = earlierISO.split('-').map(Number);
  const [y2, m2, d2] = laterISO.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function parseMinTargetReps(repRange?: string): number {
  if (!repRange) return 10;
  const match = repRange.match(/\d+/);
  return match ? Number(match[0]) : 10;
}

export function parseMaxTargetReps(repRange?: string): number {
  if (!repRange) return 12;
  const matches = repRange.match(/\d+/g);
  if (!matches || matches.length === 0) return 12;
  return Number(matches[matches.length - 1]);
}
