import type {
  CableAttachment,
  Exercise,
  LoadTrackingMode,
  MuscleId,
  PulleyRatio,
} from '../../types/workout';

function makeCable(
  id: string,
  name: string,
  aliases: string[],
  loadMode: LoadTrackingMode,
  primaryMuscles: MuscleId[],
  secondaryMuscles: MuscleId[],
  muscleGroups: string[],
  ratio: PulleyRatio = '2:1',
  attachment: CableAttachment = 'd_handle_single',
  options: {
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
    category: 'cable',
    mechanism: 'cable_stack',
    muscleGroups,
    primaryMuscles,
    secondaryMuscles,
    loadMode,
    defaultLoadMode: loadMode,
    mechanicType: options.mechanic ?? 'isolation',
    defaultPulleyRatio: ratio,
    defaultAttachment: attachment,
    defaultRestSec: options.restSec ?? 75,
    warmupRestSec: 45,
    setupHint: options.setupHint ?? `Pulley ${ratio} • Record stack pin & trolley height`,
    pinnedSetupNote: options.setupHint,
    equivalentExerciseIds: options.equiv,
    formCues: options.cues ?? [
      'Control cable tension smoothly at both ends of the range.',
      'Record pulley height and attachment handle for repeatable sessions.',
    ],
  };
}

export const CABLE_EXERCISES: Exercise[] = [
  // Preserving all 4 v1 cable IDs
  makeCable('ex-cable-triceps-pushdown', 'Cable Triceps Pushdown', ['Tricep Pushdown', 'Rope Pushdown', 'Cable Pushdown'], 'bilateral_single', ['triceps'], [], ['Triceps'], '1:1', 'tricep_rope_27', { setupHint: 'Record stack pin, pulley height & attachment (rope/bar)', cues: ['Lock upper arms at your sides and hinge only at the elbows.', 'Extend fully at the bottom with a 1-second squeeze, then return slowly.'], equiv: ['ex-overhead-triceps-ext', 'ex-cable-vbar-pushdown'] }),
  makeCable('ex-cable-lat-pulldown', 'Cable Lat Pulldown', ['Lat Pulldown', 'Wide Pulldown', 'Cable Pulldown'], 'bilateral_single', ['lats'], ['mid_back_rhomboids', 'upper_traps'], ['Back', 'Lats'], '1:1', 'lat_bar_wide', { mechanic: 'compound', restSec: 90, setupHint: 'Record thigh pad notch & attachment bar', cues: ['Depress shoulders first, then pull elbows down toward your sides.', 'Bring bar to upper chest with a slight lean back; control the stretch up.'], equiv: ['ex-lat-pulldown-pin', 'ex-cable-mag-med-sup-pulldown'] }),
  makeCable('ex-seated-cable-row', 'Seated Cable Row', ['Cable Row', 'Low Row', 'Seated Row'], 'bilateral_single', ['mid_back_rhomboids', 'lats'], ['rear_delts'], ['Mid-Back', 'Lats'], '1:1', 'v_bar_rotating_triangle', { mechanic: 'compound', restSec: 90, setupHint: 'Record handle attachment & footplate stance', cues: ['Sit tall with chest proud; avoid swinging your torso backward.', 'Pull handle toward lower ribs and squeeze shoulder blades together.'], equiv: ['ex-seated-row-machine-pin', 'ex-cable-mag-med-pro-row'] }),
  makeCable('ex-single-arm-cable-lateral-raise', 'Single-Arm Cable Lateral Raise', ['Cable Lateral Raise', 'Cable Side Raise'], 'unilateral', ['side_delts'], ['upper_traps'], ['Side Delts'], '2:1', 'd_handle_single', { restSec: 60, setupHint: 'Pulley at hip/wrist height with D-handle', cues: ['Brace free hand on cable tower and sweep arm out in the scapular plane.', 'Stop at shoulder height and lower slowly against cable tension.'], equiv: ['ex-lateral-raises', 'ex-cable-wrist-cuff-lat-raise'] }),

  // Cable Chest
  makeCable('ex-cable-chest-fly-mid', 'Dual-Cable Chest Fly (Mid)', ['Cable Crossover', 'Cable Fly'], 'bilateral_single', ['chest_mid'], ['front_delts'], ['Chest'], '2:1', 'd_handle_pair', { equiv: ['ex-pec-deck-machine'] }),
  makeCable('ex-cable-chest-fly-high-low', 'High-to-Low Cable Chest Fly', ['Lower Chest Fly', 'High Cable Crossover'], 'bilateral_single', ['chest_lower'], ['front_delts'], ['Lower Chest'], '2:1', 'd_handle_pair'),
  makeCable('ex-cable-chest-fly-low-high', 'Low-to-High Cable Chest Fly', ['Upper Chest Fly', 'Incline Cable Fly'], 'bilateral_single', ['chest_upper'], ['front_delts'], ['Upper Chest'], '2:1', 'd_handle_pair'),
  makeCable('ex-cable-chest-press-standing', 'Standing Dual-Cable Chest Press', ['Cable Press'], 'bilateral_single', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], '2:1', 'd_handle_pair', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-chest-press-seated', 'Seated Dual-Cable Press (Bench)', ['Cable Bench Press'], 'bilateral_single', ['chest_mid'], ['triceps', 'front_delts'], ['Chest', 'Triceps'], '2:1', 'd_handle_pair', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-single-arm-press', 'Single-Arm Cable Chest Press', ['Unilateral Cable Press'], 'unilateral', ['chest_mid'], ['triceps', 'obliques_hip_flexors'], ['Chest', 'Core'], '2:1', 'd_handle_single', { mechanic: 'compound' }),

  // Cable Back + MAG Grips & Prime RO-T8
  makeCable('ex-cable-mag-close-sup-pulldown', 'MAG Close Supinate Lat Pulldown', ['MAG Grip Pulldown', 'MAG Close Underhand'], 'bilateral_single', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Lats'], '1:1', 'mag_close_supinate', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-mag-med-sup-pulldown', 'MAG Medium Supinate Lat Pulldown', ['MAG Med Supinate', 'Lower Lat Pulldown'], 'bilateral_single', ['lats'], ['biceps', 'mid_back_rhomboids'], ['Back', 'Lats'], '1:1', 'mag_medium_supinate', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-mag-med-neu-pulldown', 'MAG Medium Neutral Lat Pulldown', ['MAG Med Neutral'], 'bilateral_single', ['lats'], ['mid_back_rhomboids'], ['Back', 'Lats'], '1:1', 'mag_medium_neutral', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-mag-wide-pulldown', 'MAG Wide Pronate Lat Pulldown', ['MAG Wide'], 'bilateral_single', ['lats'], ['upper_traps', 'rear_delts'], ['Back', 'Lats'], '1:1', 'mag_wide', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-mag-med-pro-row', 'MAG Medium Pronate Seated Row', ['MAG Row', 'MAG Pronate Row'], 'bilateral_single', ['mid_back_rhomboids', 'lats'], ['rear_delts', 'upper_traps'], ['Mid-Back'], '1:1', 'mag_medium_pronate', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-mag-close-neu-row', 'MAG Close Neutral Seated Row', ['MAG Close Row'], 'bilateral_single', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Mid-Back', 'Lats'], '1:1', 'mag_close_neutral', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-prime-rot8-pulldown', 'Prime RO-T8 Lat Pulldown', ['RO-T8', 'Prime Handles Pulldown'], 'bilateral_single', ['lats'], ['mid_back_rhomboids'], ['Back', 'Lats'], '1:1', 'prime_rot8', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-vbar-pulldown', 'V-Bar Close-Grip Lat Pulldown', ['Close Grip Pulldown', 'Triangle Pulldown'], 'bilateral_single', ['lats'], ['mid_back_rhomboids'], ['Back', 'Lats'], '1:1', 'v_bar_fixed', { mechanic: 'compound', restSec: 90 }),
  makeCable('ex-cable-single-arm-pulldown', 'Single-Arm Kneeling Cable Pulldown', ['Unilateral Pulldown'], 'unilateral', ['lats'], ['mid_back_rhomboids'], ['Back', 'Lats'], '2:1', 'd_handle_single', { mechanic: 'compound' }),
  makeCable('ex-cable-straight-arm-pulldown', 'Straight-Arm Cable Pulldown', ['Lat Prayer', 'Rope Pullover'], 'bilateral_single', ['lats'], ['triceps'], ['Back', 'Lats'], '1:1', 'tricep_rope_36'),
  makeCable('ex-cable-single-arm-row', 'Single-Arm Cable Row', ['One-Arm Cable Row'], 'unilateral', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Back', 'Lats'], '2:1', 'd_handle_single', { mechanic: 'compound' }),
  makeCable('ex-cable-wide-seated-row', 'Wide-Grip Seated Cable Row', ['Upper Back Cable Row'], 'bilateral_single', ['mid_back_rhomboids', 'rear_delts'], ['upper_traps', 'lats'], ['Upper Back'], '1:1', 'lat_bar_wide', { mechanic: 'compound', restSec: 90 }),

  // Cable Shoulders
  makeCable('ex-cable-wrist-cuff-lat-raise', 'Wrist-Cuff Cable Lateral Raise', ['Cuff Lateral Raise', 'Cuff Side Raise'], 'unilateral', ['side_delts'], ['upper_traps'], ['Side Delts'], '2:1', 'wrist_cuff', { restSec: 60, setupHint: 'Wrist cuff eliminates hand/forearm fatigue and elbow irritation' }),
  makeCable('ex-cable-face-pull-rope36', 'Cable Face Pull (36" Long Rope)', ['Face Pull', 'Rope Face Pull'], 'bilateral_single', ['rear_delts', 'rotator_cuff'], ['mid_back_rhomboids', 'upper_traps'], ['Rear Delts', 'Upper Back'], '2:1', 'tricep_rope_36', { restSec: 60 }),
  makeCable('ex-cable-rear-delt-fly', 'Dual-Cable Cross-Body Rear Delt Fly', ['Cable Reverse Fly'], 'bilateral_single', ['rear_delts'], ['mid_back_rhomboids'], ['Rear Delts'], '2:1', 'wrist_cuff', { restSec: 60 }),
  makeCable('ex-cable-y-raise', 'Cable Y-Raise', ['Front/Side Y-Raise'], 'bilateral_single', ['side_delts', 'front_delts'], ['upper_traps'], ['Shoulders'], '2:1', 'd_handle_pair', { restSec: 60 }),
  makeCable('ex-cable-front-raise', 'Cable Front Raise', ['Front Raise Cable'], 'bilateral_single', ['front_delts'], [], ['Shoulders'], '2:1', 'tricep_rope_27', { restSec: 60 }),
  makeCable('ex-cable-upright-row', 'Cable Upright Row', ['Rope Upright Row'], 'bilateral_single', ['side_delts', 'upper_traps'], ['biceps'], ['Shoulders', 'Traps'], '2:1', 'tricep_rope_36', { restSec: 60 }),
  makeCable('ex-cable-ext-rotation', 'Cable Shoulder External Rotation', ['Cable ER', 'Rotator Cuff Cable'], 'unilateral', ['rotator_cuff'], ['rear_delts'], ['Rotator Cuff'], '2:1', 'd_handle_single', { restSec: 60 }),

  // Cable Arms
  makeCable('ex-cable-vbar-pushdown', 'V-Bar Heavy Triceps Pushdown', ['V-Bar Pushdown', 'Triangle Pushdown'], 'bilateral_single', ['triceps'], [], ['Triceps'], '1:1', 'v_bar_fixed'),
  makeCable('ex-cable-straight-pushdown', 'Straight-Bar Triceps Pushdown', ['Bar Pushdown'], 'bilateral_single', ['triceps'], [], ['Triceps'], '1:1', 'straight_bar_short'),
  makeCable('ex-cable-overhead-triceps-rope', 'Overhead Cable Triceps Extension (Rope)', ['OH Cable Extension', 'Katana Extension'], 'bilateral_single', ['triceps'], [], ['Triceps'], '2:1', 'tricep_rope_36'),
  makeCable('ex-cable-crossbody-triceps-ext', 'Crossbody Single-Arm Triceps Extension', ['Crossbody Ext', 'Single-Arm Cable Ext'], 'unilateral', ['triceps'], [], ['Triceps'], '2:1', 'wrist_cuff', { restSec: 60 }),
  makeCable('ex-cable-ez-curl', 'Cable EZ-Bar Bicep Curl', ['EZ Cable Curl'], 'bilateral_single', ['biceps'], ['brachialis_forearms'], ['Biceps'], '1:1', 'ez_curl_bar'),
  makeCable('ex-cable-straight-bar-curl', 'Straight-Bar Cable Curl', ['Bar Cable Curl'], 'bilateral_single', ['biceps'], ['brachialis_forearms'], ['Biceps'], '1:1', 'straight_bar_short'),
  makeCable('ex-cable-bayesian-curl', 'Bayesian Single-Arm Cable Curl', ['Bayesian Curl', 'Behind-Back Cable Curl'], 'unilateral', ['biceps'], ['brachialis_forearms'], ['Biceps'], '2:1', 'd_handle_single', { restSec: 60, setupHint: 'Step forward so arm starts behind torso for full stretched tension' }),
  makeCable('ex-cable-rope-hammer-curl', 'Cable Rope Hammer Curl', ['Rope Hammer Curl'], 'bilateral_single', ['biceps', 'brachialis_forearms'], [], ['Biceps', 'Forearms'], '2:1', 'tricep_rope_27'),
  makeCable('ex-cable-reverse-curl', 'Cable Reverse Curl (Pronated)', ['Reverse Cable Curl'], 'bilateral_single', ['brachialis_forearms'], ['biceps'], ['Forearms'], '1:1', 'ez_curl_bar', { restSec: 60 }),
  makeCable('ex-cable-wrist-cuff-curl', 'Wrist-Cuff Cable Curl', ['Cuff Curl'], 'unilateral', ['biceps'], [], ['Biceps'], '2:1', 'wrist_cuff', { restSec: 60 }),

  // Cable Lower & Core
  makeCable('ex-cable-ankle-kickback', 'Cable Glute Kickback (Ankle Cuff)', ['Cable Kickback', 'Glute Cable'], 'unilateral', ['glute_max'], ['hamstrings'], ['Glutes'], '2:1', 'ankle_cuff', { restSec: 60 }),
  makeCable('ex-cable-hip-abduction', 'Cable Hip Abduction (Ankle Cuff)', ['Cable Abduction'], 'unilateral', ['glute_med_abductors'], ['glute_max'], ['Glute Med'], '2:1', 'ankle_cuff', { restSec: 60 }),
  makeCable('ex-cable-hip-adduction', 'Cable Hip Adduction (Ankle Cuff)', ['Cable Adduction'], 'unilateral', ['adductors'], [], ['Adductors'], '2:1', 'ankle_cuff', { restSec: 60 }),
  makeCable('ex-cable-pull-through', 'Cable Pull-Through (Rope)', ['Pull Through'], 'bilateral_single', ['glute_max', 'hamstrings'], ['lower_back_erectors'], ['Glutes', 'Hamstrings'], '2:1', 'tricep_rope_36', { mechanic: 'compound' }),
  makeCable('ex-cable-kneeling-crunch', 'Kneeling Cable Ab Crunch (Rope)', ['Cable Crunch'], 'bilateral_single', ['abs'], ['obliques_hip_flexors'], ['Abs'], '1:1', 'tricep_rope_27', { restSec: 60 }),
  makeCable('ex-cable-woodchopper', 'Cable Woodchopper (High-to-Low / Low-to-High)', ['Woodchop', 'Cable Chop'], 'unilateral', ['obliques_hip_flexors'], ['abs'], ['Obliques', 'Core'], '2:1', 'd_handle_single', { restSec: 60 }),
  makeCable('ex-cable-pallof-press', 'Cable Pallof Press (Anti-Rotation)', ['Pallof Press'], 'unilateral', ['obliques_hip_flexors', 'abs'], [], ['Core'], '2:1', 'd_handle_single', { restSec: 60 }),
];
