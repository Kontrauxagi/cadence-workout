import type {
  Exercise,
  LoadTrackingMode,
  SetLog,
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

/**
 * Computes set volume according to LoadTrackingMode:
 * - 'bilateral_single': weight * reps
 * - 'bilateral_pair': (weight * 2) * reps
 * - 'unilateral': weight * reps (each L and R row logged separately)
 */
export function calculateSetVolume(
  set: Pick<SetLog, 'weight' | 'reps' | 'isWarmup'>,
  loadMode: LoadTrackingMode,
  includeWarmup = false
): number {
  if (!includeWarmup && set.isWarmup) return 0;
  const weight = set.weight ?? 0;
  const reps = set.reps ?? 0;
  if (weight <= 0 || reps <= 0) return 0;
  const multiplier = loadMode === 'bilateral_pair' ? 2 : 1;
  return roundToTwo(weight * multiplier * reps);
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
 */
export function calculateSessionStats(
  session: WorkoutSession,
  exerciseMap: Map<string, Exercise>,
  targetUnit: WeightUnit = 'lb'
): SessionStats {
  let completedWorkingSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let cardioSeconds = 0;

  for (const set of session.sets) {
    if (!set.completed) continue;
    const exercise = exerciseMap.get(set.exerciseId);
    const loadMode: LoadTrackingMode = exercise?.loadMode ?? 'bilateral_single';

    if (exercise?.isCardio) {
      completedWorkingSets += 1;
      cardioSeconds += set.durationSec ?? 0;
      continue;
    }

    if (set.isWarmup) continue;

    completedWorkingSets += 1;
    totalReps += set.reps ?? 0;

    const rawVol = calculateSetVolume(set, loadMode, false);
    const normalizedVol = convertWeight(rawVol, set.unit, targetUnit);
    totalVolume += normalizedVol;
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
  loadMode: LoadTrackingMode = 'unilateral'
): UnilateralBalance {
  let leftReps = 0;
  let rightReps = 0;
  let leftVolume = 0;
  let rightVolume = 0;

  for (const s of sets) {
    if (!s.completed || s.isWarmup) continue;
    const vol = calculateSetVolume(s, loadMode, false);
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
  maxWeight: number;
  maxWeightUnit: WeightUnit;
  maxSetVolume: number;
  maxSessionVolume: number;
}

/**
 * Computes historical bests (max weight, max single-set volume, max session volume)
 * across completed sessions, optionally excluding a specific session ID (for PR comparison).
 */
export function computeExercisePersonalBests(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  excludeSessionId?: string
): Map<string, ExercisePersonalBest> {
  const bests = new Map<string, ExercisePersonalBest>();

  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    if (excludeSessionId && session.id === excludeSessionId) continue;

    const sessionVolByEx = new Map<string, number>();

    for (const set of session.sets) {
      if (!set.completed || set.isWarmup) continue;
      const ex = exerciseMap.get(set.exerciseId);
      if (ex?.isCardio) continue;
      const loadMode = ex?.loadMode ?? 'bilateral_single';
      const weight = set.weight ?? 0;
      const setVol = calculateSetVolume(set, loadMode, false);

      const current = bests.get(set.exerciseId) ?? {
        exerciseId: set.exerciseId,
        maxWeight: 0,
        maxWeightUnit: set.unit,
        maxSetVolume: 0,
        maxSessionVolume: 0,
      };

      const weightInCurrentUnit = convertWeight(
        weight,
        set.unit,
        current.maxWeightUnit
      );
      if (weightInCurrentUnit > current.maxWeight) {
        current.maxWeight = weight;
        current.maxWeightUnit = set.unit;
      }
      if (setVol > current.maxSetVolume) {
        current.maxSetVolume = setVol;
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
  type: 'weight' | 'volume';
  valueLabel: string;
}

/**
 * Finds new personal records achieved in a given session compared to prior completed sessions.
 */
export function detectSessionPRs(
  session: WorkoutSession,
  allSessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>
): SessionPRSummary[] {
  const priorSessions = allSessions.filter(
    (s) =>
      s.status === 'completed' &&
      s.id !== session.id &&
      (s.completedAt ?? s.startedAt) < (session.completedAt ?? session.startedAt)
  );
  if (priorSessions.length === 0) return [];

  const priorBests = computeExercisePersonalBests(priorSessions, exerciseMap);
  const prs: SessionPRSummary[] = [];
  const seenEx = new Set<string>();

  const sessionVolByEx = new Map<string, { vol: number; maxWeight: number; unit: WeightUnit }>();
  for (const set of session.sets) {
    if (!set.completed || set.isWarmup) continue;
    const ex = exerciseMap.get(set.exerciseId);
    if (!ex || ex.isCardio) continue;
    const setVol = calculateSetVolume(set, ex.loadMode, false);
    const entry = sessionVolByEx.get(set.exerciseId) ?? {
      vol: 0,
      maxWeight: 0,
      unit: set.unit,
    };
    entry.vol += setVol;
    if ((set.weight ?? 0) > entry.maxWeight) {
      entry.maxWeight = set.weight ?? 0;
      entry.unit = set.unit;
    }
    sessionVolByEx.set(set.exerciseId, entry);
  }

  for (const [exerciseId, stats] of sessionVolByEx.entries()) {
    const prior = priorBests.get(exerciseId);
    if (!prior) continue;
    const ex = exerciseMap.get(exerciseId);
    if (!ex) continue;

    const priorMaxInUnit = convertWeight(
      prior.maxWeight,
      prior.maxWeightUnit,
      stats.unit
    );
    if (stats.maxWeight > priorMaxInUnit && stats.maxWeight > 0) {
      prs.push({
        exerciseId,
        exerciseName: ex.name,
        type: 'weight',
        valueLabel: `${stats.maxWeight} ${stats.unit}`,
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

  // Compute unique training dates in descending order to count consecutive-or-alternate-day streak (up to 2-day gap)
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

function daysBetweenISO(earlierISO: string, laterISO: string): number {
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
