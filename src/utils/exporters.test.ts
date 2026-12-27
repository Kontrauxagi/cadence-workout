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

describe('Cadence v2 Exporters & Backup Validation', () => {
  it('formats Day A Markdown with YYYY-MM-DD header, pair notation, RIR, Filmed tag, and exact volume', () => {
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
        { id: 'b1', exerciseId: 'ex-standing-bicep-curls', targetSets: 3, restSec: 75, order: 0 },
        { id: 'b2', exerciseId: 'ex-overhead-triceps-ext', targetSets: 3, restSec: 75, order: 1 },
      ],
      sets: [
        { id: 's1', sessionExerciseId: 'b1', exerciseId: 'ex-standing-bicep-curls', setNumber: 1, side: 'both', weight: 10, unit: 'lb', reps: 15, completed: true },
        { id: 's2', sessionExerciseId: 'b1', exerciseId: 'ex-standing-bicep-curls', setNumber: 2, side: 'both', weight: 10, unit: 'lb', reps: 15, completed: true },
        { id: 's3', sessionExerciseId: 'b1', exerciseId: 'ex-standing-bicep-curls', setNumber: 3, side: 'both', weight: 10, unit: 'lb', reps: 15, isFilmed: true, rir: 1, completed: true },
        { id: 's4', sessionExerciseId: 'b2', exerciseId: 'ex-overhead-triceps-ext', setNumber: 1, side: 'both', weight: 10, unit: 'lb', reps: 15, completed: true },
      ],
    };

    const md = formatSessionMarkdown(session, exerciseMap, 'lb');
    expect(md).toContain('## 2026-12-27 (Sun) — Day A (Arms & Shoulders)');
    expect(md).toContain('Standing Bicep Curls (Supinated) (10 lb pair): 15, 15, 15(RIR1,filmed) — Done (3/3)');
    expect(md).toContain('**Session Volume:** 1,050 lb | **Total Reps:** 60');
  });

  it('keeps exact 16 v1 CSV columns first and appends v2 telemetry columns', () => {
    const expectedPrefix = [
      'Date',
      'Session Title',
      'Location',
      'Exercise',
      'Category',
      'Set',
      'Side',
      'Weight',
      'Unit',
      'Reps',
      'Volume',
      'DurationSec',
      'Distance',
      'InclinePct',
      'MachineSetting',
      'Note',
    ];
    expect(CSV_HEADERS.slice(0, 16)).toEqual(expectedPrefix);

    const gymSession: WorkoutSession = {
      id: 'sess-gym',
      dateISO: '2026-12-26',
      title: 'Gym Session',
      location: 'gym',
      status: 'completed',
      startedAt: '2026-12-26T15:00:00Z',
      completedAt: '2026-12-26T16:00:00Z',
      blocks: [
        { id: 'b-pend', exerciseId: 'ex-pendulum-squat', machineSettingNote: 'Pin 3, Counterweight 20lb', baseWeightLb: 60, restSec: 120, order: 0 },
        { id: 'b-rowerg', exerciseId: 'ex-concept2-rowerg', restSec: 0, order: 1 },
      ],
      sets: [
        { id: 's-p1', sessionExerciseId: 'b-pend', exerciseId: 'ex-pendulum-squat', setNumber: 1, side: 'both', weight: 90, baseWeightSnapshot: 60, unit: 'lb', reps: 10, machineSetting: 'Pin 3, Counterweight 20lb', rir: 2, completed: true },
        { id: 's-r1', sessionExerciseId: 'b-rowerg', exerciseId: 'ex-concept2-rowerg', setNumber: 1, side: 'both', unit: 'lb', durationSec: 480, distanceMeters: 2000, splitSec: 120, wattsAvg: 203, completed: true },
      ],
    };

    const csv = generateSessionsCSV([gymSession], exerciseMap);
    const lines = csv.split('\n');
    expect(lines[0]).toBe(CSV_HEADERS.join(','));
    expect(lines[1]).toContain('plates_plus_base');
    expect(lines[1]).toContain('1500'); // (60+90)*10
    expect(lines[2]).toContain('203,120');
  });

  it('accepts both v1 and v2 JSON backup schemas and rejects malformed payloads', () => {
    const v1 = validateBackupPayload({
      schemaVersion: 1,
      exportedAt: '2026-12-26T12:00:00Z',
      exercises: SEED_EXERCISES,
      presets: SEED_PRESETS,
      sessions: [],
      settings: [{ key: 'defaultUnit', value: 'lb' }],
    });
    expect(v1.valid).toBe(true);

    const v2 = validateBackupPayload({
      schemaVersion: 2,
      exportedAt: '2026-12-26T12:00:00Z',
      exercises: SEED_EXERCISES,
      presets: SEED_PRESETS,
      sessions: [],
      settings: [],
      equipmentProfiles: [],
    });
    expect(v2.valid).toBe(true);

    expect(validateBackupPayload({ exercises: 'nope' }).valid).toBe(false);
  });
});
