import type {
  EquipmentCategory,
  Exercise,
  LoadTrackingMode,
  MuscleId,
  ResistanceMechanism,
} from '../../types/workout';

function makeFW(
  id: string,
  name: string,
  aliases: string[],
  category: EquipmentCategory,
  loadMode: LoadTrackingMode,
  primaryMuscles: MuscleId[],
  secondaryMuscles: MuscleId[],
  muscleGroups: string[],
  options: {
    baseLb?: number;
    restSec?: number;
    setupHint?: string;
    mechanic?: 'compound' | 'isolation';
    mechanism?: ResistanceMechanism;
    cues?: string[];
    equiv?: string[];
  } = {}
): Exercise {
  return {
    id,
    name,
    aliases,
    category,
    mechanism: options.mechanism ?? (category === 'bodyweight' ? 'bodyweight' : 'free_weight'),
    muscleGroups,
    primaryMuscles,
    secondaryMuscles,
    loadMode,
    defaultLoadMode: loadMode,
    mechanicType: options.mechanic ?? 'compound',
    defaultBaseWeightLb: options.baseLb,
    defaultRestSec: options.restSec ?? 90,
    warmupRestSec: 45,
    setupHint: options.setupHint,
    pinnedSetupNote: options.setupHint,
    equivalentExerciseIds: options.equiv,
    formCues: options.cues ?? [
      'Brace trunk before initiating the rep and keep joints stacked.',
      'Lower with control and pause briefly if desired at the stretched position.',
    ],
  };
}

export const BARBELL_FREE_WEIGHT_EXERCISES: Exercise[] = [
  // Preserving v1 Bench IDs
  makeFW('ex-flat-bench-press', 'Flat Bench Press', ['Bench Press', 'BB Bench', 'Flat Barbell Bench'], 'bench', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps', 'Front Delts'], { baseLb: 45, restSec: 120, setupHint: '45 lb Olympic bar; eyes under bar, feet planted, shoulder blades retracted', cues: ['Retract and depress shoulder blades into the bench pad.', 'Lower smoothly to mid-chest with elbows tucked roughly 45 degrees.', 'Drive feet into the floor and press back slightly toward the rack.'], equiv: ['ex-chest-press-pin', 'ex-iso-bench-press'] }),
  makeFW('ex-decline-bench-press', 'Decline Bench Press', ['Decline Bench', 'Decline BB Press'], 'bench', 'plates_plus_base', ['chest_lower'], ['triceps', 'front_delts'], ['Lower Chest', 'Triceps'], { baseLb: 45, restSec: 120, setupHint: '45 lb bar; lock shins under pads & record bench notch', cues: ['Keep shoulder blades pinned and wrists stacked directly over elbows.', 'Touch lower sternum under control, then press straight up.'] }),

  // Olympic & Power Barbell Lifts
  makeFW('ex-incline-bb-bench', 'Incline Barbell Bench Press', ['Incline Bench', 'Incline BB'], 'bench', 'plates_plus_base', ['chest_upper'], ['front_delts', 'triceps'], ['Upper Chest', 'Triceps'], { baseLb: 45, restSec: 120, setupHint: '30–45° bench angle; 45 lb bar' }),
  makeFW('ex-close-grip-bench', 'Close-Grip Barbell Bench Press', ['CGBP', 'Close Grip Bench'], 'bench', 'plates_plus_base', ['triceps', 'chest_mid'], ['front_delts'], ['Triceps', 'Chest'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-low-incline-pause-press', 'Low-Incline Pause Press', ['Pause Incline Bench'], 'bench', 'plates_plus_base', ['chest_upper', 'chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-high-bar-squat', 'Barbell High-Bar Back Squat', ['Back Squat', 'BB Squat', 'High Bar Squat'], 'barbell', 'plates_plus_base', ['quads', 'glute_max'], ['adductors', 'lower_back_erectors'], ['Quads', 'Glutes'], { baseLb: 45, restSec: 150, setupHint: '45 lb Men / 33 lb Women / 55 lb Squat Bar' }),
  makeFW('ex-bb-low-bar-squat', 'Barbell Low-Bar Back Squat', ['Low Bar Squat'], 'barbell', 'plates_plus_base', ['glute_max', 'quads'], ['lower_back_erectors', 'adductors'], ['Glutes', 'Quads'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-bb-front-squat', 'Barbell Front Squat', ['Front Squat'], 'barbell', 'plates_plus_base', ['quads'], ['glute_max', 'upper_traps', 'abs'], ['Quads', 'Core'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-bb-ohp', 'Standing Barbell Overhead Press', ['OHP', 'Military Press', 'Strict Press', 'BB OHP'], 'barbell', 'plates_plus_base', ['front_delts'], ['triceps', 'side_delts', 'abs'], ['Shoulders', 'Triceps'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-push-press', 'Barbell Push Press', ['Push Press'], 'barbell', 'plates_plus_base', ['front_delts', 'quads'], ['triceps', 'glute_max'], ['Shoulders', 'Full Body'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-thruster', 'Barbell Thruster', ['Thruster'], 'barbell', 'plates_plus_base', ['quads', 'front_delts'], ['glute_max', 'triceps'], ['Full Body'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-conventional-dl', 'Conventional Barbell Deadlift', ['Deadlift', 'BB DL', 'Conv DL'], 'barbell', 'plates_plus_base', ['glute_max', 'hamstrings', 'lower_back_erectors'], ['upper_traps', 'lats', 'brachialis_forearms'], ['Back', 'Glutes', 'Hamstrings'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-bb-sumo-dl', 'Sumo Barbell Deadlift', ['Sumo DL'], 'barbell', 'plates_plus_base', ['glute_max', 'adductors', 'quads'], ['hamstrings', 'lower_back_erectors'], ['Glutes', 'Quads'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-bb-rdl', 'Barbell Romanian Deadlift (RDL)', ['RDL', 'BB RDL', 'Romanian Deadlift'], 'barbell', 'plates_plus_base', ['hamstrings', 'glute_max'], ['lower_back_erectors', 'brachialis_forearms'], ['Hamstrings', 'Glutes'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-bstance-rdl', 'B-Stance Barbell RDL', ['Kickstand RDL'], 'barbell', 'plates_plus_base', ['hamstrings', 'glute_max'], ['lower_back_erectors'], ['Hamstrings', 'Glutes'], { baseLb: 45, restSec: 90 }),
  makeFW('ex-bb-rack-pull', 'Barbell Rack Pull', ['Rack Pull'], 'barbell', 'plates_plus_base', ['lower_back_erectors', 'upper_traps'], ['glute_max', 'brachialis_forearms'], ['Back', 'Traps'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-bent-row', 'Barbell Bent-Over Row', ['BB Row', 'Pendlay Row', 'Bent Row'], 'barbell', 'plates_plus_base', ['lats', 'mid_back_rhomboids'], ['rear_delts', 'lower_back_erectors'], ['Back', 'Lats'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-seal-row', 'Barbell Seal Row', ['Seal Row', 'Bench Row'], 'barbell', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back', 'Mid-Back'], { baseLb: 45, restSec: 90 }),
  makeFW('ex-bb-hip-thrust', 'Barbell Hip Thrust', ['BB Hip Thrust', 'Hip Thrust'], 'barbell', 'plates_plus_base', ['glute_max'], ['hamstrings', 'lower_back_erectors'], ['Glutes'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-bb-shrug', 'Barbell Shrug', ['BB Shrug'], 'barbell', 'plates_plus_base', ['upper_traps'], ['brachialis_forearms'], ['Traps'], { mechanic: 'isolation', baseLb: 45, restSec: 75 }),
  makeFW('ex-bb-curl', 'Standing Barbell Bicep Curl', ['BB Curl', 'Straight Bar Curl'], 'barbell', 'plates_plus_base', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', baseLb: 45, restSec: 75 }),
  makeFW('ex-bb-skullcrusher', 'Barbell Skullcrusher', ['Lying Triceps Ext'], 'barbell', 'plates_plus_base', ['triceps'], [], ['Triceps'], { mechanic: 'isolation', baseLb: 45, restSec: 75 }),

  // Olympic Weightlifting (missing from upstream wger)
  makeFW('ex-oly-power-snatch', 'Power Snatch', ['Snatch'], 'barbell', 'plates_plus_base', ['glute_max', 'quads', 'upper_traps'], ['front_delts', 'hamstrings'], ['Olympic', 'Full Body'], { baseLb: 45, restSec: 150, setupHint: '28mm needle-bearing bar (44 lb Men / 33 lb Women)' }),
  makeFW('ex-oly-squat-snatch', 'Squat Snatch', ['Full Snatch'], 'barbell', 'plates_plus_base', ['glute_max', 'quads', 'upper_traps'], ['front_delts', 'hamstrings'], ['Olympic', 'Full Body'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-oly-hang-snatch', 'Hang Snatch', ['Hang Power Snatch'], 'barbell', 'plates_plus_base', ['glute_max', 'upper_traps'], ['hamstrings', 'front_delts'], ['Olympic', 'Full Body'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-oly-clean-and-jerk', 'Clean & Jerk', ['C&J', 'Olympic Clean'], 'barbell', 'plates_plus_base', ['quads', 'glute_max', 'front_delts'], ['upper_traps', 'triceps'], ['Olympic', 'Full Body'], { baseLb: 45, restSec: 180 }),
  makeFW('ex-oly-power-clean', 'Power Clean', ['Clean'], 'barbell', 'plates_plus_base', ['glute_max', 'quads', 'upper_traps'], ['hamstrings', 'brachialis_forearms'], ['Olympic', 'Full Body'], { baseLb: 45, restSec: 150 }),
  makeFW('ex-oly-clean-pull', 'Clean Pull', ['High Pull'], 'barbell', 'plates_plus_base', ['glute_max', 'upper_traps', 'hamstrings'], ['lower_back_erectors'], ['Olympic', 'Back'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-oly-push-jerk', 'Push Jerk', ['Power Jerk'], 'barbell', 'plates_plus_base', ['front_delts', 'quads'], ['triceps', 'glute_max'], ['Olympic', 'Shoulders'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-oly-split-jerk', 'Split Jerk', ['Jerk'], 'barbell', 'plates_plus_base', ['front_delts', 'quads'], ['triceps', 'glute_max'], ['Olympic', 'Shoulders'], { baseLb: 45, restSec: 150 }),

  // Specialty Bars (with accurate tare weights!)
  makeFW('ex-ez-bar-curl', 'EZ-Bar Standing Curl', ['EZ Curl', 'EZ Bar Bicep'], 'barbell', 'plates_plus_base', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', baseLb: 20, restSec: 75, setupHint: 'EZ bar tare 11–28.7 lb (check rack)' }),
  makeFW('ex-ez-bar-preacher', 'EZ-Bar Preacher Curl', ['Preacher EZ'], 'barbell', 'plates_plus_base', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', baseLb: 20, restSec: 75 }),
  makeFW('ex-ez-bar-skullcrusher', 'EZ-Bar Skullcrusher / Lying Triceps Ext', ['EZ Skullcrusher'], 'barbell', 'plates_plus_base', ['triceps'], [], ['Triceps'], { mechanic: 'isolation', baseLb: 20, restSec: 75 }),
  makeFW('ex-trap-bar-dl', 'Trap / Hex Bar Deadlift', ['Trap Bar DL', 'Hex Bar Deadlift'], 'barbell', 'plates_plus_base', ['quads', 'glute_max'], ['hamstrings', 'upper_traps', 'lower_back_erectors'], ['Legs', 'Back'], { baseLb: 45, restSec: 150, setupHint: 'Closed 45–60 lb / Open 40 lb / Heavy 88 lb' }),
  makeFW('ex-trap-bar-shrug', 'Trap Bar Shrug', ['Hex Shrug'], 'barbell', 'plates_plus_base', ['upper_traps'], ['brachialis_forearms'], ['Traps'], { mechanic: 'isolation', baseLb: 45, restSec: 75 }),
  makeFW('ex-trap-bar-split-squat', 'Open Trap Bar Split Squat', ['Trap Bar Lunge'], 'barbell', 'plates_plus_base', ['glute_max', 'quads'], ['adductors'], ['Glutes', 'Quads'], { baseLb: 40, restSec: 90 }),
  makeFW('ex-ssb-squat', 'Safety Squat Bar (SSB) Squat', ['SSB', 'SSB Squat'], 'barbell', 'plates_plus_base', ['quads', 'glute_max'], ['mid_back_rhomboids', 'abs'], ['Quads', 'Glutes'], { baseLb: 55, restSec: 150, setupHint: '44–55 lb tare typical; spares shoulder external rotation' }),
  makeFW('ex-ssb-good-morning', 'SSB Good Morning', ['Safety Bar GM'], 'barbell', 'plates_plus_base', ['hamstrings', 'glute_max'], ['lower_back_erectors'], ['Hamstrings', 'Lower Back'], { baseLb: 55, restSec: 120 }),
  makeFW('ex-spider-bar-squat', 'Spider / Marrs Bar Paused Squat', ['Spider Bar', 'Marrs Bar'], 'barbell', 'plates_plus_base', ['quads', 'glute_max'], ['lower_back_erectors'], ['Quads', 'Glutes'], { baseLb: 55, restSec: 150 }),
  makeFW('ex-buffalo-bar-bench', 'Bow / Buffalo Bar Bench Press', ['Buffalo Bar', 'Bow Bar'], 'bench', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest'], { baseLb: 52, restSec: 120, setupHint: '52 lb bow bar tare; deeper stretch, shoulder-friendly' }),
  makeFW('ex-swiss-neutral-bench', 'Swiss / Multi-Grip Bar Neutral Bench', ['Swiss Bar', 'Football Bar'], 'bench', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { baseLb: 45, restSec: 120, setupHint: '35–60 lb specialty bar tare; neutral grip spares shoulders' }),
  makeFW('ex-swiss-ohp', 'Swiss Bar Neutral Overhead Press', ['Swiss OHP'], 'barbell', 'plates_plus_base', ['front_delts'], ['triceps'], ['Shoulders'], { baseLb: 45, restSec: 120 }),
  makeFW('ex-swiss-hammer-curl', 'Swiss Bar Hammer Curl', ['Multi-Grip Curl'], 'barbell', 'plates_plus_base', ['biceps', 'brachialis_forearms'], [], ['Biceps', 'Forearms'], { mechanic: 'isolation', baseLb: 45, restSec: 75 }),
  makeFW('ex-axle-deadlift', 'Axle (Fat Bar) Deadlift', ['Axle DL', 'Thick Bar DL'], 'barbell', 'plates_plus_base', ['glute_max', 'hamstrings', 'brachialis_forearms'], ['lower_back_erectors'], ['Back', 'Grip'], { baseLb: 44, restSec: 150, setupHint: '50mm non-rotating shaft; 44–79 lb tare' }),

  // Dumbbells (additional commercial & home)
  makeFW('ex-db-incline-press', 'Incline Dumbbell Press', ['Incline DB', 'DB Incline'], 'dumbbell', 'bilateral_pair', ['chest_upper'], ['front_delts', 'triceps'], ['Upper Chest', 'Triceps'], { restSec: 90 }),
  makeFW('ex-db-flat-press', 'Flat Dumbbell Bench Press', ['DB Bench', 'Flat DB Press'], 'dumbbell', 'bilateral_pair', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { restSec: 90 }),
  makeFW('ex-db-flat-fly', 'Dumbbell Chest Fly', ['DB Fly'], 'dumbbell', 'bilateral_pair', ['chest_mid'], ['front_delts'], ['Chest'], { mechanic: 'isolation', restSec: 75 }),
  makeFW('ex-db-incline-fly', 'Incline Dumbbell Fly', ['Incline Fly'], 'dumbbell', 'bilateral_pair', ['chest_upper'], ['front_delts'], ['Upper Chest'], { mechanic: 'isolation', restSec: 75 }),
  makeFW('ex-db-incline-curl', 'Incline Dumbbell Bicep Curl', ['Incline Curl'], 'dumbbell', 'bilateral_pair', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', restSec: 75 }),
  makeFW('ex-db-arnold-press', 'Arnold Dumbbell Press', ['Arnold Press'], 'dumbbell', 'bilateral_pair', ['front_delts', 'side_delts'], ['triceps'], ['Shoulders'], { restSec: 75 }),
  makeFW('ex-db-around-the-worlds', 'Dumbbell Around-the-Worlds', ['Around the Worlds'], 'dumbbell', 'bilateral_pair', ['chest_mid', 'front_delts'], ['side_delts'], ['Chest', 'Shoulders'], { mechanic: 'isolation', restSec: 60 }),
  makeFW('ex-db-chest-supported-row', 'Chest-Supported Incline DB Row', ['Incline DB Row'], 'dumbbell', 'bilateral_pair', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back'], { restSec: 90 }),
  makeFW('ex-db-goblet-squat', 'Dumbbell Goblet Squat', ['Goblet Squat'], 'dumbbell', 'bilateral_single', ['quads', 'glute_max'], ['abs'], ['Quads', 'Glutes'], { restSec: 90 }),
  makeFW('ex-db-bulgarian-split-squat', 'Dumbbell Bulgarian Split Squat', ['BSS', 'Split Squat DB'], 'dumbbell', 'unilateral', ['glute_max', 'quads'], ['adductors'], ['Glutes', 'Quads'], { restSec: 90 }),
  makeFW('ex-db-rdl', 'Dumbbell Romanian Deadlift (RDL)', ['DB RDL'], 'dumbbell', 'bilateral_pair', ['hamstrings', 'glute_max'], ['lower_back_erectors'], ['Hamstrings', 'Glutes'], { restSec: 90 }),
  makeFW('ex-db-walking-lunge', 'Dumbbell Walking Lunges', ['Walking Lunge'], 'dumbbell', 'unilateral', ['glute_max', 'quads'], ['hamstrings'], ['Glutes', 'Quads'], { restSec: 90 }),
  makeFW('ex-db-calf-raise', 'Single-Leg Dumbbell Calf Raise', ['DB Calf Raise'], 'dumbbell', 'unilateral', ['calves_gastroc'], ['calves_soleus'], ['Calves'], { mechanic: 'isolation', restSec: 60 }),

  // Kettlebells & Landmine
  makeFW('ex-kb-swing', 'Kettlebell Swing', ['KB Swing'], 'dumbbell', 'bilateral_single', ['glute_max', 'hamstrings'], ['lower_back_erectors'], ['Glutes', 'Conditioning'], { restSec: 75 }),
  makeFW('ex-kb-goblet-squat', 'Kettlebell Goblet Squat', ['KB Goblet'], 'dumbbell', 'bilateral_single', ['quads', 'glute_max'], ['abs'], ['Quads', 'Glutes'], { restSec: 90 }),
  makeFW('ex-kb-hang-clean-press', 'Alternating KB Hang Clean & Press', ['KB Clean Press'], 'dumbbell', 'unilateral', ['front_delts', 'glute_max'], ['triceps', 'upper_traps'], ['Full Body'], { restSec: 90 }),
  makeFW('ex-kb-renegade-row', 'Kettlebell Renegade Row', ['Renegade Row'], 'dumbbell', 'unilateral', ['lats', 'abs'], ['mid_back_rhomboids', 'chest_mid'], ['Back', 'Core'], { restSec: 75 }),
  makeFW('ex-landmine-rdl', 'Landmine RDL', ['LM RDL'], 'barbell', 'plates_plus_base', ['hamstrings', 'glute_max'], ['lower_back_erectors'], ['Hamstrings', 'Glutes'], { baseLb: 45, restSec: 90 }),
  makeFW('ex-landmine-single-leg-rdl', 'Single-Leg Landmine RDL', ['SL Landmine RDL'], 'barbell', 'plates_plus_base', ['hamstrings', 'glute_max'], ['glute_med_abductors'], ['Glutes', 'Hamstrings'], { baseLb: 45, restSec: 75 }),
  makeFW('ex-landmine-viking-press', 'Landmine Viking Press', ['LM Press'], 'barbell', 'plates_plus_base', ['front_delts', 'chest_upper'], ['triceps'], ['Shoulders'], { baseLb: 45, restSec: 90 }),
  makeFW('ex-landmine-meadows-row', 'Landmine Meadows Row', ['Meadows Row'], 'barbell', 'plates_plus_base', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Back', 'Lats'], { baseLb: 45, restSec: 75 }),

  // Bodyweight, Rings & Calisthenics
  makeFW('ex-bw-pull-up', 'Pull-Up (Overhand)', ['Pullup', 'Strict Pull-Up'], 'bodyweight', 'weighted_bw', ['lats'], ['upper_traps', 'mid_back_rhomboids'], ['Back', 'Lats'], { restSec: 120, setupHint: '0 = bodyweight only; add dip belt/vest weight if weighted' }),
  makeFW('ex-bw-chin-up', 'Chin-Up (Underhand)', ['Chinup'], 'bodyweight', 'weighted_bw', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Biceps'], { restSec: 120 }),
  makeFW('ex-bw-negative-chin', 'Negative Chin-Up (Slow Eccentric)', ['Eccentric Chin'], 'bodyweight', 'weighted_bw', ['lats'], ['biceps'], ['Back', 'Biceps'], { restSec: 90 }),
  makeFW('ex-bw-dip', 'Parallel Bar Dip', ['Dip', 'Triceps Dip'], 'bodyweight', 'weighted_bw', ['triceps', 'chest_lower'], ['front_delts'], ['Chest', 'Triceps'], { restSec: 120 }),
  makeFW('ex-ring-dip', 'Pause Ring Dip', ['Ring Dip'], 'bodyweight', 'weighted_bw', ['chest_lower', 'triceps'], ['front_delts'], ['Chest', 'Triceps'], { restSec: 120 }),
  makeFW('ex-ring-row', 'Inverted Ring Row', ['TRX Row', 'Ring Row'], 'bodyweight', 'weighted_bw', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back'], { restSec: 75 }),
  makeFW('ex-bw-push-up', 'Push-Up (Flat / Decline / Diamond)', ['Pushup'], 'bodyweight', 'weighted_bw', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { restSec: 60 }),
  makeFW('ex-bw-glute-bridge', 'Bodyweight / Weighted Glute Bridge', ['Glute Bridge'], 'bodyweight', 'weighted_bw', ['glute_max'], ['hamstrings'], ['Glutes'], { restSec: 60 }),
  makeFW('ex-bw-dragon-flag', 'Dragon Flag (Full / Bent-Knee)', ['Dragon Flag'], 'bodyweight', 'weighted_bw', ['abs'], ['obliques_hip_flexors'], ['Core'], { mechanic: 'isolation', restSec: 90 }),
  makeFW('ex-bw-decline-crunch', 'Decline Sit-Up / Weighted Crunch', ['Decline Crunch'], 'bodyweight', 'weighted_bw', ['abs'], ['obliques_hip_flexors'], ['Abs'], { mechanic: 'isolation', restSec: 60 }),
  makeFW('ex-bw-plank', 'Weighted Forearm Plank', ['Plank', 'Reverse Plank'], 'bodyweight', 'weighted_bw', ['abs'], ['obliques_hip_flexors'], ['Core'], { mechanic: 'isolation', restSec: 60 }),
];
