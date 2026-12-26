export type WeightUnit = 'lb' | 'kg';

export type EquipmentCategory =
  | 'dumbbell'
  | 'barbell'
  | 'cable'
  | 'smith'
  | 'machine'
  | 'bench'
  | 'bodyweight'
  | 'cardio';

/**
 * Defines how weight and sides are tracked and calculated for volume:
 * - 'bilateral_single': One shared implement (e.g., Two-Hand Overhead Triceps Extension w/ one 10 lb bell, machines, barbell) -> Volume = weight * reps
 * - 'bilateral_pair': Pair of implements moved together (e.g., 10 lb dumbbell pair curls) -> Volume = (weight * 2) * reps
 * - 'unilateral': Logged separately per Left and Right side (e.g., Single-Arm Bent-Over Row) -> Volume = weight * reps per side logged
 */
export type LoadTrackingMode = 'bilateral_single' | 'bilateral_pair' | 'unilateral';

export interface Exercise {
  id: string;
  name: string;
  category: EquipmentCategory;
  muscleGroups: string[];
  loadMode: LoadTrackingMode;
  defaultRestSec: number;
  formCues: string[];
  setupHint?: string; // e.g., "Seat 4, Pin 6", "One hand braced on bed"
  isCardio?: boolean;
  isArchived?: boolean;
}

export interface PresetExerciseItem {
  id: string; // Unique row ID within preset
  exerciseId: string;
  targetSets: number;
  targetRepRange: string; // e.g., "10-15", "8-12"
  defaultWeight?: number; // Per-hand weight if bilateral_pair
  unit: WeightUnit;
  restSec: number;
  notes?: string;
}

export interface WorkoutPreset {
  id: string; // e.g., 'preset-day-a', 'preset-day-b'
  code: string; // 'A', 'B', or custom badge
  name: string;
  subtitle?: string;
  location: 'home' | 'gym' | 'any';
  items: PresetExerciseItem[];
  updatedAt: string;
}

export interface SetLog {
  id: string;
  sessionExerciseId: string; // Links to SessionExerciseBlock.id
  exerciseId: string;
  setNumber: number;
  side: 'both' | 'L' | 'R';
  weight?: number;
  unit: WeightUnit;
  reps?: number;
  // Cardio-specific optional fields
  durationSec?: number;
  distance?: number; // miles or km
  inclinePct?: number;
  speed?: number;
  // Machine/Gym optional fields
  machineSetting?: string; // Seat height, cable pin position, sled notes
  rpe?: number; // Optional effort rating (1-10)
  note?: string; // e.g., "slow 3s lower", "mild elbow soreness"
  isWarmup?: boolean;
  completed: boolean;
  completedAt?: string;
}

export interface SessionExerciseBlock {
  id: string;
  exerciseId: string;
  swappedFromExerciseId?: string; // Tracks ad-hoc swaps (e.g., Floor Press -> Standing Squeeze Press)
  targetSets?: number;
  targetRepRange?: string;
  restSec: number;
  machineSettingNote?: string;
  order: number;
}

export interface WorkoutSession {
  id: string;
  dateISO: string; // YYYY-MM-DD
  title: string; // e.g., "Day A — Arms & Shoulders" or "Gym Session"
  presetId?: string;
  location: 'home' | 'gym';
  status: 'in_progress' | 'completed';
  blocks: SessionExerciseBlock[];
  sets: SetLog[];
  sessionNotes?: string;
  startedAt: string;
  completedAt?: string;
}

export type AppSettingKey =
  | 'defaultUnit'
  | 'restTimerSound'
  | 'restTimerVibration'
  | 'lastBackupAt'
  | 'seedVersion';

export interface AppSetting {
  key: AppSettingKey;
  value: string | boolean | number;
}

export interface AppSettingsSnapshot {
  defaultUnit: WeightUnit;
  restTimerSound: boolean;
  restTimerVibration: boolean;
  lastBackupAt?: string;
}

export type NavTab = 'today' | 'presets' | 'gear' | 'history' | 'settings';

export interface FullBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  exercises: Exercise[];
  presets: WorkoutPreset[];
  sessions: WorkoutSession[];
  settings: AppSetting[];
}
