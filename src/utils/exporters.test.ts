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

  it('accepts v1, v2, and v3 JSON backup schemas and validates machineProfiles', () => {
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

    const v3 = validateBackupPayload({
      schemaVersion: 3,
      exportedAt: '2026-12-27T01:00:00Z',
      exercises: SEED_EXERCISES,
      presets: SEED_PRESETS,
      sessions: [],
      settings: [{ key: 'geminiModel', value: 'gemini-3.8-flash' }],
      equipmentProfiles: [],
      machineProfiles: [
        {
          id: 'mp-1',
          exerciseId: 'ex-hip-thrust-machine',
          nickname: 'Hip Thrust near turf',
          detectedName: 'Plate-Loaded Standing Hip Thrust',
          confidence: 'high',
          adjustments: [{ label: 'Hip Pad', guidance: 'Align at crease', mySetting: '2' }],
          formCues: ['Brace core'],
          commonMistakes: ['Overarching lower back'],
          createdAt: '2026-12-27T00:00:00Z',
          updatedAt: '2026-12-27T00:00:00Z',
        },
        // Malformed entry without id should be filtered safely
        { bad: true },
      ],
    });
    expect(v3.valid).toBe(true);
    expect(v3.payload?.schemaVersion).toBe(3);
    expect(v3.payload?.machineProfiles).toHaveLength(1);
    expect(v3.payload?.machineProfiles?.[0].nickname).toBe('Hip Thrust near turf');

    expect(validateBackupPayload({ exercises: 'nope' }).valid).toBe(false);
  });

  it('exportFullBackupJSON excludes geminiApiKey and pendingScans while including machineProfiles', async () => {
    const { db } = await import('../db/database');
    const { exportFullBackupJSON } = await import('./exporters');
    const { vi } = await import('vitest');

    const putSpy = vi.spyOn(db.appSettings, 'put').mockResolvedValue('lastBackupAt' as never);
    vi.spyOn(db.exercises, 'toArray').mockResolvedValue([]);
    vi.spyOn(db.presets, 'toArray').mockResolvedValue([]);
    vi.spyOn(db.sessions, 'toArray').mockResolvedValue([]);
    vi.spyOn(db.equipmentProfiles, 'toArray').mockResolvedValue([]);
    vi.spyOn(db.appSettings, 'toArray').mockResolvedValue([
      { key: 'defaultUnit', value: 'lb' },
      { key: 'geminiApiKey', value: 'AIzaSECRET_DO_NOT_EXPORT' },
      { key: 'geminiModel', value: 'gemini-3.8-flash' },
    ]);
    const sampleProfile = {
      id: 'mp-export-1',
      exerciseId: 'ex-hip-thrust-machine',
      detectedName: 'Hip Thrust Machine',
      confidence: 'high' as const,
      adjustments: [{ label: 'Seat', guidance: 'Line up pivot', mySetting: '4' }],
      formCues: ['Drive through heels'],
      commonMistakes: ['Rushing reps'],
      createdAt: '2026-12-27T00:00:00Z',
      updatedAt: '2026-12-27T00:00:00Z',
    };
    vi.spyOn(db.machineProfiles, 'toArray').mockResolvedValue([sampleProfile]);

    const payload = await exportFullBackupJSON();
    expect(payload.schemaVersion).toBe(3);
    expect(payload.machineProfiles).toEqual([sampleProfile]);
    expect(payload.settings.some((s) => s.key === 'geminiApiKey')).toBe(false);
    expect(payload.settings.some((s) => s.key === 'geminiModel')).toBe(true);
    expect('pendingScans' in payload).toBe(false);
    expect(putSpy).toHaveBeenCalled();

    vi.restoreAllMocks();
  });
});
