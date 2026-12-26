import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES, SEED_PRESETS } from '../db/seed';
import type { Exercise, WorkoutSession } from '../types/workout';
import {
  CSV_HEADERS,
  formatSessionMarkdown,
  generateSessionsCSV,
  validateBackupPayload,
} from './exporters';

const exerciseMap = new Map<string, Exercise>(
  SEED_EXERCISES.map((ex) => [ex.id, ex])
);

describe('Exporters & Backup Validation', () => {
  it('formats Day A Markdown output with YYYY-MM-DD header, pair notation, and exact volume', () => {
    const session: WorkoutSession = {
      id: 'sess-md-1',
      dateISO: '2026-12-27',
      title: 'Day A (Arms & Shoulders)',
      presetId: 'preset-day-a',
      location: 'home',
      status: 'completed',
      startedAt: '2026-12-27T10:00:00Z',
      completedAt: '2026-12-27T10:40:00Z',
      blocks: [
        {
          id: 'b1',
          exerciseId: 'ex-standing-bicep-curls',
          targetSets: 3,
          restSec: 75,
          order: 0,
        },
        {
          id: 'b2',
          exerciseId: 'ex-overhead-triceps-ext',
          targetSets: 3,
          restSec: 75,
          order: 1,
        },
      ],
      sets: [
        {
          id: 's1',
          sessionExerciseId: 'b1',
          exerciseId: 'ex-standing-bicep-curls',
          setNumber: 1,
          side: 'both',
          weight: 10,
          unit: 'lb',
          reps: 15,
          completed: true,
        },
        {
          id: 's2',
          sessionExerciseId: 'b1',
          exerciseId: 'ex-standing-bicep-curls',
          setNumber: 2,
          side: 'both',
          weight: 10,
          unit: 'lb',
          reps: 15,
          completed: true,
        },
        {
          id: 's3',
          sessionExerciseId: 'b1',
          exerciseId: 'ex-standing-bicep-curls',
          setNumber: 3,
          side: 'both',
          weight: 10,
          unit: 'lb',
          reps: 15,
          completed: true,
        },
        {
          id: 's4',
          sessionExerciseId: 'b2',
          exerciseId: 'ex-overhead-triceps-ext',
          setNumber: 1,
          side: 'both',
          weight: 10,
          unit: 'lb',
          reps: 15,
          completed: true,
        },
      ],
    };

    const md = formatSessionMarkdown(session, exerciseMap, 'lb');
    expect(md).toContain('## 2026-12-27 (Sun) — Day A (Arms & Shoulders)');
    expect(md).toContain(
      '* Standing Bicep Curls (Supinated) (10 lb pair): 15, 15, 15 — Done (3/3)'
    );
    expect(md).toContain(
      '* Two-Hand Overhead Triceps Extension (10 lb): 15 — Done (1/3)'
    );
    // 3 * (10 * 2 * 15) = 900 + 150 = 1,050 lb, 60 reps
    expect(md).toContain('**Session Volume:** 1,050 lb | **Total Reps:** 60');
  });

  it('exports Gym Hybrid Session to exact 16-column CSV with machine settings and treadmill cardio fields', () => {
    const gymSession: WorkoutSession = {
      id: 'sess-gym',
      dateISO: '2026-12-26',
      title: 'Gym Session',
      location: 'gym',
      status: 'completed',
      startedAt: '2026-12-26T15:00:00Z',
      completedAt: '2026-12-26T16:00:00Z',
      blocks: [
        {
          id: 'b-pend',
          exerciseId: 'ex-pendulum-squat',
          machineSettingNote: 'Pin 3, Counterweight 20lb',
          restSec: 120,
          order: 0,
        },
        {
          id: 'b-tread',
          exerciseId: 'ex-treadmill',
          restSec: 0,
          order: 1,
        },
      ],
      sets: [
        {
          id: 's-p1',
          sessionExerciseId: 'b-pend',
          exerciseId: 'ex-pendulum-squat',
          setNumber: 1,
          side: 'both',
          weight: 90,
          unit: 'lb',
          reps: 10,
          machineSetting: 'Pin 3, Counterweight 20lb',
          completed: true,
        },
        {
          id: 's-t1',
          sessionExerciseId: 'b-tread',
          exerciseId: 'ex-treadmill',
          setNumber: 1,
          side: 'both',
          unit: 'lb',
          durationSec: 900,
          speed: 3.5,
          inclinePct: 4,
          distance: 0.88,
          completed: true,
        },
      ],
    };

    const csv = generateSessionsCSV([gymSession], exerciseMap);
    const lines = csv.split('\n');
    expect(lines[0]).toBe(CSV_HEADERS.join(','));
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('Pendulum Squat,machine,1,both,90,lb,10,900');
    expect(lines[1]).toContain('"Pin 3, Counterweight 20lb"');
    expect(lines[2]).toContain('Treadmill,cardio,1,both');
    expect(lines[2]).toContain(',900,0.88,4,,Speed: 3.5');
  });

  it('validates JSON backup schema and rejects malformed payloads', () => {
    const valid = validateBackupPayload({
      schemaVersion: 1,
      exportedAt: '2026-12-26T12:00:00Z',
      exercises: SEED_EXERCISES,
      presets: SEED_PRESETS,
      sessions: [],
      settings: [{ key: 'defaultUnit', value: 'lb' }],
    });
    expect(valid.valid).toBe(true);

    const invalid = validateBackupPayload({ exercises: 'not-an-array' });
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toBeTruthy();
  });
});
