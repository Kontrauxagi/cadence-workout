import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES, SEED_PRESETS } from '../db/seed';
import type { Exercise, WorkoutSession } from '../types/workout';
import {
  computePresetDiff,
  computeWeeklyFractionalVolume,
  getDoubleProgressionSuggestion,
} from './analytics';

const exerciseMap = new Map<string, Exercise>(
  SEED_EXERCISES.map((ex) => [ex.id, ex])
);

describe('Hypertrophy Analytics, Fractional Volume & Preset Diff', () => {
  it('computes 7-day fractional volume (1.0 primary, 0.5 secondary, L+R = 1.0, excludes warmup/drop/RIR>4)', () => {
    const session: WorkoutSession = {
      id: 's1',
      dateISO: '2026-12-26',
      title: 'Day B',
      presetId: 'preset-day-b',
      location: 'home',
      status: 'completed',
      startedAt: '2026-12-26T10:00:00Z',
      completedAt: '2026-12-26T10:40:00Z',
      blocks: [
        { id: 'b-row', exerciseId: 'ex-single-arm-row', restSec: 75, order: 0 },
        { id: 'b-fp', exerciseId: 'ex-floor-press', restSec: 75, order: 1 },
      ],
      sets: [
        // Unilateral L+R pair for Set 1 -> counts as 1.0 muscle set total!
        {
          id: 'r1L',
          sessionExerciseId: 'b-row',
          exerciseId: 'ex-single-arm-row',
          setNumber: 1,
          side: 'L',
          weight: 30,
          unit: 'lb',
          reps: 10,
          completed: true,
        },
        {
          id: 'r1R',
          sessionExerciseId: 'b-row',
          exerciseId: 'ex-single-arm-row',
          setNumber: 1,
          side: 'R',
          weight: 30,
          unit: 'lb',
          reps: 10,
          completed: true,
        },
        // Warmup -> 0
        {
          id: 'fp-w',
          sessionExerciseId: 'b-fp',
          exerciseId: 'ex-floor-press',
          setNumber: 0,
          setTag: 'warmup',
          side: 'both',
          weight: 5,
          unit: 'lb',
          reps: 10,
          completed: true,
        },
        // Working set -> 1.0 chest_mid, 0.5 triceps, 0.5 front_delts
        {
          id: 'fp-1',
          sessionExerciseId: 'b-fp',
          exerciseId: 'ex-floor-press',
          setNumber: 1,
          setTag: 'working',
          side: 'both',
          weight: 10,
          unit: 'lb',
          reps: 15,
          rir: 2,
          completed: true,
        },
        // Drop set -> 0 muscle credit
        {
          id: 'fp-d',
          sessionExerciseId: 'b-fp',
          exerciseId: 'ex-floor-press',
          setNumber: 1,
          setTag: 'drop',
          side: 'both',
          weight: 8,
          unit: 'lb',
          reps: 10,
          completed: true,
        },
        // RIR > 4 -> 0 muscle credit
        {
          id: 'fp-easy',
          sessionExerciseId: 'b-fp',
          exerciseId: 'ex-floor-press',
          setNumber: 2,
          setTag: 'working',
          side: 'both',
          weight: 5,
          unit: 'lb',
          reps: 10,
          rir: 5,
          completed: true,
        },
      ],
    };

    const vol = computeWeeklyFractionalVolume([session], exerciseMap, '2026-12-26');
    expect(vol.get('lats')).toBe(1);
    expect(vol.get('chest_mid')).toBe(1);
    expect(vol.get('triceps')).toBe(0.5);
    expect(vol.get('front_delts')).toBe(0.5);
  });

  it('suppresses double-progression prompt when a jointFlag was logged', () => {
    const cleanSession: WorkoutSession = {
      id: 's-clean',
      dateISO: '2026-12-26',
      title: 'Day A',
      presetId: 'preset-day-a',
      location: 'home',
      status: 'completed',
      startedAt: '2026-12-26T10:00:00Z',
      completedAt: '2026-12-26T10:30:00Z',
      blocks: [],
      sets: [
        {
          id: 'c1',
          sessionExerciseId: 'b1',
          exerciseId: 'ex-lateral-raises',
          setNumber: 1,
          side: 'both',
          weight: 3,
          unit: 'lb',
          reps: 15,
          completed: true,
        },
      ],
    };

    const ready = getDoubleProgressionSuggestion({
      exerciseId: 'ex-lateral-raises',
      targetRepRange: '12-15',
      completedSessions: [cleanSession],
      discreteWeights: [2, 3, 5, 8, 10],
    });
    expect(ready?.ready).toBe(true);
    expect(ready?.nextWeight).toBe(5);

    const flagged: WorkoutSession = {
      ...cleanSession,
      sets: [
        {
          ...cleanSession.sets[0],
          jointFlag: { joint: 'elbow', level: 'mild_awareness' },
        },
      ],
    };
    expect(
      getDoubleProgressionSuggestion({
        exerciseId: 'ex-lateral-raises',
        targetRepRange: '12-15',
        completedSessions: [flagged],
        discreteWeights: [2, 3, 5, 8, 10],
      })
    ).toBeNull();
  });

  it('detects Preset Diff when an exercise is swapped inside a session', () => {
    const dayB = SEED_PRESETS.find((p) => p.id === 'preset-day-b')!;
    const session: WorkoutSession = {
      id: 's-diff',
      dateISO: '2026-12-26',
      title: dayB.name,
      presetId: dayB.id,
      location: 'home',
      status: 'completed',
      startedAt: '2026-12-26T10:00:00Z',
      blocks: dayB.items.map((it, idx) => ({
        id: `b-${idx}`,
        exerciseId:
          it.exerciseId === 'ex-floor-press'
            ? 'ex-standing-squeeze-press'
            : it.exerciseId,
        restSec: it.restSec,
        order: idx,
      })),
      sets: [],
    };
    const diff = computePresetDiff(session, dayB, exerciseMap);
    expect(diff.hasChanges).toBe(true);
    expect(diff.changes[0]).toContain('Floor Press');
    expect(diff.changes[0]).toContain('Standing Squeeze Press');
  });
});
