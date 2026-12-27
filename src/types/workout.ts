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

export type ResistanceMechanism =
  | 'free_weight'          // Dumbbells, Kettlebells, Barbells, Specialty Bars
  | 'cable_stack'          // Functional trainers, DAPs, Lat/Row towers (supports pulleyRatio & attachment)
  | 'pin_selectorized'     // Single weight-stack gym machines (+ micro drop-down adders)
  | 'mts_dual_stack'       // Dual independent weight stacks (per-limb selectorized)
  | 'plate_iso_lateral'    // Independent converging/diverging plate arms (Hammer Strength, Leverage, Prime)
  | 'plate_loaded_sled'    // Linear/angled sleds, Hack/Pendulum/Belt squats, Hip Thrusters, Smith bars
  | 'assisted_bodyweight'  // Counterweighted Chin/Dip/Nordic (Effective Load = BW - pin; lower pin = PR)
  | 'bodyweight'           // Unassisted calisthenics (100% BW +/- vest/belt, partial BW, or timed holds)
  | 'cardio_console'       // Polymorphic cardio stations
  | 'loaded_conditioning'; // Sled push/pull, Farmer's carry, Yoke walk (Weight + Distance + Duration)

/**
 * Defines how weight and sides are tracked and calculated for volume:
 * - 'bilateral_single': One shared implement -> Effective = weight + microAddOn
 * - 'bilateral_pair': Pair of implements moved together -> Effective = (weight + microAddOn) * 2
 * - 'unilateral': Logged separately per Left and Right side -> Effective = weight + microAddOn; L+R = 1 muscle set
 * - 'plates_plus_base': Sled/Lever/Bar -> Effective = baseWeightSnapshot + loadedPlates + microAddOn
 * - 'assisted_bw': Effective = Math.max(0, userBodyweight - assistWeight); lower pin = PR
 * - 'weighted_bw': Effective = userBodyweight + addedWeight
 */
export type LoadTrackingMode =
  | 'bilateral_single'
  | 'bilateral_pair'
  | 'unilateral'
  | 'plates_plus_base'
  | 'assisted_bw'
  | 'weighted_bw';

export type PulleyRatio = '1:1' | '2:1' | '4:1';

export type CableAttachment =
  | 'none'
  | 'd_handle_single'
  | 'd_handle_pair'
  | 'tricep_rope_27'
  | 'tricep_rope_36'
  | 'lat_bar_wide'
  | 'straight_bar_short'
  | 'ez_curl_bar'
  | 'v_bar_fixed'
  | 'v_bar_rotating_triangle'
  | 'mag_close_supinate'
  | 'mag_close_neutral'
  | 'mag_close_pronate'
  | 'mag_medium_supinate'
  | 'mag_medium_neutral'
  | 'mag_medium_pronate'
  | 'mag_three_quarter'
  | 'mag_wide'
  | 'prime_rot8'
  | 'ankle_cuff'
  | 'wrist_cuff'
  | 'dual_cable_bar';

export type CardioProfile =
  | 'treadmill'
  | 'stepmill'
  | 'erg_row_ski'
  | 'erg_bike'
  | 'air_bike'
  | 'stationary_cycle'
  | 'elliptical_arc'
  | 'vertical_climber'
  | 'loaded_conditioning';

export type MuscleId =
  | 'chest_mid'
  | 'chest_upper'
  | 'chest_lower'
  | 'lats'
  | 'mid_back_rhomboids'
  | 'upper_traps'
  | 'lower_back_erectors'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'rotator_cuff'
  | 'biceps'
  | 'brachialis_forearms'
  | 'triceps'
  | 'neck'
  | 'quads'
  | 'hamstrings'
  | 'glute_max'
  | 'glute_med_abductors'
  | 'adductors'
  | 'calves_gastroc'
  | 'calves_soleus'
  | 'tibialis'
  | 'abs'
  | 'obliques_hip_flexors';

export type SetTypeTag =
  | 'warmup'    // 'W' - Excluded from working volume & 1RM; uses warmupRestSec
  | 'working'   // Standard numbered working set
  | 'drop'      // 'D' - Indented under parentSetId; suppresses prior rest timer; +0 muscle sets
  | 'myo_mini'  // 'M' - Indented rest-pause / myo-rep mini-set under activation set
  | 'failure'   // 'F' - Reached 0 RIR concentric failure
  | 'partial'   // 'P' - Lengthened partials
  | 'test';     // 'T' - Exploratory weight/form check; excluded from next-session default prefill

export type JointLocation =
  | 'elbow'
  | 'wrist'
  | 'shoulder'
  | 'neck'
  | 'lower_back'
  | 'knee'
  | 'hip';

export type JointFlagLevel = 'none' | 'mild_awareness' | 'adjusted_load_or_rom';

export interface JointFlag {
  joint: JointLocation;
  level: JointFlagLevel;
}

export interface EquipmentProfile {
  id: string;                            // e.g., 'profile-home', 'profile-gym'
  name: string;
  location: 'home' | 'gym';
  availableMechanisms: ResistanceMechanism[];
  discreteDumbbellWeightsLb?: number[];  // Home: [2, 3, 5, 8, 10, 20, 30] + auto-learns new entries
  availableBarTareWeightsLb?: number[];  // Gym: [11, 22, 25, 33, 44, 45, 52, 55]
  availablePlatesLb?: number[];          // Gym: [2.5, 5, 10, 25, 35, 45]
}

export interface Exercise {
  id: string;
  name: string;
  // v1 fields retained for full backward compatibility
  category: EquipmentCategory;
  muscleGroups: string[];
  loadMode: LoadTrackingMode;
  defaultRestSec: number;
  formCues: string[];
  setupHint?: string;
  isCardio?: boolean;
  isArchived?: boolean;
  // v2 fields
  aliases?: string[];
  mechanism?: ResistanceMechanism;
  defaultLoadMode?: LoadTrackingMode;
  mechanicType?: 'compound' | 'isolation' | 'conditioning';
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
  defaultBaseWeightLb?: number;
  defaultPulleyRatio?: PulleyRatio;
  defaultAttachment?: CableAttachment;
  cardioProfile?: CardioProfile;
  equivalentExerciseIds?: string[];
  warmupRestSec?: number;
  pinnedSetupNote?: string;
}

export interface PresetExerciseItem {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetRepRange: string;
  defaultWeight?: number;
  unit: WeightUnit;
  restSec: number;
  notes?: string;
}

export interface WorkoutPreset {
  id: string;
  code: string;
  name: string;
  subtitle?: string;
  location: 'home' | 'gym' | 'any';
  items: PresetExerciseItem[];
  updatedAt: string;
}

export interface SetLog {
  id: string;
  sessionExerciseId: string;
  exerciseId: string;
  setNumber: number;
  side: 'both' | 'L' | 'R';
  weight?: number;
  unit: WeightUnit;
  reps?: number;
  // v2 set classification & load physics
  parentSetId?: string;
  setTag?: SetTypeTag;
  loadModeOverride?: LoadTrackingMode;
  baseWeightSnapshot?: number;
  microAddOnWeight?: number;
  rir?: number;                          // Reps in Reserve (0 to 5+)
  tempo?: string;                        // e.g., '3-1-1-0'
  // Cardio-specific fields (v1 + v2 polymorphic)
  durationSec?: number;
  distance?: number;                     // miles or km
  distanceMeters?: number;               // ergometers / sled carries
  splitSec?: number;                     // /500m (Row/Ski) or /1000m (BikeErg)
  wattsAvg?: number;
  calories?: number;
  floors?: number;
  cadenceOrSpm?: number;                 // RPM or SPM
  levelOrDamper?: number;                // Machine level (1-32) or damper (1-10)
  inclinePct?: number;
  speed?: number;
  speedMphOrKph?: number;
  // Machine/Gym & Telemetry fields
  machineSetting?: string;
  rpe?: number;
  isFilmed?: boolean;
  jointFlag?: JointFlag;
  note?: string;
  isWarmup?: boolean;
  completed: boolean;
  completedAt?: string;
}

export interface SessionExerciseBlock {
  id: string;
  exerciseId: string;
  swappedFromExerciseId?: string;
  targetSets?: number;
  targetRepRange?: string;
  restSec: number;
  machineSettingNote?: string;
  order: number;
  // v2 block controls
  supersetGroupId?: string;
  pulleyRatio?: PulleyRatio;
  attachment?: CableAttachment;
  baseWeightLb?: number;
  // v2.1 machine profile link
  machineProfileId?: string;
}

export interface MachineAdjustment {
  label: string;           // e.g., "Seat Height", "Hip Pad", "Ankle Lock"
  guidance: string;        // AI or user explanation of what it controls
  mySetting?: string;      // User's personal saved value, e.g., "4" or "Hole 3"
}

export interface ScannedMachineProfile {
  id: string;
  exerciseId: string;      // Links to Exercise.id
  nickname?: string;       // e.g., "Hip Thrust near turf"
  detectedName: string;    // e.g., "Plate-Loaded Hip Thrust Machine"
  confidence: 'high' | 'medium' | 'low';
  adjustments: MachineAdjustment[];
  formCues: string[];      // Max 3 concise cues
  commonMistakes: string[];
  thumbnailDataUrl?: string; // Small compressed local preview (optional)
  createdAt: string;
  updatedAt: string;
}

export interface PendingMachineScan {
  id: string;
  imageDataUrl: string;    // Compressed JPEG data URL stored offline
  userNote?: string;
  linkedExerciseId?: string;
  createdAt: string;
  status: 'queued' | 'analyzing' | 'failed';
  errorMessage?: string;
}

export interface WorkoutSession {
  id: string;
  dateISO: string;
  title: string;
  presetId?: string;
  location: 'home' | 'gym';
  status: 'in_progress' | 'completed';
  blocks: SessionExerciseBlock[];
  sets: SetLog[];
  sessionNotes?: string;
  startedAt: string;
  completedAt?: string;
  // v2 session context
  equipmentProfileId?: string;
  mode?: 'live' | 'quick_log';
  userBodyweightSnapshotLb?: number;
}

export type AppSettingKey =
  | 'defaultUnit'
  | 'restTimerSound'
  | 'restTimerVibration'
  | 'lastBackupAt'
  | 'seedVersion'
  | 'userBodyweightLb'
  | 'activeProfileId'
  | 'workoutsSinceBackup'
  | 'keepScreenAwake'
  | 'dismissedInstallBanner'
  | 'geminiApiKey'
  | 'geminiModel';

export interface AppSetting {
  key: AppSettingKey;
  value: string | boolean | number;
}

export interface AppSettingsSnapshot {
  defaultUnit: WeightUnit;
  restTimerSound: boolean;
  restTimerVibration: boolean;
  lastBackupAt?: string;
  userBodyweightLb: number;
  activeProfileId: string;
  workoutsSinceBackup: number;
  keepScreenAwake: boolean;
  dismissedInstallBanner: boolean;
  geminiApiKey?: string;
  geminiModel: string;
}

export type NavTab = 'today' | 'presets' | 'gear' | 'history' | 'settings';

export interface FullBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  exercises: Exercise[];
  presets: WorkoutPreset[];
  sessions: WorkoutSession[];
  settings: AppSetting[];
  equipmentProfiles?: EquipmentProfile[];
  machineProfiles?: ScannedMachineProfile[];
}

export const CABLE_ATTACHMENT_LABELS: Record<CableAttachment, string> = {
  none: 'None / Bare Strap',
  d_handle_single: 'D-Handle (Single)',
  d_handle_pair: 'D-Handle (Pair)',
  tricep_rope_27: 'Tricep Rope (27")',
  tricep_rope_36: 'Tricep Rope (36" Long)',
  lat_bar_wide: 'Wide Lat Pulldown Bar',
  straight_bar_short: 'Short Straight Bar',
  ez_curl_bar: 'EZ-Curl Attachment',
  v_bar_fixed: 'Fixed V-Bar',
  v_bar_rotating_triangle: 'Rotating V-Bar / Triangle',
  mag_close_supinate: 'MAG Close Supinate',
  mag_close_neutral: 'MAG Close Neutral',
  mag_close_pronate: 'MAG Close Pronate',
  mag_medium_supinate: 'MAG Medium Supinate',
  mag_medium_neutral: 'MAG Medium Neutral',
  mag_medium_pronate: 'MAG Medium Pronate',
  mag_three_quarter: 'MAG 3/4 Grip',
  mag_wide: 'MAG Wide Grip',
  prime_rot8: 'Prime RO-T8 Handle',
  ankle_cuff: 'Ankle Cuff',
  wrist_cuff: 'Wrist Cuff',
  dual_cable_bar: 'Dual-Cable Bar',
};

export const MUSCLE_LABELS: Record<MuscleId, string> = {
  chest_mid: 'Mid Chest',
  chest_upper: 'Upper Chest',
  chest_lower: 'Lower Chest',
  lats: 'Lats',
  mid_back_rhomboids: 'Mid-Back / Rhomboids',
  upper_traps: 'Upper Traps',
  lower_back_erectors: 'Lower Back',
  front_delts: 'Front Delts',
  side_delts: 'Side Delts',
  rear_delts: 'Rear Delts',
  rotator_cuff: 'Rotator Cuff',
  biceps: 'Biceps',
  brachialis_forearms: 'Forearms / Brachialis',
  triceps: 'Triceps',
  neck: 'Neck',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glute_max: 'Glutes (Max)',
  glute_med_abductors: 'Glute Med / Abductors',
  adductors: 'Adductors',
  calves_gastroc: 'Calves (Standing)',
  calves_soleus: 'Calves (Seated)',
  tibialis: 'Tibialis',
  abs: 'Abs',
  obliques_hip_flexors: 'Obliques / Hip Flexors',
};

export const SET_TAG_META: Record<
  SetTypeTag,
  { short: string; label: string; description: string }
> = {
  working: { short: '', label: 'Working', description: 'Standard working set' },
  warmup: { short: 'W', label: 'Warm-up', description: 'Excluded from volume & PRs' },
  drop: { short: 'D', label: 'Drop Set', description: 'Indented; suppresses prior rest timer' },
  myo_mini: { short: 'M', label: 'Myo Mini', description: 'Rest-pause mini-set under activation' },
  failure: { short: 'F', label: 'Failure', description: '0 RIR concentric failure' },
  partial: { short: 'P', label: 'Partials', description: 'Lengthened partial reps' },
  test: { short: 'T', label: 'Test', description: 'Excluded from next-session prefill' },
};

export const JOINT_LABELS: Record<JointLocation, string> = {
  elbow: 'Elbow',
  wrist: 'Wrist',
  shoulder: 'Shoulder',
  neck: 'Neck',
  lower_back: 'Lower Back',
  knee: 'Knee',
  hip: 'Hip',
};
