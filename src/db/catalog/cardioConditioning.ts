import type { CardioProfile, Exercise, LoadTrackingMode, MuscleId } from '../../types/workout';

function makeCardio(
  id: string,
  name: string,
  aliases: string[],
  cardioProfile: CardioProfile,
  setupHint: string,
  options: {
    loadMode?: LoadTrackingMode;
    mechanism?: 'cardio_console' | 'loaded_conditioning';
    primary?: MuscleId[];
    cues?: string[];
  } = {}
): Exercise {
  return {
    id,
    name,
    aliases,
    category: 'cardio',
    mechanism: options.mechanism ?? 'cardio_console',
    cardioProfile,
    isCardio: true,
    muscleGroups: ['Cardio', 'Conditioning'],
    primaryMuscles: options.primary ?? [],
    secondaryMuscles: [],
    loadMode: options.loadMode ?? 'bilateral_single',
    defaultLoadMode: options.loadMode ?? 'bilateral_single',
    mechanicType: 'conditioning',
    defaultRestSec: 0,
    setupHint,
    pinnedSetupNote: setupHint,
    formCues: options.cues ?? [
      'Maintain tall posture and steady breathing rhythm.',
      'Track console-specific metrics so PRs stay accurate across brands.',
    ],
  };
}

export const CARDIO_CONDITIONING_EXERCISES: Exercise[] = [
  // Preserving v1 Treadmill ID
  makeCardio('ex-treadmill', 'Treadmill', ['Run', 'Incline Walk', 'Symbio Runner'], 'treadmill', 'Tracks Duration, Distance, Speed ↔ Pace, and Incline (%)', {
    cues: [
      'Maintain tall posture without leaning heavily on the side handrails.',
      'Match incline and speed to your target heart-rate zone.',
    ],
  }),
  makeCardio('ex-curved-treadmill', 'Curved Non-Motorized Treadmill (Woodway / AirRunner)', ['Woodway Curve', 'Assault AirRunner', 'HD Tread'], 'treadmill', 'Self-powered curved belt; tracks Duration, Distance, Speed/Pace'),

  // Stepmills
  makeCardio('ex-stairmaster-gauntlet', 'StairMaster Gauntlet / SM5 Stepmill', ['StairMaster', 'Stepmill', 'SM5', 'SM916'], 'stepmill', '8" steps, Levels 1–20 (24–162 SPM)'),
  makeCardio('ex-matrix-climbmill', 'Matrix ClimbMill', ['ClimbMill', 'Matrix Stairs'], 'stepmill', 'Separate from StairMaster so level/SPM PRs stay accurate'),
  makeCardio('ex-lifefitness-powermill', 'Life Fitness PowerMill', ['PowerMill'], 'stepmill', '26 speed modes'),

  // Concept2 Ergometers (cubic PM5 solver!)
  makeCardio('ex-concept2-rowerg', 'Concept2 RowErg (PM5)', ['Rowing Machine', 'Rower', 'RowErg', 'C2 Row'], 'erg_row_ski', 'PM5 cubic solver: Enter any 2 of Time, Meters, /500m Split or Watts'),
  makeCardio('ex-concept2-skierg', 'Concept2 SkiErg (PM5)', ['SkiErg', 'Ski Machine', 'C2 Ski'], 'erg_row_ski', 'PM5 cubic solver: /500m Split ↔ Watts'),
  makeCardio('ex-rogue-echo-row', 'Rogue Echo Rower', ['Echo Row'], 'erg_row_ski', '/500m Split ↔ Watts, Stroke Rate (SPM), Damper'),
  makeCardio('ex-concept2-bikeerg', 'Concept2 BikeErg (PM5)', ['BikeErg', 'C2 Bike'], 'erg_bike', 'PM5 cubic solver uses /1000m split directly (2:00/1000m = 203 W)'),

  // Air Bikes (kept separate so sprint calorie PRs stay valid!)
  makeCardio('ex-assault-airbike', 'Assault AirBike Classic', ['Assault Bike', 'AirBike'], 'air_bike', '60 RPM ≈ 288 W (11.6 cal/min); separate from Echo Bike PRs'),
  makeCardio('ex-rogue-echo-bike', 'Rogue Echo Bike', ['Echo Bike'], 'air_bike', '60 RPM ≈ 243 W (12.2 cal/min); separate from Assault Bike PRs'),
  makeCardio('ex-hd-air-bike', 'Hammer Strength HD Air Bike', ['HD Air Bike'], 'air_bike', 'Tracks Duration, Calories, Avg Watts & RPM'),

  // Stationary Cycles
  makeCardio('ex-spin-cycle', 'Spin / Indoor Power Cycle (Stages / Peloton / ICG)', ['Spin Bike', 'Peloton', 'Stages SC2'], 'stationary_cycle', 'Tracks Duration, Avg Watts, Cadence (RPM), Resistance Level'),
  makeCardio('ex-upright-bike', 'Upright Stationary Bike', ['Upright Bike'], 'stationary_cycle', 'Tracks Duration, Distance, Resistance Level & RPM'),
  makeCardio('ex-recumbent-bike', 'Recumbent Bike', ['Recumbent'], 'stationary_cycle', 'Tracks Duration, Distance, Resistance Level & RPM'),

  // Elliptical / Arc / AMT
  makeCardio('ex-elliptical', 'Elliptical Cross-Trainer', ['Elliptical'], 'elliptical_arc', '16"–24" stride; Duration, Resistance Level (1–32), Incline (%)'),
  makeCardio('ex-cybex-arc-trainer', 'Cybex Arc Trainer', ['Arc Trainer'], 'elliptical_arc', 'Dual Resistance + Incline level'),
  makeCardio('ex-precor-amt', 'Precor AMT (Adaptive Motion Trainer)', ['AMT'], 'elliptical_arc', '0"–36" dynamic stride height'),
  makeCardio('ex-hd-sparc', 'Cybex / HS HD SPARC Trainer', ['SPARC'], 'elliptical_arc', 'High-intensity incline trainer'),

  // Vertical Climbers
  makeCardio('ex-versaclimber', 'VersaClimber', ['Vertical Climber'], 'vertical_climber', 'Duration, Vertical Distance (ft/m), Climb Rate'),
  makeCardio('ex-jacobs-ladder', 'Jacobs Ladder', ['Ladder Climber'], 'vertical_climber', 'Duration, Vertical Feet, Avg Pace'),

  // Loaded Conditioning
  makeCardio('ex-sled-push', 'Prowler / Turf Sled Push (MX-SLED)', ['Sled Push', 'Prowler'], 'loaded_conditioning', 'Weight + Distance/Duration', { mechanism: 'loaded_conditioning', primary: ['quads', 'glute_max'] }),
  makeCardio('ex-sled-pull', 'Backward / Rope Sled Pull', ['Sled Pull', 'Sled Drag'], 'loaded_conditioning', 'Weight + Distance/Duration', { mechanism: 'loaded_conditioning', primary: ['quads', 'hamstrings', 'lats'] }),
  makeCardio('ex-farmers-carry', "Farmer's Walk Carry (Handles)", ['Farmers Walk', 'Loaded Carry'], 'loaded_conditioning', 'Per-hand weight + Distance/Duration', { mechanism: 'loaded_conditioning', loadMode: 'bilateral_pair', primary: ['brachialis_forearms', 'upper_traps'] }),
  makeCardio('ex-yoke-walk', 'Yoke Walk', ['Yoke Carry'], 'loaded_conditioning', 'Total load + Distance/Duration', { mechanism: 'loaded_conditioning', primary: ['upper_traps', 'quads', 'abs'] }),
  makeCardio('ex-battle-ropes', 'Battle Ropes', ['Ropes'], 'loaded_conditioning', 'Duration / Rounds / Rest', { mechanism: 'loaded_conditioning', primary: ['front_delts', 'abs'] }),
  makeCardio('ex-jump-rope', 'Jump Rope', ['Skipping Rope'], 'loaded_conditioning', 'Duration / Rounds / Reps', { mechanism: 'loaded_conditioning', primary: ['calves_gastroc'] }),
];
