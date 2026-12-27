import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSetting,
  AppSettingsSnapshot,
  EquipmentCategory,
  EquipmentProfile,
  Exercise,
  ResistanceMechanism,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../types/workout';

function inferMechanismFromCategory(category: EquipmentCategory): ResistanceMechanism {
  switch (category) {
    case 'cable':
      return 'cable_stack';
    case 'smith':
      return 'plate_loaded_sled';
    case 'machine':
      return 'pin_selectorized';
    case 'bodyweight':
      return 'bodyweight';
    case 'cardio':
      return 'cardio_console';
    case 'dumbbell':
    case 'barbell':
    case 'bench':
    default:
      return 'free_weight';
  }
}

export class WorkoutDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  presets!: EntityTable<WorkoutPreset, 'id'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  appSettings!: EntityTable<AppSetting, 'key'>;
  equipmentProfiles!: EntityTable<EquipmentProfile, 'id'>;

  constructor() {
    // Keep DB name unchanged so existing v1 sessions upgrade seamlessly
    super('WorkoutLoggerPWA');

    this.version(1).stores({
      exercises: 'id, name, category, isCardio',
      presets: 'id, code, location, updatedAt',
      sessions: 'id, dateISO, presetId, status, startedAt',
      appSettings: 'key',
    });

    this.version(2)
      .stores({
        exercises: 'id, name, category, mechanism, isCardio',
        presets: 'id, code, location, updatedAt',
        sessions: 'id, dateISO, presetId, status, startedAt',
        appSettings: 'key',
        equipmentProfiles: 'id, location',
      })
      .upgrade(async (tx) => {
        await tx
          .table('exercises')
          .toCollection()
          .modify((ex: Exercise) => {
            if (!ex.aliases) ex.aliases = [];
            if (!ex.mechanism) ex.mechanism = inferMechanismFromCategory(ex.category);
            if (!ex.defaultLoadMode) ex.defaultLoadMode = ex.loadMode ?? 'bilateral_single';
            if (!ex.primaryMuscles) ex.primaryMuscles = [];
            if (!ex.secondaryMuscles) ex.secondaryMuscles = [];
            if (!ex.pinnedSetupNote && ex.setupHint) ex.pinnedSetupNote = ex.setupHint;
          });

        await tx
          .table('sessions')
          .toCollection()
          .modify((session: WorkoutSession) => {
            if (!session.mode) session.mode = 'live';
            if (Array.isArray(session.sets)) {
              session.sets = session.sets.map((s) => ({
                ...s,
                setTag: s.setTag ?? (s.isWarmup ? 'warmup' : 'working'),
              }));
            }
          });
      });
  }
}

export const db = new WorkoutDatabase();

export async function getAppSettingsSnapshot(): Promise<AppSettingsSnapshot> {
  const rows = await db.appSettings.toArray();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const unit = map.get('defaultUnit');
  const bwRaw = Number(map.get('userBodyweightLb'));
  const workoutsRaw = Number(map.get('workoutsSinceBackup'));

  return {
    defaultUnit: unit === 'kg' ? 'kg' : 'lb',
    restTimerSound: map.get('restTimerSound') !== false,
    restTimerVibration: map.get('restTimerVibration') !== false,
    lastBackupAt:
      typeof map.get('lastBackupAt') === 'string'
        ? (map.get('lastBackupAt') as string)
        : undefined,
    userBodyweightLb: !Number.isNaN(bwRaw) && bwRaw > 0 ? bwRaw : 150,
    activeProfileId:
      typeof map.get('activeProfileId') === 'string'
        ? (map.get('activeProfileId') as string)
        : 'profile-home',
    workoutsSinceBackup: !Number.isNaN(workoutsRaw) && workoutsRaw >= 0 ? workoutsRaw : 0,
    keepScreenAwake: map.get('keepScreenAwake') === true,
    dismissedInstallBanner: map.get('dismissedInstallBanner') === true,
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

export async function appendHomeDumbbellWeight(
  profileId: string,
  weight: number
): Promise<void> {
  if (!weight || weight <= 0 || weight > 300) return;
  const profile = await db.equipmentProfiles.get(profileId);
  if (!profile || profile.location !== 'home') return;
  const list = profile.discreteDumbbellWeightsLb ?? [];
  const rounded = Math.round(weight * 100) / 100;
  if (list.some((w) => Math.abs(w - rounded) < 0.01)) return;
  const next = [...list, rounded].sort((a, b) => a - b);
  await db.equipmentProfiles.put({ ...profile, discreteDumbbellWeightsLb: next });
}
