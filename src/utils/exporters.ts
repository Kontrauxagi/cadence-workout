import { db } from '../db/database';
import { resetSeedGuard } from '../db/seed';
import type {
  AppSetting,
  Exercise,
  FullBackupPayload,
  SetLog,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../types/workout';
import {
  calculateSessionStats,
  calculateSetVolume,
  getLocalDateISO,
  getWeekdayShort,
} from './calculations';

/**
 * Formats a single WorkoutSession into the clean NotebookLM / Google Docs Markdown format:
 *
 * ## 2026-12-27 (Sun) — Day A (Arms & Shoulders)
 * * Standing Bicep Curls (10 lb pair): 15, 15, 15 — Done (3/3)
 * ...
 * * **Session Volume:** 2,420 lb | **Total Reps:** 150
 */
export function formatSessionMarkdown(
  session: WorkoutSession,
  exerciseMap: Map<string, Exercise>,
  preferredUnit: WeightUnit = 'lb'
): string {
  const weekday = getWeekdayShort(session.dateISO);
  const dateHeader = weekday ? `${session.dateISO} (${weekday})` : session.dateISO;
  const lines: string[] = [`## ${dateHeader} — ${session.title}`];

  const sortedBlocks = [...session.blocks].sort((a, b) => a.order - b.order);

  for (const block of sortedBlocks) {
    const exercise = exerciseMap.get(block.exerciseId);
    const name = exercise?.name ?? block.exerciseId;
    const blockSets = session.sets.filter(
      (s) => s.sessionExerciseId === block.id && !s.isWarmup
    );
    const completedSets = blockSets.filter((s) => s.completed);

    if (exercise?.isCardio) {
      const cardioParts = completedSets.map((s) => {
        const mins =
          s.durationSec !== undefined
            ? `${Math.round((s.durationSec / 60) * 10) / 10} min`
            : '';
        const speed = s.speed !== undefined ? `${s.speed} speed` : '';
        const incline = s.inclinePct !== undefined ? `${s.inclinePct}% incline` : '';
        const dist = s.distance !== undefined ? `${s.distance} dist` : '';
        return [mins, speed, incline, dist].filter(Boolean).join(', ');
      });
      const summary = cardioParts.filter(Boolean).join(' | ') || 'Logged';
      const notePart = block.machineSettingNote ? ` [${block.machineSettingNote}]` : '';
      lines.push(
        `* ${name}${notePart}: ${summary} — Done (${completedSets.length}/${blockSets.length || completedSets.length})`
      );
      continue;
    }

    const loadMode = exercise?.loadMode ?? 'bilateral_single';
    const firstWeighted =
      completedSets.find((s) => s.weight !== undefined) ??
      blockSets.find((s) => s.weight !== undefined);
    const weightVal = firstWeighted?.weight;
    const unit = firstWeighted?.unit ?? preferredUnit;

    let weightLabel = '';
    if (weightVal !== undefined) {
      if (loadMode === 'bilateral_pair') {
        weightLabel = ` (${weightVal} ${unit} pair)`;
      } else if (loadMode === 'unilateral') {
        weightLabel = ` (${weightVal} ${unit}/side)`;
      } else {
        weightLabel = ` (${weightVal} ${unit})`;
      }
    }

    let repSummary = '';
    if (loadMode === 'unilateral') {
      repSummary = completedSets
        .map((s) => `${s.side}:${s.reps ?? 0}`)
        .join(', ');
    } else {
      const weightsDiffer =
        new Set(completedSets.map((s) => s.weight)).size > 1;
      repSummary = completedSets
        .map((s) =>
          weightsDiffer && s.weight !== undefined
            ? `${s.weight}${s.unit}×${s.reps ?? 0}`
            : String(s.reps ?? 0)
        )
        .join(', ');
    }

    const targetDenom =
      loadMode === 'unilateral'
        ? Math.max(blockSets.length, (block.targetSets ?? 0) * 2)
        : Math.max(blockSets.length, block.targetSets ?? 0);
    const doneTag =
      completedSets.length > 0
        ? `Done (${completedSets.length}/${targetDenom || completedSets.length})`
        : `0/${targetDenom}`;

    const settingSuffix = block.machineSettingNote
      ? ` [${block.machineSettingNote}]`
      : '';
    const swapSuffix = block.swappedFromExerciseId
      ? ` (swapped from ${exerciseMap.get(block.swappedFromExerciseId)?.name ?? block.swappedFromExerciseId})`
      : '';

    lines.push(
      `* ${name}${weightLabel}${settingSuffix}${swapSuffix}: ${repSummary || '—'} — ${doneTag}`
    );
  }

  const stats = calculateSessionStats(session, exerciseMap, preferredUnit);
  const volumeFormatted = stats.totalVolume.toLocaleString('en-US');
  const cardioPart =
    stats.cardioMinutes > 0 ? ` | **Cardio:** ${stats.cardioMinutes} min` : '';
  lines.push(
    `* **Session Volume:** ${volumeFormatted} ${stats.volumeUnit} | **Total Reps:** ${stats.totalReps}${cardioPart}`
  );

  if (session.sessionNotes?.trim()) {
    lines.push(`* **Notes:** ${session.sessionNotes.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Formats multiple sessions into a single Markdown roll-up sorted by date descending.
 */
export function formatSessionsMarkdownRollup(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  preferredUnit: WeightUnit = 'lb'
): string {
  const sorted = [...sessions].sort((a, b) =>
    (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)
  );
  return sorted
    .map((s) => formatSessionMarkdown(s, exerciseMap, preferredUnit))
    .join('\n\n');
}

export const CSV_HEADERS = [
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
] as const;

function csvEscape(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates Google Sheets compatible CSV with exact Section 6.5 columns.
 */
export function generateSessionsCSV(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>
): string {
  const rows: string[] = [CSV_HEADERS.join(',')];

  const sorted = [...sessions].sort((a, b) =>
    a.dateISO.localeCompare(b.dateISO) || a.startedAt.localeCompare(b.startedAt)
  );

  for (const session of sorted) {
    const blockMap = new Map(session.blocks.map((b) => [b.id, b]));
    for (const set of session.sets) {
      if (!set.completed) continue;
      const ex = exerciseMap.get(set.exerciseId);
      const block = blockMap.get(set.sessionExerciseId);
      const loadMode = ex?.loadMode ?? 'bilateral_single';
      const volume = ex?.isCardio
        ? ''
        : calculateSetVolume(set, loadMode, false);
      const machineSetting = set.machineSetting ?? block?.machineSettingNote ?? '';
      const noteParts: string[] = [];
      if (set.speed !== undefined) noteParts.push(`Speed: ${set.speed}`);
      if (set.note?.trim()) noteParts.push(set.note.trim());
      if (set.isWarmup) noteParts.push('Warmup');

      rows.push(
        [
          csvEscape(session.dateISO),
          csvEscape(session.title),
          csvEscape(session.location),
          csvEscape(ex?.name ?? set.exerciseId),
          csvEscape(ex?.category ?? ''),
          csvEscape(set.setNumber),
          csvEscape(set.side),
          csvEscape(set.weight),
          csvEscape(set.unit),
          csvEscape(set.reps),
          csvEscape(volume),
          csvEscape(set.durationSec),
          csvEscape(set.distance),
          csvEscape(set.inclinePct),
          csvEscape(machineSetting),
          csvEscape(noteParts.join(' | ')),
        ].join(',')
      );
    }
  }

  return rows.join('\n');
}

export async function exportFullBackupJSON(): Promise<FullBackupPayload> {
  const exportedAt = new Date().toISOString();
  await db.appSettings.put({ key: 'lastBackupAt', value: exportedAt });

  const [exercises, presets, sessions, settings] = await Promise.all([
    db.exercises.toArray(),
    db.presets.toArray(),
    db.sessions.toArray(),
    db.appSettings.toArray(),
  ]);

  return {
    schemaVersion: 1,
    exportedAt,
    exercises,
    presets,
    sessions,
    settings,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: FullBackupPayload;
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.exercises)) {
    return { valid: false, error: 'Missing or invalid "exercises" array.' };
  }
  if (!Array.isArray(obj.presets)) {
    return { valid: false, error: 'Missing or invalid "presets" array.' };
  }
  if (!Array.isArray(obj.sessions)) {
    return { valid: false, error: 'Missing or invalid "sessions" array.' };
  }

  for (const ex of obj.exercises) {
    if (!ex || typeof ex !== 'object' || typeof (ex as Exercise).id !== 'string' || typeof (ex as Exercise).name !== 'string') {
      return { valid: false, error: 'One or more exercise records are malformed.' };
    }
  }
  for (const pr of obj.presets) {
    if (!pr || typeof pr !== 'object' || typeof (pr as WorkoutPreset).id !== 'string' || !Array.isArray((pr as WorkoutPreset).items)) {
      return { valid: false, error: 'One or more preset records are malformed.' };
    }
  }
  for (const sess of obj.sessions) {
    if (
      !sess ||
      typeof sess !== 'object' ||
      typeof (sess as WorkoutSession).id !== 'string' ||
      !Array.isArray((sess as WorkoutSession).blocks) ||
      !Array.isArray((sess as WorkoutSession).sets)
    ) {
      return { valid: false, error: 'One or more session records are malformed.' };
    }
    for (const st of (sess as WorkoutSession).sets) {
      if (!st || typeof st !== 'object' || typeof (st as SetLog).id !== 'string') {
        return { valid: false, error: 'One or more set log records are malformed.' };
      }
    }
  }

  const settings: AppSetting[] = Array.isArray(obj.settings)
    ? (obj.settings.filter(
        (s): s is AppSetting =>
          Boolean(s && typeof s === 'object' && typeof (s as AppSetting).key === 'string')
      ) as AppSetting[])
    : [];

  return {
    valid: true,
    payload: {
      schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
      exportedAt:
        typeof obj.exportedAt === 'string'
          ? obj.exportedAt
          : new Date().toISOString(),
      exercises: obj.exercises as Exercise[],
      presets: obj.presets as WorkoutPreset[],
      sessions: obj.sessions as WorkoutSession[],
      settings,
    },
  };
}

/**
 * Atomically restores full IndexedDB state from a validated JSON backup payload.
 */
export async function importFullBackupJSON(
  raw: unknown
): Promise<{ exercises: number; presets: number; sessions: number }> {
  const result = validateBackupPayload(raw);
  if (!result.valid || !result.payload) {
    throw new Error(result.error ?? 'Invalid backup file.');
  }

  const { exercises, presets, sessions, settings } = result.payload;

  await db.transaction(
    'rw',
    [db.exercises, db.presets, db.sessions, db.appSettings],
    async () => {
      await db.exercises.clear();
      await db.presets.clear();
      await db.sessions.clear();
      await db.appSettings.clear();

      if (exercises.length > 0) await db.exercises.bulkPut(exercises);
      if (presets.length > 0) await db.presets.bulkPut(presets);
      if (sessions.length > 0) await db.sessions.bulkPut(sessions);
      if (settings.length > 0) await db.appSettings.bulkPut(settings);
      await db.appSettings.put({ key: 'seedVersion', value: 1 });
    }
  );

  resetSeedGuard();

  return {
    exercises: exercises.length,
    presets: presets.length,
    sessions: sessions.length,
  };
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function makeExportFilename(prefix: string, ext: string): string {
  return `${prefix}-${getLocalDateISO()}.${ext}`;
}
