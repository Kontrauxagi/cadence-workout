import { db } from './database';
import type { AppSetting, Exercise, WorkoutPreset } from '../types/workout';

export const SEED_VERSION = 1;

export const SEED_EXERCISES: Exercise[] = [
  // === Day A Home Dumbbell Exercises ===
  {
    id: 'ex-standing-bicep-curls',
    name: 'Standing Bicep Curls (Supinated)',
    category: 'dumbbell',
    muscleGroups: ['Biceps', 'Forearms'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Standing on floor',
    formCues: [
      "Pin elbows tight to your ribs; don't let them swing forward.",
      'Lift with palms facing up (supinated); squeeze at the top.',
      'Take 3 seconds to lower all the way down.',
    ],
  },
  {
    id: 'ex-overhead-triceps-ext',
    name: 'Two-Hand Overhead Triceps Extension',
    category: 'dumbbell',
    muscleGroups: ['Triceps'],
    loadMode: 'bilateral_single',
    defaultRestSec: 75,
    setupHint: 'Standing or seated on bed (one dumbbell held with both hands)',
    formCues: [
      'Grip one dumbbell overhead with both hands securely.',
      'Keep elbows pointing forward and close to your ears.',
      'Lower slowly behind your head for a full stretch, then press straight up.',
      'Keep ribs down and torso tall (no leaning back); drive up smoothly without locking out violently.',
    ],
  },
  {
    id: 'ex-seated-shoulder-press',
    name: 'Seated Shoulder Press',
    category: 'dumbbell',
    muscleGroups: ['Shoulders', 'Triceps'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Seated on bed (tall posture)',
    formCues: [
      'Sit tall, brace your core, and avoid arching your lower back.',
      'Press slightly in front of your face, not straight behind your head.',
      'Lower under control until dumbbells reach ear/chin level.',
    ],
  },
  {
    id: 'ex-hammer-curls',
    name: 'Hammer Curls',
    category: 'dumbbell',
    muscleGroups: ['Biceps', 'Forearms'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Standing on floor',
    formCues: [
      'Keep palms facing each other (neutral grip) the entire rep.',
      'No torso rocking—keep shoulders relaxed and down.',
      'Lower slowly with full control to hit forearms and outer arm.',
    ],
  },
  {
    id: 'ex-lateral-raises',
    name: 'Lateral Raises',
    category: 'dumbbell',
    muscleGroups: ['Side Delts', 'Shoulders'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Standing on floor',
    formCues: [
      'Keep a slight, fixed bend in your elbows.',
      'Lead with your elbows and lift arms out to the sides just to shoulder height.',
      'Pause 1 second at the top; lower slowly without dropping.',
    ],
  },

  // === Day B Home Dumbbell Exercises ===
  {
    id: 'ex-single-arm-row',
    name: 'Single-Arm Bent-Over Row',
    category: 'dumbbell',
    muscleGroups: ['Back', 'Lats', 'Biceps'],
    loadMode: 'unilateral',
    defaultRestSec: 75,
    setupHint: 'One hand braced flat on bed',
    formCues: [
      'Keep your back flat and hips hinged; free hand braced flat on bed.',
      'Pull the elbow back along the ribcage toward your hip (not straight up to shoulder).',
      'Squeeze your shoulder blade at the top for 1 second, then lower slowly.',
    ],
  },
  {
    id: 'ex-floor-press',
    name: 'Floor Press',
    category: 'dumbbell',
    muscleGroups: ['Chest', 'Triceps', 'Front Delts'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Lying on floor, knees bent',
    formCues: [
      'Plant feet flat on the floor; tuck elbows about 45 degrees from ribs.',
      'Lower until upper arms gently touch the floor—pause briefly, no bouncing.',
      'Press straight up over your chest and squeeze at lockout.',
    ],
  },
  {
    id: 'ex-rear-delt-flyes',
    name: 'Rear Delt Flyes',
    category: 'dumbbell',
    muscleGroups: ['Rear Delts', 'Upper Back'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Seated on bed, hinged forward',
    formCues: [
      'Hinge deeper from the hips (chest closer to thighs) with a flat, neutral back and neutral neck.',
      'Raise dumbbells out to the sides with a soft elbow bend.',
      'Pause 0.5s to squeeze the backs of your shoulders at the top without shrugging.',
    ],
  },
  {
    id: 'ex-zottman-curls',
    name: 'Zottman Curls',
    category: 'dumbbell',
    muscleGroups: ['Biceps', 'Forearms'],
    loadMode: 'bilateral_pair',
    defaultRestSec: 75,
    setupHint: 'Standing on floor',
    formCues: [
      'Curl up with palms facing up, keeping elbows pinned at your sides.',
      'At the top, rotate your palms to face down.',
      'Lower slowly (3 seconds) with palms down to work forearms.',
    ],
  },

  // === Home Swap & Commercial Gym Equipment Catalog ===
  {
    id: 'ex-standing-squeeze-press',
    name: 'Standing Squeeze Press (Crush/Hex Press)',
    category: 'dumbbell',
    muscleGroups: ['Chest', 'Triceps'],
    loadMode: 'bilateral_single',
    defaultRestSec: 75,
    setupHint: 'Standing tall, single dumbbell pressed between palms at mid-chest',
    formCues: [
      'Crush dumbbell inward at mid-chest, shoulders down, press straight out, slow 3-second return.',
      'Keep ribcage stacked over hips without leaning backward.',
    ],
  },
  {
    id: 'ex-flat-bench-press',
    name: 'Flat Bench Press',
    category: 'bench',
    muscleGroups: ['Chest', 'Triceps', 'Front Delts'],
    loadMode: 'bilateral_single',
    defaultRestSec: 120,
    setupHint: 'Eyes under bar, feet planted, shoulder blades retracted',
    formCues: [
      'Retract and depress shoulder blades into the bench pad.',
      'Lower smoothly to mid-chest with elbows tucked roughly 45 degrees.',
      'Drive feet into the floor and press back slightly toward the rack.',
    ],
  },
  {
    id: 'ex-decline-bench-press',
    name: 'Decline Bench Press',
    category: 'bench',
    muscleGroups: ['Lower Chest', 'Triceps'],
    loadMode: 'bilateral_single',
    defaultRestSec: 120,
    setupHint: 'Lock shins securely under pads; record bench notch',
    formCues: [
      'Keep shoulder blades pinned and wrists stacked directly over elbows.',
      'Touch lower sternum under control, then press straight up.',
    ],
  },
  {
    id: 'ex-smith-machine-press',
    name: 'Smith Machine Press',
    category: 'smith',
    muscleGroups: ['Chest', 'Shoulders', 'Triceps'],
    loadMode: 'bilateral_single',
    defaultRestSec: 90,
    setupHint: 'Record bench angle notch & safety stop peg',
    formCues: [
      'Align bench so bar touches lower chest (flat) or upper chest (incline).',
      'Set safety stops just below chest touch point before loading.',
    ],
  },
  {
    id: 'ex-smith-machine-squat',
    name: 'Smith Machine Squat',
    category: 'smith',
    muscleGroups: ['Quads', 'Glutes'],
    loadMode: 'bilateral_single',
    defaultRestSec: 120,
    setupHint: 'Feet slightly forward of bar; set safety catches',
    formCues: [
      'Brace core before unlatching; track knees over mid-foot.',
      'Control descent to full comfortable depth and drive evenly through whole foot.',
    ],
  },
  {
    id: 'ex-hip-thrust-machine',
    name: 'Hip Thrust Machine',
    category: 'machine',
    muscleGroups: ['Glutes', 'Hamstrings'],
    loadMode: 'bilateral_single',
    defaultRestSec: 90,
    setupHint: 'Record belt/pad notch & footplate position',
    formCues: [
      'Keep chin tucked and ribs down throughout the thrust.',
      'Drive through heels to full hip extension and pause 1 second at top.',
    ],
  },
  {
    id: 'ex-hack-squat-machine',
    name: 'Hack Squat Machine',
    category: 'machine',
    muscleGroups: ['Quads', 'Glutes'],
    loadMode: 'bilateral_single',
    defaultRestSec: 120,
    setupHint: 'Record sled stopper & foot placement on plate',
    formCues: [
      'Keep lower back and hips pressed firmly into the back pad.',
      'Lower slowly for full knee flexion, then drive straight through mid-foot.',
    ],
  },
  {
    id: 'ex-pendulum-squat',
    name: 'Pendulum Squat',
    category: 'machine',
    muscleGroups: ['Quads', 'Glutes'],
    loadMode: 'bilateral_single',
    defaultRestSec: 120,
    setupHint: 'Record counterbalance weight & depth pin setting',
    formCues: [
      'Keep heels glued to the platform and torso anchored against shoulder pads.',
      'Sink slowly to the bottom pin with control, then drive smoothly out of the hole.',
    ],
  },
  {
    id: 'ex-cable-triceps-pushdown',
    name: 'Cable Triceps Pushdown',
    category: 'cable',
    muscleGroups: ['Triceps'],
    loadMode: 'bilateral_single',
    defaultRestSec: 75,
    setupHint: 'Record stack pin, pulley height & attachment (rope/bar)',
    formCues: [
      'Lock upper arms at your sides and hinge only at the elbows.',
      'Extend fully at the bottom with a 1-second squeeze, then return slowly.',
    ],
  },
  {
    id: 'ex-cable-lat-pulldown',
    name: 'Cable Lat Pulldown',
    category: 'cable',
    muscleGroups: ['Back', 'Lats'],
    loadMode: 'bilateral_single',
    defaultRestSec: 90,
    setupHint: 'Record thigh pad notch & attachment bar',
    formCues: [
      'Depress shoulders first, then pull elbows down toward your sides.',
      'Bring bar to upper chest with a slight lean back; control the stretch up.',
    ],
  },
  {
    id: 'ex-seated-cable-row',
    name: 'Seated Cable Row',
    category: 'cable',
    muscleGroups: ['Mid-Back', 'Lats'],
    loadMode: 'bilateral_single',
    defaultRestSec: 90,
    setupHint: 'Record handle attachment & footplate stance',
    formCues: [
      'Sit tall with chest proud; avoid swinging your torso backward.',
      'Pull handle toward lower ribs and squeeze shoulder blades together.',
    ],
  },
  {
    id: 'ex-single-arm-cable-lateral-raise',
    name: 'Single-Arm Cable Lateral Raise',
    category: 'cable',
    muscleGroups: ['Side Delts'],
    loadMode: 'unilateral',
    defaultRestSec: 60,
    setupHint: 'Pulley at hip/wrist height with D-handle',
    formCues: [
      'Brace free hand on cable tower and sweep arm out in the scapular plane.',
      'Stop at shoulder height and lower slowly against cable tension.',
    ],
  },
  {
    id: 'ex-leg-extension-machine',
    name: 'Leg Extension Machine',
    category: 'machine',
    muscleGroups: ['Quads'],
    loadMode: 'bilateral_single',
    defaultRestSec: 75,
    setupHint: 'Record backrest notch, ankle roller & range pin',
    formCues: [
      'Align knee joint with the machine pivot axis.',
      'Hold handles firmly to keep hips down; pause 1 second at full extension.',
    ],
  },
  {
    id: 'ex-leg-curl-machine',
    name: 'Seated / Lying Leg Curl Machine',
    category: 'machine',
    muscleGroups: ['Hamstrings'],
    loadMode: 'bilateral_single',
    defaultRestSec: 75,
    setupHint: 'Record thigh pad, ankle pad & start pin',
    formCues: [
      'Lock thighs securely so hips stay still during each rep.',
      'Pull heels smoothly toward glutes and take 2–3 seconds to return.',
    ],
  },
  {
    id: 'ex-treadmill',
    name: 'Treadmill',
    category: 'cardio',
    muscleGroups: ['Cardio', 'Lower Body'],
    loadMode: 'bilateral_single',
    defaultRestSec: 0,
    isCardio: true,
    setupHint: 'Tracks Duration (min), Speed, Incline (%), and Distance',
    formCues: [
      'Maintain tall posture without leaning heavily on the side handrails.',
      'Match incline and speed to your target heart-rate zone.',
    ],
  },
];

const NOW_ISO = new Date().toISOString();

export const SEED_PRESETS: WorkoutPreset[] = [
  {
    id: 'preset-day-a',
    code: 'A',
    name: 'Day A — Arms & Shoulders',
    subtitle: 'Home dumbbell upper routine • 75s rest',
    location: 'home',
    updatedAt: NOW_ISO,
    items: [
      {
        id: 'day-a-1',
        exerciseId: 'ex-standing-bicep-curls',
        targetSets: 3,
        targetRepRange: '10-15',
        defaultWeight: 10,
        unit: 'lb',
        restSec: 75,
      },
      {
        id: 'day-a-2',
        exerciseId: 'ex-overhead-triceps-ext',
        targetSets: 3,
        targetRepRange: '12-15',
        defaultWeight: 10,
        unit: 'lb',
        restSec: 75,
        notes: 'Single 10 lb dumbbell held with both hands',
      },
      {
        id: 'day-a-3',
        exerciseId: 'ex-seated-shoulder-press',
        targetSets: 3,
        targetRepRange: '8-12',
        defaultWeight: 8,
        unit: 'lb',
        restSec: 75,
      },
      {
        id: 'day-a-4',
        exerciseId: 'ex-hammer-curls',
        targetSets: 2,
        targetRepRange: '12-15',
        defaultWeight: 10,
        unit: 'lb',
        restSec: 75,
      },
      {
        id: 'day-a-5',
        exerciseId: 'ex-lateral-raises',
        targetSets: 2,
        targetRepRange: '12-15',
        defaultWeight: 3,
        unit: 'lb',
        restSec: 75,
        notes: '3 lb or 5 lb pair',
      },
    ],
  },
  {
    id: 'preset-day-b',
    code: 'B',
    name: 'Day B — Back, Chest & Recovery Arms',
    subtitle: 'Home dumbbell upper routine • 75s rest',
    location: 'home',
    updatedAt: NOW_ISO,
    items: [
      {
        id: 'day-b-1',
        exerciseId: 'ex-single-arm-row',
        targetSets: 3,
        targetRepRange: '10-12',
        defaultWeight: 30,
        unit: 'lb',
        restSec: 75,
        notes: '10 lb or 30 lb (per side)',
      },
      {
        id: 'day-b-2',
        exerciseId: 'ex-floor-press',
        targetSets: 3,
        targetRepRange: '12-15',
        defaultWeight: 10,
        unit: 'lb',
        restSec: 75,
        notes: 'Quick-swap suggestion: Standing Squeeze Press',
      },
      {
        id: 'day-b-3',
        exerciseId: 'ex-rear-delt-flyes',
        targetSets: 3,
        targetRepRange: '12-15',
        defaultWeight: 3,
        unit: 'lb',
        restSec: 75,
        notes: '3 lb or 5 lb pair',
      },
      {
        id: 'day-b-4',
        exerciseId: 'ex-zottman-curls',
        targetSets: 2,
        targetRepRange: '10-12',
        defaultWeight: 5,
        unit: 'lb',
        restSec: 75,
        notes: '5-8 lb pair; ease up if elbows twinge',
      },
      {
        id: 'day-b-5',
        exerciseId: 'ex-overhead-triceps-ext',
        targetSets: 2,
        targetRepRange: '12-15',
        defaultWeight: 10,
        unit: 'lb',
        restSec: 75,
        notes: 'Seated on bed — keep ribs down and torso tall',
      },
    ],
  },
];

export const DEFAULT_SETTINGS: AppSetting[] = [
  { key: 'defaultUnit', value: 'lb' },
  { key: 'restTimerSound', value: true },
  { key: 'restTimerVibration', value: true },
  { key: 'seedVersion', value: SEED_VERSION },
];

/**
 * Suggested quick-swaps displayed first in the Swap Exercise modal.
 */
export const QUICK_SWAP_MAP: Record<string, string[]> = {
  'ex-floor-press': [
    'ex-standing-squeeze-press',
    'ex-flat-bench-press',
    'ex-decline-bench-press',
  ],
  'ex-standing-squeeze-press': ['ex-floor-press', 'ex-flat-bench-press'],
  'ex-single-arm-row': ['ex-seated-cable-row', 'ex-cable-lat-pulldown'],
  'ex-lateral-raises': ['ex-single-arm-cable-lateral-raise'],
  'ex-overhead-triceps-ext': ['ex-cable-triceps-pushdown'],
};

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds IndexedDB on first run (safe under React StrictMode double-mount).
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      await db.transaction(
        'rw',
        [db.exercises, db.presets, db.appSettings],
        async () => {
          const existingSeed = await db.appSettings.get('seedVersion');
          const exerciseCount = await db.exercises.count();
          const presetCount = await db.presets.count();

          if (!existingSeed || exerciseCount === 0) {
            await db.exercises.bulkPut(SEED_EXERCISES);
          }
          if (!existingSeed || presetCount === 0) {
            await db.presets.bulkPut(SEED_PRESETS);
          }
          for (const setting of DEFAULT_SETTINGS) {
            const exists = await db.appSettings.get(setting.key);
            if (!exists) {
              await db.appSettings.put(setting);
            }
          }
        }
      );
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

/**
 * Resets the singleton promise (used after JSON backup import clears tables).
 */
export function resetSeedGuard(): void {
  seedPromise = null;
}
