import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES, SEED_PRESETS } from '../db/seed';
import type { Exercise, SetLog, WorkoutSession } from '../types/workout';
import {
  calculateEffectiveSetLoad,
  calculateSessionStats,
  calculateSetVolume,
  calculateUnilateralBalance,
  detectSessionPRs,
  estimateOneRepMax,
  getNextSuggestedPreset,
} from './calculations';

const exerciseMap = new Map<string, Exercise>(
  SEED_EXERCISES.map((ex) => [ex.id, ex])
);

describe('Cadence v2 Volume Math, Assisted PRs & e1RM', () => {
  it('Unilateral Math Test: Single-Arm Bent-Over Row 30 lb x 10 L and 30 lb x 10 R = 20 reps & 600 lb', () => {
    const sets: SetLog[] = [
      {
        id: 's1',
        sessionExerciseId: 'b1',
        exerciseId: 'ex-single-arm-row',
        setNumber: 1,
        side: 'L',
        weight: 30,
        unit: 'lb',
        reps: 10,
        completed: true,
      },
      {
        id: 's2',
        sessionExerciseId: 'b1',
        exerciseId: 'ex-single-arm-row',
        setNumber: 1,
        side: 'R',
        weight: 30,
        unit: 'lb',
        reps: 10,
        completed: true,
      },
    ];

    const balance = calculateUnilateralBalance(sets, 'unilateral');
    expect(balance.totalReps).toBe(20);
    expect(balance.totalVolume).toBe(600);
    expect(balance.isBalanced).toBe(true);
  });

  it('Dec 24 Standing Squeeze Press: per-set loadModeOverride (Set 1 pair 10x8 = 160, Sets 2-3 single 10x12 = 120 each -> 400 lb)', () => {
    const session: WorkoutSession = {
      id: 'sess-dec24',
      dateISO: '2026-12-24',
      title: 'Day B',
      location: 'home',
      status: 'completed',
      startedAt: '2026-12-24T10:00:00Z',
      completedAt: '2026-12-24T10:40:00Z',
      blocks: [
        {
          id: 'b-sq',
          exerciseId: 'ex-standing-squeeze-press',
          restSec: 75,
          order: 0,
        },
      ],
      sets: [
        {
          id: 'sq1',
          sessionExerciseId: 'b-sq',
          exerciseId: 'ex-standing-squeeze-press',
          setNumber: 1,
          side: 'both',
          loadModeOverride: 'bilateral_pair',
          weight: 10,
          unit: 'lb',
          reps: 8,
          completed: true,
        },
        {
          id: 'sq2',
          sessionExerciseId: 'b-sq',
          exerciseId: 'ex-standing-squeeze-press',
          setNumber: 2,
          side: 'both',
          loadModeOverride: 'bilateral_single',
          weight: 10,
          unit: 'lb',
          reps: 12,
          completed: true,
        },
        {
          id: 'sq3',
          sessionExerciseId: 'b-sq',
          exerciseId: 'ex-standing-squeeze-press',
          setNumber: 3,
          side: 'both',
          loadModeOverride: 'bilateral_single',
          weight: 10,
          unit: 'lb',
          reps: 12,
          completed: true,
        },
      ],
    };

    const stats = calculateSessionStats(session, exerciseMap, 'lb');
    expect(stats.totalReps).toBe(32);
    expect(stats.totalVolume).toBe(400);
  });

  it('Inverted Assisted PR: Assisted Pull-Up dropping pin 50 -> 15 lb at 150 lb BW awards new PR (100 -> 135 lb eff)', () => {
    const s1: WorkoutSession = {
      id: 'sess-ap-1',
      dateISO: '2026-12-20',
      title: 'Gym',
      location: 'gym',
      status: 'completed',
      userBodyweightSnapshotLb: 150,
      startedAt: '2026-12-20T10:00:00Z',
      completedAt: '2026-12-20T10:30:00Z',
      blocks: [{ id: 'b1', exerciseId: 'ex-assisted-pullup-machine', restSec: 90, order: 0 }],
      sets: [
        {
          id: 'a1',
          sessionExerciseId: 'b1',
          exerciseId: 'ex-assisted-pullup-machine',
          setNumber: 1,
          side: 'both',
          weight: 50,
          baseWeightSnapshot: 150,
          unit: 'lb',
          reps: 8,
          completed: true,
        },
      ],
    };
    const s2: WorkoutSession = {
      ...s1,
      id: 'sess-ap-2',
      dateISO: '2026-12-27',
      startedAt: '2026-12-27T10:00:00Z',
      completedAt: '2026-12-27T10:30:00Z',
      sets: [
        {
          ...s1.sets[0],
          id: 'a2',
          weight: 15,
        },
      ],
    };

    expect(calculateEffectiveSetLoad(s1.sets[0], 'assisted_bw', 150)).toBe(100);
    expect(calculateEffectiveSetLoad(s2.sets[0], 'assisted_bw', 150)).toBe(135);

    const prs = detectSessionPRs(s2, [s1, s2], exerciseMap, 150);
    expect(prs.length).toBe(1);
    expect(prs[0].type).toBe('weight');
    expect(prs[0].valueLabel).toContain('15 lb assist');
    expect(prs[0].valueLabel).toContain('135 lb eff');
  });

  it('plates_plus_base + microAddOnWeight math works accurately', () => {
    const vol = calculateSetVolume(
      { weight: 180, baseWeightSnapshot: 66, microAddOnWeight: 5, reps: 10, unit: 'lb' },
      'plates_plus_base'
    );
    // (66 + 180 + 5) * 10 = 2510
    expect(vol).toBe(2510);
  });

  it('Hybrid Epley (<=10) / Mayhew (11-20) / >20 disabled e1RM estimator', () => {
    // 1 rep exact
    expect(estimateOneRepMax(100, 1, 0)).toBe(100);
    // 8 reps Epley: 100 * (1 + 8/30) = 126.67
    expect(estimateOneRepMax(100, 8, 0)).toBe(126.67);
    // 10 + RIR 2 = 12 effective reps -> uses Mayhew!
    const mayhew12 = estimateOneRepMax(100, 10, 2);
    expect(mayhew12).toBeGreaterThan(130);
    expect(mayhew12).toBeLessThan(142);
    // >20 effective reps disabled
    expect(estimateOneRepMax(10, 21, 0)).toBeNull();
    expect(estimateOneRepMax(10, 18, 3)).toBeNull();
  });

  it('Warmup and Test sets are excluded from working volume and reps', () => {
    expect(
      calculateSetVolume(
        { weight: 5, reps: 6, setTag: 'test', unit: 'lb' },
        'bilateral_pair'
      )
    ).toBe(0);
    expect(
      calculateSetVolume(
        { weight: 45, reps: 10, setTag: 'warmup', unit: 'lb' },
        'bilateral_single'
      )
    ).toBe(0);
  });

  it('Next-Preset Rotation alternates Day A <-> Day B', () => {
    expect(getNextSuggestedPreset([], SEED_PRESETS)?.id).toBe('preset-day-a');
    const dayA: WorkoutSession = {
      id: 's-a',
      dateISO: '2026-12-26',
      title: 'Day A',
      presetId: 'preset-day-a',
      location: 'home',
      status: 'completed',
      blocks: [],
      sets: [],
      startedAt: '2026-12-26T10:00:00Z',
      completedAt: '2026-12-26T10:45:00Z',
    };
    expect(getNextSuggestedPreset([dayA], SEED_PRESETS)?.id).toBe('preset-day-b');
  });
});
