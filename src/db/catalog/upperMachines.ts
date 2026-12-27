import type { Exercise, LoadTrackingMode, MuscleId, ResistanceMechanism } from '../../types/workout';

function makeUpper(
  id: string,
  name: string,
  aliases: string[],
  mechanism: ResistanceMechanism,
  loadMode: LoadTrackingMode,
  primaryMuscles: MuscleId[],
  secondaryMuscles: MuscleId[],
  muscleGroups: string[],
  options: {
    baseLb?: number;
    restSec?: number;
    setupHint?: string;
    mechanic?: 'compound' | 'isolation';
    cues?: string[];
    equiv?: string[];
  } = {}
): Exercise {
  return {
    id,
    name,
    aliases,
    category: 'machine',
    mechanism,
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
      'Adjust seat and pads so joint axes align cleanly with machine pivot.',
      'Control the full eccentric for 2–3 seconds before pressing or pulling.',
    ],
  };
}

export const UPPER_MACHINE_EXERCISES: Exercise[] = [
  // Chest Machines
  makeUpper('ex-chest-press-pin', 'Seated Chest Press Machine (Pin)', ['Pin Chest Press', 'HS-CP', 'Vertical Chest Press'], 'pin_selectorized', 'bilateral_single', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { setupHint: 'Record seat height & start-ROM pin', equiv: ['ex-iso-bench-press', 'ex-flat-bench-press'] }),
  makeUpper('ex-chest-press-mts', 'MTS Dual-Stack Chest Press', ['MTSCP', 'Dual Stack Chest Press'], 'mts_dual_stack', 'bilateral_pair', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { setupHint: 'Weight per stack; track left/right feel', equiv: ['ex-chest-press-pin'] }),
  makeUpper('ex-chest-press-leverage', 'Seated Leverage Chest Press', ['Plate Leverage Chest', 'Nautilus Leverage Chest'], 'plate_loaded_sled', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { baseLb: 15, setupHint: 'Seat height, horizontal vs. neutral handle' }),
  makeUpper('ex-iso-bench-press', 'Iso-Lateral Bench Press (HS IL-BP)', ['IL-BP', 'Magnum MG-PL12', 'Vertical Plate Chest Press'], 'plate_iso_lateral', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { baseLb: 10, setupHint: '7–12 lb/arm base; record plates loaded + handle grip', equiv: ['ex-chest-press-pin', 'ex-flat-bench-press'] }),
  makeUpper('ex-iso-supine-press', 'Iso-Lateral Supine Bench Press (HS IL-HBP)', ['IL-HBP', 'Horizontal Plate Press', 'MG-PL13'], 'plate_iso_lateral', 'plates_plus_base', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], { baseLb: 14, setupHint: '10–18 lb/arm base; bench alignment' }),
  makeUpper('ex-incline-chest-press-pin', 'Incline Chest Press Machine (Pin)', ['Pin Incline Press', 'Incline Machine Press'], 'pin_selectorized', 'bilateral_single', ['chest_upper'], ['front_delts', 'triceps'], ['Upper Chest', 'Triceps'], { setupHint: 'Seat height, back-pad angle', equiv: ['ex-iso-incline-press'] }),
  makeUpper('ex-iso-incline-press', 'Iso-Lateral Incline Chest Press (HS IL-IP)', ['IL-IP', 'Incline Plate Press'], 'plate_iso_lateral', 'plates_plus_base', ['chest_upper'], ['front_delts', 'triceps'], ['Upper Chest', 'Triceps'], { baseLb: 10, setupHint: '8–12 lb/arm base; seat notch', equiv: ['ex-incline-chest-press-pin', 'ex-incline-bb-bench'] }),
  makeUpper('ex-incline-press-mts', 'MTS Incline Chest Press (MTSIP)', ['MTSIP', 'Dual Stack Incline'], 'mts_dual_stack', 'bilateral_pair', ['chest_upper'], ['front_delts', 'triceps'], ['Upper Chest', 'Triceps'], { setupHint: 'Weight per stack; seat notch' }),
  makeUpper('ex-super-incline-press', 'Super Incline Press Machine (HS IL-FMP)', ['IL-FMP', 'High Incline Chest Press'], 'plate_iso_lateral', 'plates_plus_base', ['chest_upper', 'front_delts'], ['triceps'], ['Upper Chest', 'Shoulders'], { baseLb: 11, setupHint: '11 lb/arm base; seat height' }),
  makeUpper('ex-decline-chest-press-pin', 'Decline Chest Press Machine (Pin)', ['Pin Decline Press'], 'pin_selectorized', 'bilateral_single', ['chest_lower'], ['triceps', 'front_delts'], ['Lower Chest', 'Triceps'], { setupHint: 'Seat height, start pin', equiv: ['ex-iso-decline-press', 'ex-decline-bench-press'] }),
  makeUpper('ex-iso-decline-press', 'Iso-Lateral Decline Chest Press (HS IL-DCP)', ['IL-DCP', 'Decline Plate Press'], 'plate_iso_lateral', 'plates_plus_base', ['chest_lower'], ['triceps', 'front_delts'], ['Lower Chest', 'Triceps'], { baseLb: 6, setupHint: '6 lb/arm base; seat notch' }),
  makeUpper('ex-decline-press-mts', 'MTS Decline Chest Press (MTSDP)', ['MTSDP', 'Dual Stack Decline'], 'mts_dual_stack', 'bilateral_pair', ['chest_lower'], ['triceps', 'front_delts'], ['Lower Chest', 'Triceps']),
  makeUpper('ex-iso-wide-chest-press', 'Iso-Lateral Wide Chest Press (HS IL-WC)', ['IL-WC', 'Converging Wide Chest'], 'plate_iso_lateral', 'plates_plus_base', ['chest_mid'], ['front_delts', 'triceps'], ['Chest', 'Shoulders'], { baseLb: 2, setupHint: '2 lb whole-machine base; seat height' }),
  makeUpper('ex-standing-converging-chest', 'Standing Converging Chest Press', ['Standing Plate Chest Press'], 'plate_iso_lateral', 'plates_plus_base', ['chest_mid'], ['front_delts', 'triceps'], ['Chest']),
  makeUpper('ex-pec-deck-machine', 'Pec Deck / Seated Chest Fly', ['Pec Deck', 'HS-FLY', 'Chest Fly Machine', 'Butterfly'], 'pin_selectorized', 'bilateral_single', ['chest_mid'], ['front_delts'], ['Chest'], { mechanic: 'isolation', restSec: 75, setupHint: 'Seat height, start-stretch pin, handle vs. pad', equiv: ['ex-cable-chest-fly-mid', 'ex-standing-squeeze-press'] }),
  makeUpper('ex-plate-super-fly', 'Plate-Loaded Super Fly / Incline Fly', ['Super Fly', 'Plate Chest Fly'], 'plate_iso_lateral', 'plates_plus_base', ['chest_mid', 'chest_upper'], ['front_delts'], ['Chest'], { mechanic: 'isolation', baseLb: 14, restSec: 75, setupHint: '14 lb/arm base' }),
  makeUpper('ex-standing-pec-fly', 'Standing Machine Pec Fly / Multi-Flight', ['Multi-Flight', 'Standing Chest Fly Machine'], 'pin_selectorized', 'bilateral_single', ['chest_mid'], ['front_delts'], ['Chest'], { mechanic: 'isolation', restSec: 75, setupHint: 'Pivot height & arm angle pin' }),
  makeUpper('ex-seated-dip-machine', 'Seated Dip / Triceps Press Machine (Pin)', ['Pin Seated Dip', 'Triceps Press Machine'], 'pin_selectorized', 'bilateral_single', ['triceps', 'chest_lower'], ['front_delts'], ['Triceps', 'Chest'], { setupHint: 'Seat height, seatbelt, handle width' }),
  makeUpper('ex-plate-seated-dip', 'Plate-Loaded Seated Dip (PL-DIP)', ['PL-DIP', 'Black Iron Dip'], 'plate_loaded_sled', 'plates_plus_base', ['triceps', 'chest_lower'], ['front_delts'], ['Triceps', 'Chest'], { baseLb: 20, setupHint: 'Narrow vs. wide rotating handles' }),
  // Assisted Bodyweight Stations (inverted PRs!)
  makeUpper('ex-assisted-dip-machine', 'Assisted Dip Machine (Counterweighted)', ['Gravitron Dip', 'HS-ADC Dip', 'Assisted Triceps Dip'], 'assisted_bodyweight', 'assisted_bw', ['chest_lower', 'triceps'], ['front_delts'], ['Chest', 'Triceps'], { setupHint: 'Lower assistance pin = stronger! Record knee pad position', cues: ['Lean slightly forward for chest or stay upright for triceps.', 'Remember: lowering the assistance pin weight increases effective load and triggers PRs.'] }),
  makeUpper('ex-assisted-pullup-machine', 'Assisted Pull-Up Machine (Counterweighted)', ['Gravitron Pull-Up', 'HS-ADC Pull-Up', 'Assisted Overhand Pullup'], 'assisted_bodyweight', 'assisted_bw', ['lats'], ['upper_traps', 'mid_back_rhomboids'], ['Back', 'Lats'], { setupHint: 'Overhand grip; lower assistance pin = stronger!', cues: ['Pull chest toward top bar with shoulders depressed.', 'Lower assistance weight earns new effective-load PRs.'] }),
  makeUpper('ex-assisted-chinup-machine', 'Assisted Chin-Up Machine (Counterweighted)', ['Gravitron Chin-Up', 'HS-ADC Chin', 'Assisted Neutral Pullup'], 'assisted_bodyweight', 'assisted_bw', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Biceps'], { setupHint: 'Underhand/neutral grip; lower assistance pin = stronger!', cues: ['Keep ribs down and squeeze lower lats + biceps at the top.'] }),

  // Shoulder Machines
  makeUpper('ex-ohp-machine-pin', 'Overhead Shoulder Press Machine (Pin)', ['OHP Machine', 'HS-SP', 'Seated Machine OHP'], 'pin_selectorized', 'bilateral_single', ['front_delts'], ['triceps', 'side_delts'], ['Shoulders', 'Triceps'], { setupHint: 'Seat height, neutral vs. pronated handles', equiv: ['ex-seated-shoulder-press', 'ex-ohp-machine-iso'] }),
  makeUpper('ex-ohp-machine-mts', 'MTS Dual-Stack Shoulder Press (MTSSP)', ['MTSSP', 'Dual Stack OHP'], 'mts_dual_stack', 'bilateral_pair', ['front_delts'], ['triceps', 'side_delts'], ['Shoulders', 'Triceps']),
  makeUpper('ex-ohp-machine-iso', 'Iso-Lateral Shoulder Press (HS IL-SP)', ['IL-SP', 'Plate Shoulder Press'], 'plate_iso_lateral', 'plates_plus_base', ['front_delts'], ['triceps', 'side_delts'], ['Shoulders', 'Triceps'], { baseLb: 11, setupHint: '10–12 lb/arm base' }),
  makeUpper('ex-viking-press-machine', 'Viking Press Machine', ['Machine Viking Press', 'Standing Viking Press'], 'plate_loaded_sled', 'plates_plus_base', ['front_delts', 'chest_upper'], ['triceps'], ['Shoulders'], { baseLb: 30, setupHint: 'Strict vs. push-press stance' }),
  makeUpper('ex-ground-base-jammer', 'Ground Base Jammer (GB-J)', ['Jammer Press', 'GB-J'], 'plate_iso_lateral', 'plates_plus_base', ['front_delts', 'chest_upper'], ['triceps', 'quads'], ['Shoulders', 'Full Body'], { baseLb: 8, setupHint: '8 lb/arm base; explosive or strict' }),
  makeUpper('ex-machine-lateral-raise-pin', 'Machine Lateral Raise (Pin)', ['HS-LR', 'Pin Side Raise'], 'pin_selectorized', 'bilateral_single', ['side_delts'], ['upper_traps'], ['Side Delts'], { mechanic: 'isolation', restSec: 75, setupHint: 'Align shoulder joint with pivot; elbow pads', equiv: ['ex-lateral-raises', 'ex-single-arm-cable-lateral-raise'] }),
  makeUpper('ex-machine-lateral-raise-plate', 'Plate-Loaded Lateral Raise (PL-LR)', ['PL-LR', 'Plate Side Raise'], 'plate_iso_lateral', 'plates_plus_base', ['side_delts'], ['upper_traps'], ['Side Delts'], { mechanic: 'isolation', baseLb: 1, restSec: 75, setupHint: '1 lb/arm base' }),
  makeUpper('ex-reverse-pec-deck', 'Reverse Pec Deck (Rear Delt Machine)', ['Rear Delt Fly Machine', 'HS-FLY Rear', 'Reverse Butterfly'], 'pin_selectorized', 'bilateral_single', ['rear_delts'], ['mid_back_rhomboids', 'upper_traps'], ['Rear Delts'], { mechanic: 'isolation', restSec: 75, setupHint: 'Chest pad depth, forward pin, neutral vs. pronated grip', equiv: ['ex-rear-delt-flyes', 'ex-cable-face-pull-rope36'] }),
  makeUpper('ex-plate-rear-delt-fly', 'Plate-Loaded Rear Delt Fly', ['Plate Reverse Fly'], 'plate_iso_lateral', 'plates_plus_base', ['rear_delts'], ['mid_back_rhomboids'], ['Rear Delts'], { mechanic: 'isolation', baseLb: 5, restSec: 75 }),
  makeUpper('ex-rotator-cuff-ext', 'Rotator Cuff Machine (External Rotation)', ['External Rotation Machine', 'RC Ext'], 'pin_selectorized', 'unilateral', ['rotator_cuff'], ['rear_delts'], ['Shoulders', 'Rotator Cuff'], { mechanic: 'isolation', restSec: 60 }),
  makeUpper('ex-rotator-cuff-int', 'Rotator Cuff Machine (Internal Rotation)', ['Internal Rotation Machine', 'RC Int'], 'pin_selectorized', 'unilateral', ['rotator_cuff'], ['front_delts'], ['Shoulders', 'Rotator Cuff'], { mechanic: 'isolation', restSec: 60 }),

  // Back & Lat Machines
  makeUpper('ex-lat-pulldown-pin', 'Lat Pulldown Machine (Selectorized)', ['HS-PD', 'Pin Lat Pulldown', 'Fixed Pulldown'], 'pin_selectorized', 'bilateral_single', ['lats'], ['upper_traps', 'mid_back_rhomboids'], ['Back', 'Lats'], { setupHint: 'Thigh roller notch & grip width', equiv: ['ex-cable-lat-pulldown', 'ex-iso-front-pulldown'] }),
  makeUpper('ex-lat-pulldown-fixed', 'Fixed-Path Lat Pulldown (HS-FPD)', ['HS-FPD', 'Diverging Lat Pulldown'], 'pin_selectorized', 'bilateral_single', ['lats'], ['upper_traps'], ['Back', 'Lats']),
  makeUpper('ex-iso-front-pulldown', 'Iso-Lateral Front Pulldown (HS IL-PD)', ['IL-PD', 'Chest-Supported Pulldown'], 'plate_iso_lateral', 'plates_plus_base', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Lats'], { baseLb: 2, setupHint: '1–2 lb/arm base; thigh pad height' }),
  makeUpper('ex-mts-front-pulldown', 'MTS Front Pulldown (MTSFP)', ['MTSFP', 'Dual Stack Pulldown'], 'mts_dual_stack', 'bilateral_pair', ['lats'], ['biceps', 'rear_delts'], ['Back', 'Lats']),
  makeUpper('ex-iso-wide-pulldown', 'Iso-Lateral Wide Pulldown (HS IL-WPD)', ['IL-WPD', 'Wide Plate Pulldown'], 'plate_iso_lateral', 'plates_plus_base', ['lats'], ['upper_traps', 'rear_delts'], ['Back', 'Lats'], { baseLb: 2 }),
  makeUpper('ex-machine-pullover-plate', 'Machine Pullover (Plate-Loaded)', ['PL-PO', 'Pure Strength Pullover', 'Nautilus Pullover'], 'plate_loaded_sled', 'plates_plus_base', ['lats'], ['chest_lower', 'triceps'], ['Back', 'Lats'], { mechanic: 'isolation', baseLb: 18, setupHint: '18 lb base; align shoulder axis & elbow pads' }),
  makeUpper('ex-machine-pullover-pin', 'Selectorized Pullover Machine', ['Pin Pullover', 'MedX Pullover'], 'pin_selectorized', 'bilateral_single', ['lats'], ['chest_lower', 'triceps'], ['Back', 'Lats'], { mechanic: 'isolation' }),
  makeUpper('ex-seated-row-machine-pin', 'Chest-Supported Seated Row (Pin)', ['HS-RW', 'Pin Row Machine'], 'pin_selectorized', 'bilateral_single', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back', 'Mid-Back'], { setupHint: 'Seat height, chest pad depth, handle grip', equiv: ['ex-seated-cable-row', 'ex-iso-row-plate'] }),
  makeUpper('ex-iso-row-plate', 'Iso-Lateral Seated Row (HS IL-ROW)', ['IL-ROW', 'Plate Seated Row'], 'plate_iso_lateral', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back', 'Mid-Back'], { baseLb: 12, setupHint: '12 lb base; chest pad depth' }),
  makeUpper('ex-mts-row', 'MTS Dual-Stack Row (MTSRW)', ['MTSRW', 'Dual Stack Row'], 'mts_dual_stack', 'bilateral_pair', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back']),
  makeUpper('ex-iso-high-row', 'Iso-Lateral High Row (HS IL-HR)', ['IL-HR', 'High-to-Low Diagonal Row'], 'plate_iso_lateral', 'plates_plus_base', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Back', 'Lats'], { baseLb: 2, setupHint: '2 lb/arm base; seat & thigh pad' }),
  makeUpper('ex-mts-high-row', 'MTS High Row (MTSHR)', ['MTSHR'], 'mts_dual_stack', 'bilateral_pair', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Back']),
  makeUpper('ex-iso-low-row', 'Iso-Lateral Low Row (HS IL-LR)', ['IL-LR', 'Plate Low Row'], 'plate_iso_lateral', 'plates_plus_base', ['lats', 'mid_back_rhomboids'], ['rear_delts', 'biceps'], ['Back', 'Lats'], { baseLb: 5, setupHint: '3–8 lb/arm base; chest pad depth' }),
  makeUpper('ex-dy-row-machine', 'Dorian Yates (D.Y.) Underhand Row (IL-DRW)', ['IL-DRW', 'DY Row', 'Underhand Iso Row'], 'plate_iso_lateral', 'plates_plus_base', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Lats'], { baseLb: 6, setupHint: 'Underhand grip biases lower lats + 0.5 biceps' }),
  makeUpper('ex-chest-supported-tbar', 'Chest-Supported T-Bar Row (PL-TBR)', ['PL-TBR', 'T-Bar Machine', 'Chest T-Bar'], 'plate_loaded_sled', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts', 'upper_traps'], ['Back', 'Mid-Back'], { baseLb: 40, setupHint: '35–45 lb base; footplate step & wide vs. neutral grip' }),
  makeUpper('ex-iso-tbar-row', 'Iso-Lateral T-Bar Row (IL-TBR)', ['IL-TBR'], 'plate_iso_lateral', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back'], { baseLb: 23, setupHint: '23 lb/arm base' }),
  makeUpper('ex-incline-lever-row', 'Incline Lever Row Machine', ['Seal Lever Row', 'Leverage Row'], 'plate_loaded_sled', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back'], { baseLb: 25 }),
  makeUpper('ex-pendulum-3way-row', 'Pendulum 3-Way Row', ['3-Way Row', 'Pendulum Row'], 'plate_loaded_sled', 'plates_plus_base', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Back'], { baseLb: 35 }),
  makeUpper('ex-shrug-machine-plate', 'Seated/Standing Shrug Machine (PL-SH)', ['PL-SH', 'Plate Shrug'], 'plate_loaded_sled', 'plates_plus_base', ['upper_traps'], ['brachialis_forearms'], ['Traps'], { mechanic: 'isolation', baseLb: 25, setupHint: '25 lb base; standing vs. seated' }),
  makeUpper('ex-leverage-deadlift-shrug', 'Leverage Deadlift / Shrug Station', ['Leverage Deadlift', 'Trap Machine'], 'plate_loaded_sled', 'plates_plus_base', ['glute_max', 'upper_traps'], ['hamstrings', 'brachialis_forearms'], ['Back', 'Traps'], { baseLb: 35 }),

  // Arm, Forearm & Neck Machines
  makeUpper('ex-preacher-curl-machine', 'Preacher Biceps Curl Machine (HS-BC)', ['HS-BC', 'Pin Curl Machine', 'Machine Curl'], 'pin_selectorized', 'bilateral_single', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', restSec: 75, setupHint: 'Seat height so armpits sit flush on pad' }),
  makeUpper('ex-plate-biceps-curl', 'Plate-Loaded Seated Biceps (PL-BI)', ['PL-BI', 'Plate Curl Machine'], 'plate_iso_lateral', 'plates_plus_base', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', baseLb: 5, restSec: 75 }),
  makeUpper('ex-mts-biceps-curl', 'MTS Dual-Stack Biceps Curl (MTSBC)', ['MTSBC'], 'mts_dual_stack', 'bilateral_pair', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', restSec: 75 }),
  makeUpper('ex-high-curl-machine', 'High / Horizontal Biceps Curl Machine', ['Spider Curl Machine', 'Side Curl Machine'], 'pin_selectorized', 'bilateral_single', ['biceps'], ['brachialis_forearms'], ['Biceps'], { mechanic: 'isolation', restSec: 75 }),
  makeUpper('ex-triceps-ext-machine-pin', 'Seated Triceps Extension Machine (HS-TE)', ['HS-TE', 'Pin Triceps Ext'], 'pin_selectorized', 'bilateral_single', ['triceps'], [], ['Triceps'], { mechanic: 'isolation', restSec: 75, setupHint: 'Seat height & pad angle' }),
  makeUpper('ex-triceps-ext-machine-mts', 'MTS Triceps Extension (MTSTE)', ['MTSTE'], 'mts_dual_stack', 'bilateral_pair', ['triceps'], [], ['Triceps'], { mechanic: 'isolation', restSec: 75 }),
  makeUpper('ex-triceps-ext-machine-plate', 'Plate-Loaded Triceps Extension (VY-432)', ['VY-432', 'Plate Tricep Machine'], 'plate_iso_lateral', 'plates_plus_base', ['triceps'], [], ['Triceps'], { mechanic: 'isolation', baseLb: 5, restSec: 75 }),
  makeUpper('ex-forearm-gripper-machine', 'Plate-Loaded Gripper Machine (PL-GRIP)', ['PL-GRIP', 'Grip Machine'], 'plate_loaded_sled', 'plates_plus_base', ['brachialis_forearms'], [], ['Forearms'], { mechanic: 'isolation', baseLb: 14, restSec: 60 }),
  makeUpper('ex-multi-forearm-wrist', 'Multi-Forearm Wrist Roller / Curl Machine', ['Wrist Machine', 'Forearm Machine'], 'pin_selectorized', 'bilateral_single', ['brachialis_forearms'], [], ['Forearms'], { mechanic: 'isolation', restSec: 60 }),
  makeUpper('ex-4way-neck-machine', '4-Way / 5-Way Neck Machine (PL-4W)', ['PL-4W', 'Neck Machine'], 'plate_loaded_sled', 'plates_plus_base', ['neck'], [], ['Neck'], { mechanic: 'isolation', baseLb: 2, restSec: 60, setupHint: '2 lb base; record flexion/extension/side-bend orientation' }),
];
