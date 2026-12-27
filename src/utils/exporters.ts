import { db } from '../db/database';
import { resetSeedGuard } from '../db/seed';
import {
  CABLE_ATTACHMENT_LABELS,
  JOINT_LABELS,
  type AppSetting,
  type EquipmentProfile,
  type Exercise,
  type FullBackupPayload,
  type ScannedMachineProfile,
  type SetLog,
  type WeightUnit,
  type WorkoutPreset,
  type WorkoutSession,
} from '../types/workout';
import {
  calculateSessionStats,
  calculateSetVolume,
  getLocalDateISO,
  getSetTag,
  getWeekdayShort,
  resolveSetLoadMode,
} from './calculations';
import { formatSplitMMSS } from './cardioMath';

/**
 * Formats a single WorkoutSession into NotebookLM / Google Docs Markdown format,
 * preserving v1 headers while appending v2 tags, RIR, tempo, filmed flags, joint notes,
 * cable attachments, and polymorphic cardio metrics.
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
    const blockSets = session.sets.filter((s) => s.sessionExerciseId === block.id);
    const workingSets = blockSets.filter((s) => getSetTag(s) !== 'warmup');
    const completedSets = workingSets.filter((s) => s.completed);

    if (exercise?.isCardio || exercise?.mechanism === 'cardio_console') {
      const cardioParts = completedSets.map((s) => {
        const mins =
          s.durationSec !== undefined
            ? `${Math.round((s.durationSec / 60) * 10) / 10} min`
            : '';
        const speedVal = s.speed ?? s.speedMphOrKph;
        const speed = speedVal !== undefined ? `${speedVal} speed` : '';
        const incline = s.inclinePct !== undefined ? `${s.inclinePct}% incline` : '';
        const dist = s.distance !== undefined ? `${s.distance} dist` : '';
        const meters = s.distanceMeters !== undefined ? `${s.distanceMeters} m` : '';
        const split = s.splitSec !== undefined ? `${formatSplitMMSS(s.splitSec)} split` : '';
        const watts = s.wattsAvg !== undefined ? `${s.wattsAvg} W` : '';
        const floors = s.floors !== undefined ? `${s.floors} floors` : '';
        const cal = s.calories !== undefined ? `${s.calories} cal` : '';
        return [mins, meters, dist, speed, incline, split, watts, floors, cal]
          .filter(Boolean)
          .join(', ');
      });
      const summary = cardioParts.filter(Boolean).join(' | ') || 'Logged';
      const notePart = block.machineSettingNote ? ` [${block.machineSettingNote}]` : '';
      lines.push(
        `* ${name}${notePart}: ${summary} — Done (${completedSets.length}/${workingSets.length || completedSets.length})`
      );
      continue;
    }

    const defaultMode = exercise?.defaultLoadMode ?? exercise?.loadMode ?? 'bilateral_single';
    const firstWeighted =
      completedSets.find((s) => s.weight !== undefined) ??
      workingSets.find((s) => s.weight !== undefined);
    const weightVal = firstWeighted?.weight;
    const unit = firstWeighted?.unit ?? preferredUnit;
    const firstMode = firstWeighted ? resolveSetLoadMode(firstWeighted, exercise) : defaultMode;

    let weightLabel = '';
    if (weightVal !== undefined) {
      if (firstMode === 'bilateral_pair') {
        weightLabel = ` (${weightVal} ${unit} pair)`;
      } else if (firstMode === 'unilateral') {
        weightLabel = ` (${weightVal} ${unit}/side)`;
      } else if (firstMode === 'assisted_bw') {
        weightLabel = ` (${weightVal} ${unit} assist)`;
      } else {
        weightLabel = ` (${weightVal} ${unit})`;
      }
    }

    const modesDiffer =
      new Set(completedSets.map((s) => resolveSetLoadMode(s, exercise))).size > 1;
    const weightsDiffer =
      new Set(completedSets.map((s) => s.weight)).size > 1;

    const repSummary = completedSets
      .map((s) => {
        const tag = getSetTag(s);
        const tagPrefix =
          tag === 'drop'
            ? 'D:'
            : tag === 'myo_mini'
            ? 'M:'
            : tag === 'test'
            ? 'T:'
            : tag === 'failure'
            ? 'F:'
            : tag === 'partial'
            ? 'P:'
            : '';
        const mode = resolveSetLoadMode(s, exercise);
        const sidePrefix = mode === 'unilateral' ? `${s.side}:` : '';
        const weightPart =
          (weightsDiffer || modesDiffer) && s.weight !== undefined
            ? `${s.weight}${s.unit}${mode === 'bilateral_pair' ? '×2' : ''}×`
            : '';
        const extras: string[] = [];
        if (s.rir !== undefined) extras.push(`RIR${s.rir}`);
        if (s.tempo) extras.push(s.tempo);
        if (s.isFilmed) extras.push('filmed');
        if (s.jointFlag && s.jointFlag.level !== 'none') {
          extras.push(`${JOINT_LABELS[s.jointFlag.joint]}:${s.jointFlag.level}`);
        }
        const extraStr = extras.length ? `(${extras.join(',')})` : '';
        return `${tagPrefix}${sidePrefix}${weightPart}${s.reps ?? 0}${extraStr}`;
      })
      .join(', ');

    const targetDenom =
      defaultMode === 'unilateral'
        ? Math.max(workingSets.length, (block.targetSets ?? 0) * 2)
        : Math.max(workingSets.length, block.targetSets ?? 0);
    const doneTag =
      completedSets.length > 0
        ? `Done (${completedSets.length}/${targetDenom || completedSets.length})`
        : `0/${targetDenom}`;

    const settingParts: string[] = [];
    if (block.machineSettingNote) settingParts.push(block.machineSettingNote);
    if (block.pulleyRatio && exercise?.mechanism === 'cable_stack') {
      settingParts.push(block.pulleyRatio);
    }
    if (block.attachment && block.attachment !== 'none') {
      settingParts.push(CABLE_ATTACHMENT_LABELS[block.attachment]);
    }
    const settingSuffix = settingParts.length ? ` [${settingParts.join(' • ')}]` : '';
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

// First 16 columns preserved in exact v1 order; v2 telemetry columns appended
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
  'SetTag',
  'LoadMode',
  'RIR',
  'Tempo',
  'PulleyRatio',
  'Attachment',
  'Watts',
  'SplitSec',
  'Floors',
  'Filmed',
  'JointFlag',
] as const;

function csvEscape(value: string | number | boolean | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateSessionsCSV(
  sessions: WorkoutSession[],
  exerciseMap: Map<string, Exercise>
): string {
  const rows: string[] = [CSV_HEADERS.join(',')];

  const sorted = [...sessions].sort(
    (a, b) =>
      a.dateISO.localeCompare(b.dateISO) || a.startedAt.localeCompare(b.startedAt)
  );

  for (const session of sorted) {
    const blockMap = new Map(session.blocks.map((b) => [b.id, b]));
    const bw = session.userBodyweightSnapshotLb ?? 150;
    for (const set of session.sets) {
      if (!set.completed) continue;
      const ex = exerciseMap.get(set.exerciseId);
      const block = blockMap.get(set.sessionExerciseId);
      const loadMode = resolveSetLoadMode(set, ex);
      const isCardio = Boolean(ex?.isCardio || ex?.mechanism === 'cardio_console');
      const volume = isCardio ? '' : calculateSetVolume(set, loadMode, false, bw);
      const machineSetting = set.machineSetting ?? block?.machineSettingNote ?? '';
      const noteParts: string[] = [];
      const speed = set.speed ?? set.speedMphOrKph;
      if (speed !== undefined) noteParts.push(`Speed: ${speed}`);
      if (set.note?.trim()) noteParts.push(set.note.trim());
      if (set.isWarmup || set.setTag === 'warmup') noteParts.push('Warmup');

      const jointStr =
        set.jointFlag && set.jointFlag.level !== 'none'
          ? `${set.jointFlag.joint}:${set.jointFlag.level}`
          : '';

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
          csvEscape(set.distance ?? set.distanceMeters),
          csvEscape(set.inclinePct),
          csvEscape(machineSetting),
          csvEscape(noteParts.join(' | ')),
          csvEscape(getSetTag(set)),
          csvEscape(loadMode),
          csvEscape(set.rir),
          csvEscape(set.tempo),
          csvEscape(block?.pulleyRatio),
          csvEscape(block?.attachment),
          csvEscape(set.wattsAvg),
          csvEscape(set.splitSec),
          csvEscape(set.floors),
          csvEscape(set.isFilmed ? 'true' : ''),
          csvEscape(jointStr),
        ].join(',')
      );
    }
  }

  return rows.join('\n');
}

export async function exportFullBackupJSON(): Promise<FullBackupPayload> {
  const exportedAt = new Date().toISOString();
  await db.appSettings.put({ key: 'lastBackupAt', value: exportedAt });
  await db.appSettings.put({ key: 'workoutsSinceBackup', value: 0 });

  const [exercises, presets, sessions, rawSettings, equipmentProfiles, machineProfiles] =
    await Promise.all([
      db.exercises.toArray(),
      db.presets.toArray(),
      db.sessions.toArray(),
      db.appSettings.toArray(),
      db.equipmentProfiles.toArray(),
      db.machineProfiles.toArray(),
    ]);

  // Never export the user's private Gemini API key into JSON backup files
  const settings = rawSettings.filter((s) => s.key !== 'geminiApiKey');

  return {
    schemaVersion: 3,
    exportedAt,
    exercises,
    presets,
    sessions,
    settings,
    equipmentProfiles,
    machineProfiles,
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
    if (
      !ex ||
      typeof ex !== 'object' ||
      typeof (ex as Exercise).id !== 'string' ||
      typeof (ex as Exercise).name !== 'string'
    ) {
      return { valid: false, error: 'One or more exercise records are malformed.' };
    }
  }
  for (const pr of obj.presets) {
    if (
      !pr ||
      typeof pr !== 'object' ||
      typeof (pr as WorkoutPreset).id !== 'string' ||
      !Array.isArray((pr as WorkoutPreset).items)
    ) {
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

  const equipmentProfiles: EquipmentProfile[] | undefined = Array.isArray(
    obj.equipmentProfiles
  )
    ? (obj.equipmentProfiles as EquipmentProfile[])
    : undefined;

  const machineProfiles: ScannedMachineProfile[] | undefined = Array.isArray(
    obj.machineProfiles
  )
    ? (obj.machineProfiles.filter(
        (mp): mp is ScannedMachineProfile =>
          Boolean(
            mp &&
              typeof mp === 'object' &&
              typeof (mp as ScannedMachineProfile).id === 'string' &&
              typeof (mp as ScannedMachineProfile).exerciseId === 'string'
          )
      ) as ScannedMachineProfile[])
    : undefined;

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
      equipmentProfiles,
      machineProfiles,
    },
  };
}

/**
 * Atomically restores full IndexedDB state from a validated v1, v2, or v3 JSON backup payload.
 * Preserves the device's existing Gemini API key if not present in the backup.
 */
export async function importFullBackupJSON(
  raw: unknown
): Promise<{
  exercises: number;
  presets: number;
  sessions: number;
  machineProfiles: number;
}> {
  const result = validateBackupPayload(raw);
  if (!result.valid || !result.payload) {
    throw new Error(result.error ?? 'Invalid backup file.');
  }

  const {
    exercises,
    presets,
    sessions,
    settings,
    equipmentProfiles,
    machineProfiles,
  } = result.payload;

  await db.transaction(
    'rw',
    [
      db.exercises,
      db.presets,
      db.sessions,
      db.appSettings,
      db.equipmentProfiles,
      db.machineProfiles,
    ],
    async () => {
      const existingApiKey = await db.appSettings.get('geminiApiKey');
      await db.exercises.clear();
      await db.presets.clear();
      await db.sessions.clear();
      await db.appSettings.clear();
      if (equipmentProfiles) await db.equipmentProfiles.clear();
      if (machineProfiles) await db.machineProfiles.clear();

      if (exercises.length > 0) await db.exercises.bulkPut(exercises);
      if (presets.length > 0) await db.presets.bulkPut(presets);
      if (sessions.length > 0) {
        await db.sessions.bulkPut(
          sessions.map((sess) => ({
            ...sess,
            mode: sess.mode ?? 'live',
            sets: sess.sets.map((s) => ({
              ...s,
              setTag: s.setTag ?? (s.isWarmup ? 'warmup' : 'working'),
            })),
          }))
        );
      }
      if (settings.length > 0) await db.appSettings.bulkPut(settings);
      // Preserve on-device API key if backup did not include one
      if (existingApiKey && !settings.some((s) => s.key === 'geminiApiKey')) {
        await db.appSettings.put(existingApiKey);
      }
      if (equipmentProfiles && equipmentProfiles.length > 0) {
        await db.equipmentProfiles.bulkPut(equipmentProfiles);
      }
      if (machineProfiles && machineProfiles.length > 0) {
        await db.machineProfiles.bulkPut(machineProfiles);
      }
      await db.appSettings.put({ key: 'seedVersion', value: 2 });
    }
  );

  resetSeedGuard();

  return {
    exercises: exercises.length,
    presets: presets.length,
    sessions: sessions.length,
    machineProfiles: machineProfiles?.length ?? 0,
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
