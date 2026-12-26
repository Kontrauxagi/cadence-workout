import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSetting,
  AppSettingsSnapshot,
  Exercise,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../types/workout';

export class WorkoutDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  presets!: EntityTable<WorkoutPreset, 'id'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  appSettings!: EntityTable<AppSetting, 'key'>;

  constructor() {
    super('WorkoutLoggerPWA');
    this.version(1).stores({
      exercises: 'id, name, category, isCardio',
      presets: 'id, code, location, updatedAt',
      sessions: 'id, dateISO, presetId, status, startedAt',
      appSettings: 'key',
    });
  }
}

export const db = new WorkoutDatabase();

export async function getAppSettingsSnapshot(): Promise<AppSettingsSnapshot> {
  const rows = await db.appSettings.toArray();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const unit = map.get('defaultUnit');
  return {
    defaultUnit: unit === 'kg' ? 'kg' : 'lb',
    restTimerSound: map.get('restTimerSound') !== false,
    restTimerVibration: map.get('restTimerVibration') !== false,
    lastBackupAt:
      typeof map.get('lastBackupAt') === 'string'
        ? (map.get('lastBackupAt') as string)
        : undefined,
  };
}

export async function updateAppSetting<K extends AppSetting['key']>(
  key: K,
  value: AppSetting['value']
): Promise<void> {
  await db.appSettings.put({ key, value });
}

export async function setDefaultUnit(unit: WeightUnit): Promise<void> {
  await updateAppSetting('defaultUnit', unit);
}
