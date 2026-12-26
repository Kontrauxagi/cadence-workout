import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES, SEED_PRESETS } from '../db/seed';
import type { Exercise, SetLog, WorkoutSession } from '../types/workout';
import {
  calculateSessionStats,
  calculateSetVolume,
  calculateUnilateralBalance,
  getNextSuggestedPreset,
} from './calculations';

const exerciseMap = new Map<string, Exercise>(
  SEED_EXERCISES.map((ex) => [ex.id, ex])
);

describe('Volume Math & Rotation Logic', () => {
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
    expect(balance.leftReps).toBe(10);
    expect(balance.rightReps).toBe(10);
    expect(balance.totalReps).toBe(20);
    expect(balance.totalVolume).toBe(600);
    expect(balance.isBalanced).toBe(true);

    const session: WorkoutSession = {
      id: 'sess-uni',
      dateISO: '2026-12-27',
      title: 'Day B',
      location: 'home',
      status: 'completed',
      blocks: [
        {
          id: 'b1',
          exerciseId: 'ex-single-arm-row',
          restSec: 75,
          order: 0,
        },
      ],
      sets,
      startedAt: '2026-12-27T10:00:00Z',
      completedAt: '2026-12-27T10:30:00Z',
    };

    const stats = calculateSessionStats(session, exerciseMap, 'lb');
    expect(stats.totalReps).toBe(20);
    expect(stats.totalVolume).toBe(600);
  });

  it('Pair Math Test: Standing Bicep Curls (bilateral_pair) at 10 lb x 15 = 300 lb', () => {
    const set: SetLog = {
      id: 's-pair',
      sessionExerciseId: 'b-curl',
      exerciseId: 'ex-standing-bicep-curls',
      setNumber: 1,
      side: 'both',
      weight: 10,
      unit: 'lb',
      reps: 15,
      completed: true,
    };
    expect(calculateSetVolume(set, 'bilateral_pair')).toBe(300);

    const session: WorkoutSession = {
      id: 'sess-pair',
      dateISO: '2026-12-27',
      title: 'Day A',
      location: 'home',
      status: 'completed',
      blocks: [
        {
          id: 'b-curl',
          exerciseId: 'ex-standing-bicep-curls',
          restSec: 75,
          order: 0,
        },
      ],
      sets: [set],
      startedAt: '2026-12-27T10:00:00Z',
      completedAt: '2026-12-27T10:30:00Z',
    };

    const stats = calculateSessionStats(session, exerciseMap, 'lb');
    expect(stats.totalVolume).toBe(300);
    expect(stats.totalReps).toBe(15);
  });

  it('Bilateral Single Math: Two-Hand Overhead Triceps Extension at 10 lb x 15 = 150 lb', () => {
    const vol = calculateSetVolume(
      { weight: 10, reps: 15, isWarmup: false },
      'bilateral_single'
    );
    expect(vol).toBe(150);
  });

  it('Next-Preset Rotation alternates Day A <-> Day B based on latest completed preset', () => {
    expect(getNextSuggestedPreset([], SEED_PRESETS)?.id).toBe('preset-day-a');

    const dayASession: WorkoutSession = {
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
    expect(getNextSuggestedPreset([dayASession], SEED_PRESETS)?.id).toBe(
      'preset-day-b'
    );

    const dayBSession: WorkoutSession = {
      ...dayASession,
      id: 's-b',
      dateISO: '2026-12-27',
      title: 'Day B',
      presetId: 'preset-day-b',
      completedAt: '2026-12-27T10:45:00Z',
    };
    expect(
      getNextSuggestedPreset([dayASession, dayBSession], SEED_PRESETS)?.id
    ).toBe('preset-day-a');
  });
});
