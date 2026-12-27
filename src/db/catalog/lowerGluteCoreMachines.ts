import type { EquipmentCategory, Exercise, LoadTrackingMode, MuscleId, ResistanceMechanism } from '../../types/workout';

function makeLower(
  id: string,
  name: string,
  aliases: string[],
  category: EquipmentCategory,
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
    category,
    mechanism,
    muscleGroups,
    primaryMuscles,
    secondaryMuscles,
    loadMode,
    defaultLoadMode: loadMode,
    mechanicType: options.mechanic ?? 'compound',
    defaultBaseWeightLb: options.baseLb,
    defaultRestSec: options.restSec ?? 120,
    warmupRestSec: 45,
    setupHint: options.setupHint,
    pinnedSetupNote: options.setupHint,
    equivalentExerciseIds: options.equiv,
    formCues: options.cues ?? [
      'Lock pelvis and ribcage securely against the pad before moving load.',
      'Control descent to full comfortable range; press smoothly without bouncing off stops.',
    ],
  };
}

export const LOWER_GLUTE_CORE_EXERCISES: Exercise[] = [
  // Leg Press Ecosystem
  makeLower('ex-leg-press-45', '45° Angled Linear Leg Press (HSLLP / PL70)', ['Leg Press', '45 Leg Press', 'Sled Leg Press', 'HSLLP', 'MG-PL70'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 118, setupHint: '100–182 lb sled base; backrest angle, safety catch & foot height', equiv: ['ex-hack-squat-machine', 'ex-pendulum-squat'] }),
  makeLower('ex-leg-press-rogue-iso35', 'Rogue ISO Leg Press 35°', ['ISO Leg Press', 'Rogue Leg Press'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 182, setupHint: '182 lb empty sled base' }),
  makeLower('ex-leg-press-horizontal-pin', 'Horizontal Seated Leg Press (HS-SLP)', ['Seated Leg Press', 'HS-SLP', 'Pin Leg Press'], 'machine', 'pin_selectorized', 'bilateral_single', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { restSec: 90, setupHint: 'Seat sled notch; bilateral vs. single-leg' }),
  makeLower('ex-leg-press-pivot', 'Pivot / Iso-Lateral Leg Press (IL-LP)', ['IL-LP', 'PL-LP', 'Pivot Leg Press'], 'machine', 'plate_iso_lateral', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 80, setupHint: '14–165 lb pivot range; check machine placard' }),
  makeLower('ex-leg-press-vertical', 'Vertical 90° Leg Press', ['Vertical Leg Press'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 65, setupHint: '50–110 lb sled base; lumbar pinned flat' }),

  // Squat Machines & Smith Rigs (preserving v1 IDs!)
  makeLower('ex-hack-squat-machine', 'Hack Squat Machine (45° Linear Sled)', ['Hack Squat', 'PL-LHS', 'PL-HSQ', 'MG-PL71'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads'], ['glute_max'], ['Quads', 'Glutes'], { baseLb: 95, setupHint: '60–145 lb sled base; record sled stopper & foot height', cues: ['Keep lower back and hips pressed firmly into the back pad.', 'Lower slowly for full knee flexion, then drive straight through mid-foot.'], equiv: ['ex-pendulum-squat', 'ex-leg-press-45', 'ex-smith-machine-squat'] }),
  makeLower('ex-seated-hack-squat', 'Seated Hack Squat Machine', ['Seated Hack'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads'], ['glute_max'], ['Quads', 'Glutes'], { baseLb: 60 }),
  makeLower('ex-pendulum-squat', 'Pendulum Squat', ['Pendulum-X', 'Power Squat Pendulum', 'Atlantis Pendulum'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 60, setupHint: '38–120 lb base; record counterweight & depth pin (1–8)', cues: ['Keep heels glued to the platform and torso anchored against shoulder pads.', 'Sink slowly to the bottom pin with control, then drive smoothly out of the hole.'], equiv: ['ex-hack-squat-machine', 'ex-belt-squat-lever'] }),
  makeLower('ex-power-squat-pro', 'Power Squat Pro', ['Power Squat'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 55 }),
  makeLower('ex-v-squat-machine', 'V-Squat Machine (PL-VSQ)', ['PL-VSQ', 'Plate V-Squat'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['hamstrings', 'adductors'], ['Quads', 'Glutes'], { baseLb: 54, setupHint: '54 lb base; record facing pad vs. outward' }),
  makeLower('ex-reverse-v-squat', 'Reverse V-Squat (Facing Pad)', ['Rev V-Squat'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max', 'quads'], ['hamstrings'], ['Glutes', 'Quads'], { baseLb: 54 }),
  makeLower('ex-mts-v-squat', 'MTS V-Squat (MTSVQ)', ['MTSVQ'], 'machine', 'mts_dual_stack', 'bilateral_pair', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes']),
  makeLower('ex-super-squat-press', 'Super Squat Press (PL-SSP)', ['PL-SSP', 'Combo Leg Press Hack'], 'machine', 'plate_iso_lateral', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 65, setupHint: '65 lb/arm base' }),
  makeLower('ex-belt-squat-lever', 'Lever Belt Squat (PL-BSQ / Pit Shark)', ['Belt Squat', 'PL-BSQ', 'Pit Shark', 'Booty Builder Belt'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 45, setupHint: '27–76 lb base; removes spinal axial load', equiv: ['ex-pendulum-squat', 'ex-hack-squat-machine'] }),
  makeLower('ex-belt-squat-rhino', 'Rogue Rhino Belt Squat (Cable Trolley)', ['Rhino Belt Squat', 'Cable Belt Squat'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 27, setupHint: '27 lb empty carriage' }),
  makeLower('ex-smith-machine-press', 'Smith Machine Press', ['Smith Press', 'Smith Bench', 'Smith Incline', 'HSSM Press'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['chest_mid', 'front_delts'], ['triceps'], ['Chest', 'Shoulders'], { baseLb: 25, restSec: 90, setupHint: 'PF 15–25 lb, HS 30 lb, Precor 35 lb, Life Fitness 45 lb, Hoist 52 lb', cues: ['Align bench so bar touches lower chest (flat) or upper chest (incline).', 'Set safety stops just below chest touch point before loading.'] }),
  makeLower('ex-smith-machine-squat', 'Smith Machine Squat', ['Smith Squat', 'Angled Smith Squat'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['adductors'], ['Quads', 'Glutes'], { baseLb: 25, setupHint: 'Bar tare 6–52 lb depending on brand; feet slightly forward', cues: ['Brace core before unlatching; track knees over mid-foot.', 'Control descent to full comfortable depth and drive evenly through whole foot.'] }),
  makeLower('ex-smith-split-squat', 'Smith Machine Split Squat / Bulgarian', ['Smith Bulgarian', 'Smith Lunge'], 'smith', 'plate_loaded_sled', 'unilateral', ['glute_max', 'quads'], ['adductors'], ['Glutes', 'Quads'], { baseLb: 25 }),
  makeLower('ex-smith-hip-thrust', 'Smith Machine Hip Thrust', ['Smith Thrust'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 25, restSec: 90 }),
  makeLower('ex-smith-rdl', 'Smith Machine RDL', ['Smith Romanian Deadlift'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['hamstrings', 'glute_max'], ['lower_back_erectors'], ['Hamstrings', 'Glutes'], { baseLb: 25 }),
  makeLower('ex-smith-row', 'Smith Machine Bent-Over Row', ['Smith Row'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['lats', 'mid_back_rhomboids'], ['rear_delts'], ['Back'], { baseLb: 25, restSec: 90 }),
  makeLower('ex-smith-calf-raise', 'Smith Machine Calf Raise', ['Smith Standing Calf'], 'smith', 'plate_loaded_sled', 'plates_plus_base', ['calves_gastroc'], ['calves_soleus'], ['Calves'], { mechanic: 'isolation', baseLb: 25, restSec: 60 }),
  makeLower('ex-step-up-machine', 'Selectorized Step-Up Machine', ['Step-Up Machine'], 'machine', 'pin_selectorized', 'unilateral', ['glute_max', 'quads'], ['hamstrings'], ['Glutes', 'Quads'], { restSec: 90 }),
  makeLower('ex-reverse-lunge-machine', 'Reverse Lunge Machine', ['Lunge Machine'], 'machine', 'plate_loaded_sled', 'unilateral', ['glute_max', 'quads'], ['hamstrings'], ['Glutes', 'Quads'], { baseLb: 20, restSec: 90 }),
  makeLower('ex-ground-base-multi-squat', 'Ground Base Squat / Lunge (GB-SL / GB-MSQ)', ['GB-SL', 'GB-MSQ'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['quads', 'glute_max'], ['hamstrings'], ['Quads', 'Glutes'], { baseLb: 45 }),

  // Glute Specialty Ecosystem
  makeLower('ex-hip-thrust-machine', 'Hip Thrust Machine (Generic)', ['Glute Drive', 'Hip Thruster'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings', 'lower_back_erectors'], ['Glutes', 'Hamstrings'], { baseLb: 35, restSec: 90, setupHint: 'Record belt/pad notch & footplate position', cues: ['Keep chin tucked and ribs down throughout the thrust.', 'Drive through heels to full hip extension and pause 1 second at top.'], equiv: ['ex-nautilus-glute-drive', 'ex-booty-builder-platinum', 'ex-precor-glutebuilder'] }),
  makeLower('ex-booty-builder-platinum', 'Booty Builder Platinum V4', ['Booty Builder', 'BB Platinum'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 35, restSec: 90, setupHint: 'Raised angled footplate, seat belt notch & band pegs' }),
  makeLower('ex-booty-builder-v8', 'Booty Builder V8 (Pin-Loaded)', ['BB V8', 'Pin Hip Thrust'], 'machine', 'pin_selectorized', 'bilateral_single', ['glute_max'], ['hamstrings'], ['Glutes'], { restSec: 90 }),
  makeLower('ex-booty-builder-standing', 'Booty Builder Standing Hip Thrust', ['Standing Hip Thrust Machine'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 20, restSec: 90 }),
  makeLower('ex-nautilus-glute-drive', 'Nautilus Glute Drive (NP-L1131)', ['NP-L1131', 'Nautilus Thrust'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 15, restSec: 90, setupHint: '15 lb unloaded starting resistance' }),
  makeLower('ex-precor-glutebuilder', 'Precor Glutebuilder Hip Thrust Elite', ['Glutebuilder', 'Precor Thrust'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 66, restSec: 90, setupHint: '66 lb unloaded starting weight!' }),
  makeLower('ex-arsenal-glute-bridge', 'Arsenal Strength Glute Bridge', ['Arsenal Bridge'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max'], ['hamstrings'], ['Glutes'], { baseLb: 45, restSec: 90, setupHint: '15° adjustable footplate' }),
  makeLower('ex-glute-kickback-machine', 'Glute Kickback Machine / Isolator', ['Arsenal M1', 'Kickback Machine', 'Glute Isolator'], 'machine', 'pin_selectorized', 'unilateral', ['glute_max'], ['hamstrings'], ['Glutes'], { mechanic: 'isolation', restSec: 75, setupHint: 'Elbow/chest pad height', equiv: ['ex-cable-ankle-kickback'] }),
  makeLower('ex-kneeling-hip-extension', 'Kneeling Hip Extension / Glute Swing', ['Glute Swing', 'Donkey Kick Machine'], 'machine', 'pin_selectorized', 'unilateral', ['glute_max'], ['hamstrings'], ['Glutes'], { mechanic: 'isolation', restSec: 75 }),
  makeLower('ex-pendulum-hip-press', 'Pendulum Hip Press', ['Hip Press'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max', 'quads'], ['hamstrings'], ['Glutes', 'Quads'], { baseLb: 50 }),
  makeLower('ex-4way-multi-hip', '4-Way Multi-Hip Machine', ['Multi-Hip', 'Hip Rotary'], 'machine', 'pin_selectorized', 'unilateral', ['glute_max', 'glute_med_abductors'], ['adductors'], ['Glutes', 'Hips'], { mechanic: 'isolation', restSec: 60, setupHint: 'Record rotary roller angle & direction (flex/ext/abd/add)' }),
  makeLower('ex-seated-hip-abductor', 'Seated Hip Abductor Machine (HS-HAB)', ['HS-HAB', 'Outer Thigh', 'Abductor', 'Good Girl Bad Girl'], 'machine', 'pin_selectorized', 'bilateral_single', ['glute_med_abductors'], ['glute_max'], ['Glute Med', 'Abductors'], { mechanic: 'isolation', restSec: 75, setupHint: 'Start-width pin; record upright vs. leaned forward' }),
  makeLower('ex-seated-hip-adductor', 'Seated Hip Adductor Machine (HS-HAD)', ['HS-HAD', 'Inner Thigh', 'Adductor'], 'machine', 'pin_selectorized', 'bilateral_single', ['adductors'], [], ['Adductors'], { mechanic: 'isolation', restSec: 75, setupHint: 'Start-stretch pin' }),
  makeLower('ex-standing-abductor-machine', 'Standing Hip Abductor Machine', ['Standing Abductor', '3D Multi-Abductor'], 'machine', 'pin_selectorized', 'bilateral_single', ['glute_med_abductors'], ['glute_max'], ['Glute Med'], { mechanic: 'isolation', restSec: 75 }),

  // Quads, Hamstrings, Posterior Chain (preserving v1 IDs!)
  makeLower('ex-leg-extension-machine', 'Leg Extension Machine (HS-LE)', ['HS-LE', 'Leg Ext', 'Quad Extension'], 'machine', 'pin_selectorized', 'bilateral_single', ['quads'], [], ['Quads'], { mechanic: 'isolation', restSec: 75, setupHint: 'Record backrest notch, ankle roller & range pin', cues: ['Align knee joint with the machine pivot axis.', 'Hold handles firmly to keep hips down; pause 1 second at full extension.'] }),
  makeLower('ex-iso-leg-extension', 'Iso-Lateral Leg Extension (IL-LE / MTSLE)', ['IL-LE', 'MTSLE', 'Plate Leg Ext'], 'machine', 'plate_iso_lateral', 'plates_plus_base', ['quads'], [], ['Quads'], { mechanic: 'isolation', baseLb: 4, restSec: 75 }),
  makeLower('ex-leg-curl-machine', 'Seated / Lying Leg Curl Machine', ['Leg Curl', 'HS-SLC', 'HS-LC', 'Hamstring Curl'], 'machine', 'pin_selectorized', 'bilateral_single', ['hamstrings'], ['calves_gastroc'], ['Hamstrings'], { mechanic: 'isolation', restSec: 75, setupHint: 'Record thigh pad, ankle pad & start pin', cues: ['Lock thighs securely so hips stay still during each rep.', 'Pull heels smoothly toward glutes and take 2–3 seconds to return.'] }),
  makeLower('ex-seated-leg-curl-pin', 'Seated Leg Curl Machine (HS-SLC)', ['HS-SLC', 'Seated Hamstring Curl'], 'machine', 'pin_selectorized', 'bilateral_single', ['hamstrings'], [], ['Hamstrings'], { mechanic: 'isolation', restSec: 75 }),
  makeLower('ex-lying-leg-curl-pin', 'Lying / Prone Leg Curl Machine (HS-LC)', ['HS-LC', 'Prone Curl'], 'machine', 'pin_selectorized', 'bilateral_single', ['hamstrings'], ['calves_gastroc'], ['Hamstrings'], { mechanic: 'isolation', restSec: 75 }),
  makeLower('ex-kneeling-leg-curl', 'Kneeling Leg Curl (IL-KLC / MTSKC)', ['IL-KLC', 'MTSKC', 'Single-Leg Curl Machine'], 'machine', 'plate_iso_lateral', 'unilateral', ['hamstrings'], [], ['Hamstrings'], { mechanic: 'isolation', baseLb: 4, restSec: 60 }),
  makeLower('ex-45-hyperextension', '45° Back / Glute Hyperextension', ['Hyperextension', '45 Back Ext', 'Booty Builder Hyper'], 'bodyweight', 'bodyweight', 'weighted_bw', ['glute_max', 'hamstrings'], ['lower_back_erectors'], ['Glutes', 'Lower Back'], { restSec: 75, setupHint: 'Pad below hip crease biases glutes; rounded upper back reduces lumbar takeover' }),
  makeLower('ex-ghd-machine', 'GHD (Glute-Ham Developer)', ['GHD', 'BW-GH', 'Glute Ham Raise'], 'bodyweight', 'bodyweight', 'weighted_bw', ['hamstrings', 'glute_max'], ['lower_back_erectors', 'abs'], ['Hamstrings', 'Glutes'], { restSec: 90 }),
  makeLower('ex-reverse-hyper', 'Reverse Hyperextension (PL-GHRH)', ['Reverse Hyper', 'PL-GHRH'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['glute_max', 'hamstrings'], ['lower_back_erectors'], ['Glutes', 'Lower Back'], { baseLb: 13, restSec: 90 }),
  makeLower('ex-assisted-nordic', 'Assisted Nordic Hamstring Machine', ['Nordic Machine', 'Counterweight Nordic'], 'machine', 'assisted_bodyweight', 'assisted_bw', ['hamstrings'], ['glute_max'], ['Hamstrings'], { restSec: 90, setupHint: 'Lower assistance weight = stronger!' }),

  // Calves & Tibialis
  makeLower('ex-standing-calf-machine', 'Standing Calf Raise Machine (HS-SC)', ['HS-SC', 'Standing Calf'], 'machine', 'pin_selectorized', 'bilateral_single', ['calves_gastroc'], ['calves_soleus'], ['Calves'], { mechanic: 'isolation', restSec: 60, setupHint: 'Shoulder pad notch; pause at bottom stretch' }),
  makeLower('ex-seated-calf-machine', 'Seated Calf Raise Machine (PL-CALF)', ['PL-CALF', 'Seated Calf'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['calves_soleus'], ['calves_gastroc'], ['Calves'], { mechanic: 'isolation', baseLb: 60, restSec: 60, setupHint: '60 lb base; knee pad height' }),
  makeLower('ex-horizontal-calf-machine', 'Horizontal / Incline Calf Press (HS-HC / PL-SHC)', ['HS-HC', 'PL-SHC', 'Calf Press'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['calves_gastroc'], ['calves_soleus'], ['Calves'], { mechanic: 'isolation', baseLb: 20, restSec: 60 }),
  makeLower('ex-tibialis-dorsi-machine', 'Tibia Dorsi-Flexion Machine (PL-TIB)', ['PL-TIB', 'Tibialis Machine', 'Tib Bar'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['tibialis'], [], ['Tibialis', 'Lower Leg'], { mechanic: 'isolation', baseLb: 3, restSec: 60 }),

  // Core Machines
  makeLower('ex-ab-crunch-machine-pin', 'Ab Crunch Machine (MTSAB / Pin)', ['MTSAB', 'Crunch Machine'], 'machine', 'pin_selectorized', 'bilateral_single', ['abs'], ['obliques_hip_flexors'], ['Abs'], { mechanic: 'isolation', restSec: 60 }),
  makeLower('ex-ab-crunch-machine-plate', 'Plate Ab / Oblique Crunch (PL-AB)', ['PL-AB'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['abs'], ['obliques_hip_flexors'], ['Abs'], { mechanic: 'isolation', baseLb: 25, restSec: 60 }),
  makeLower('ex-sliding-core-trainer', 'Incline Sliding Core Trainer', ['Core Slider Machine', 'Ab Coaster'], 'machine', 'plate_loaded_sled', 'plates_plus_base', ['abs'], ['obliques_hip_flexors'], ['Abs'], { mechanic: 'isolation', baseLb: 10, restSec: 60 }),
  makeLower('ex-rotary-torso-machine', 'Rotary Torso / Oblique Twist Machine', ['Rotary Torso', 'Twist Machine'], 'machine', 'pin_selectorized', 'unilateral', ['obliques_hip_flexors'], ['abs'], ['Obliques', 'Core'], { mechanic: 'isolation', restSec: 60, setupHint: 'Start-rotation pin; track L and R separately' }),
  makeLower('ex-gb-combo-twist', 'Ground Base Combo Twist (GB-CT)', ['GB-CT'], 'machine', 'plate_iso_lateral', 'unilateral', ['obliques_hip_flexors'], ['abs'], ['Obliques', 'Core'], { mechanic: 'isolation', baseLb: 8, restSec: 60 }),
  makeLower('ex-captains-chair-leg-raise', "Captain's Chair Leg Raise (BW-CDL)", ['BW-CDL', 'Hanging Knee Raise Station', 'Roman Chair Raise'], 'bodyweight', 'bodyweight', 'weighted_bw', ['abs', 'obliques_hip_flexors'], [], ['Abs', 'Core'], { mechanic: 'isolation', restSec: 60 }),
];
