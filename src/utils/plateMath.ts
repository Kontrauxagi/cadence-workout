import type { LoadTrackingMode, SetLog, WeightUnit } from '../types/workout';
import { generateId, roundToTwo } from './calculations';

export interface PlateBreakdownItem {
  plate: number;
  countPerSide: number;
}

export interface TargetPlatesResult {
  perSide: PlateBreakdownItem[];
  achievableTotal: number;
  remainderTotal: number;
}

/**
 * Converts a target total weight into plates loaded per side above baseWeight (bar or sled tare).
 */
export function calculatePlatesForTarget(
  targetTotal: number,
  baseWeight: number,
  availablePlates: number[] = [45, 35, 25, 10, 5, 2.5]
): TargetPlatesResult {
  const sortedPlates = [...availablePlates].filter((p) => p > 0).sort((a, b) => b - a);
  if (targetTotal <= baseWeight) {
    return { perSide: [], achievableTotal: baseWeight, remainderTotal: 0 };
  }

  let remainingPerSide = (targetTotal - baseWeight) / 2;
  const perSide: PlateBreakdownItem[] = [];

  for (const plate of sortedPlates) {
    const count = Math.floor((remainingPerSide + 0.0001) / plate);
    if (count > 0) {
      perSide.push({ plate, countPerSide: count });
      remainingPerSide = roundToTwo(remainingPerSide - count * plate);
    }
  }

  const loadedPerSide = perSide.reduce((s, item) => s + item.plate * item.countPerSide, 0);
  const achievableTotal = roundToTwo(baseWeight + loadedPerSide * 2);
  const remainderTotal = roundToTwo(targetTotal - achievableTotal);

  return { perSide, achievableTotal, remainderTotal };
}

/**
 * Reverse calculator: given tapped plates per side + base bar/sled tare weight, returns total weight.
 */
export function calculateTotalFromPlates(
  platesPerSide: number[],
  baseWeight: number
): number {
  const sideSum = platesPerSide.reduce((s, p) => s + p, 0);
  return roundToTwo(baseWeight + sideSum * 2);
}

/**
 * Generates W-tagged warm-up ramp sets (40%, 60%, 80% of target working load).
 */
export function generateWarmupSets(params: {
  blockId: string;
  exerciseId: string;
  workingWeight: number;
  baseWeight?: number;
  loadMode: LoadTrackingMode;
  unit: WeightUnit;
  side?: 'both' | 'L' | 'R';
}): SetLog[] {
  const { blockId, exerciseId, workingWeight, baseWeight, loadMode, unit, side = 'both' } = params;
  const step = unit === 'kg' ? 2.5 : 5;
  const rampSpecs = [
    { pct: 0.4, reps: 10 },
    { pct: 0.6, reps: 6 },
    { pct: 0.8, reps: 3 },
  ];

  const seenWeights = new Set<number>();
  const rows: SetLog[] = [];

  for (const spec of rampSpecs) {
    let raw = workingWeight * spec.pct;
    if (loadMode === 'plates_plus_base') {
      const totalTarget = ((baseWeight ?? 0) + workingWeight) * spec.pct;
      raw = Math.max(0, totalTarget - (baseWeight ?? 0));
    }
    const rounded = Math.max(0, Math.round(raw / step) * step);
    if (rounded >= workingWeight && workingWeight > 0) continue;
    if (seenWeights.has(rounded)) continue;
    seenWeights.add(rounded);

    rows.push({
      id: generateId('set'),
      sessionExerciseId: blockId,
      exerciseId,
      setNumber: 0,
      setTag: 'warmup',
      isWarmup: true,
      side,
      weight: rounded,
      baseWeightSnapshot: loadMode === 'plates_plus_base' ? baseWeight : undefined,
      unit,
      reps: spec.reps,
      completed: false,
    });
  }

  return rows;
}
