import { db } from './database';
import type { AppSetting, EquipmentProfile, Exercise } from '../types/workout';
import {
  HOME_EXERCISES,
  SEED_EQUIPMENT_PROFILES,
  SEED_PRESETS,
} from './catalog/homeRoutine';
import { UPPER_MACHINE_EXERCISES } from './catalog/upperMachines';
import { LOWER_GLUTE_CORE_EXERCISES } from './catalog/lowerGluteCoreMachines';
import { CABLE_EXERCISES } from './catalog/cablesAttachments';
import { BARBELL_FREE_WEIGHT_EXERCISES } from './catalog/barbellsFreeWeights';
import { CARDIO_CONDITIONING_EXERCISES } from './catalog/cardioConditioning';

export const SEED_VERSION = 2;

export { SEED_PRESETS, SEED_EQUIPMENT_PROFILES };

export const SEED_EXERCISES: Exercise[] = [
  ...HOME_EXERCISES,
  ...UPPER_MACHINE_EXERCISES,
  ...LOWER_GLUTE_CORE_EXERCISES,
  ...CABLE_EXERCISES,
  ...BARBELL_FREE_WEIGHT_EXERCISES,
  ...CARDIO_CONDITIONING_EXERCISES,
];

export const DEFAULT_SETTINGS: AppSetting[] = [
  { key: 'defaultUnit', value: 'lb' },
  { key: 'restTimerSound', value: true },
  { key: 'restTimerVibration', value: true },
  { key: 'userBodyweightLb', value: 150 },
  { key: 'activeProfileId', value: 'profile-home' },
  { key: 'workoutsSinceBackup', value: 0 },
  { key: 'keepScreenAwake', value: false },
  { key: 'dismissedInstallBanner', value: false },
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
    'ex-chest-press-pin',
  ],
  'ex-standing-squeeze-press': ['ex-floor-press', 'ex-flat-bench-press', 'ex-pec-deck-machine'],
  'ex-single-arm-row': ['ex-seated-cable-row', 'ex-cable-lat-pulldown', 'ex-iso-low-row'],
  'ex-lateral-raises': ['ex-single-arm-cable-lateral-raise', 'ex-cable-wrist-cuff-lat-raise', 'ex-machine-lateral-raise-pin'],
  'ex-overhead-triceps-ext': ['ex-cable-triceps-pushdown', 'ex-cable-overhead-triceps-rope'],
};

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds and additively merges v2 catalog data on first run or version bump.
 * Never overwrites custom exercises or user edits to pinnedSetupNote / presets.
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      await db.transaction(
        'rw',
        [db.exercises, db.presets, db.appSettings, db.equipmentProfiles],
        async () => {
          const existingVersionRow = await db.appSettings.get('seedVersion');
          const existingVersion = Number(existingVersionRow?.value ?? 0);
          const exerciseCount = await db.exercises.count();
          const presetCount = await db.presets.count();
          const profileCount = await db.equipmentProfiles.count();

          if (exerciseCount === 0) {
            await db.exercises.bulkPut(SEED_EXERCISES);
          } else if (existingVersion < SEED_VERSION) {
            // Additive non-destructive merge: add new catalog items and enrich legacy v1 rows
            const existingMap = new Map(
              (await db.exercises.toArray()).map((e) => [e.id, e])
            );
            const toPut: Exercise[] = [];
            for (const seedEx of SEED_EXERCISES) {
              const prev = existingMap.get(seedEx.id);
              if (!prev) {
                toPut.push(seedEx);
              } else {
                toPut.push({
                  ...seedEx,
                  ...prev,
                  aliases: prev.aliases?.length ? prev.aliases : seedEx.aliases,
                  mechanism: seedEx.mechanism,
                  defaultLoadMode: seedEx.defaultLoadMode,
                  mechanicType: prev.mechanicType ?? seedEx.mechanicType,
                  primaryMuscles:
                    prev.primaryMuscles?.length
                      ? prev.primaryMuscles
                      : seedEx.primaryMuscles,
                  secondaryMuscles:
                    prev.secondaryMuscles?.length
                      ? prev.secondaryMuscles
                      : seedEx.secondaryMuscles,
                  defaultBaseWeightLb:
                    prev.defaultBaseWeightLb ?? seedEx.defaultBaseWeightLb,
                  defaultPulleyRatio:
                    prev.defaultPulleyRatio ?? seedEx.defaultPulleyRatio,
                  defaultAttachment:
                    prev.defaultAttachment ?? seedEx.defaultAttachment,
                  cardioProfile: prev.cardioProfile ?? seedEx.cardioProfile,
                  equivalentExerciseIds:
                    prev.equivalentExerciseIds?.length
                      ? prev.equivalentExerciseIds
                      : seedEx.equivalentExerciseIds,
                  pinnedSetupNote: prev.pinnedSetupNote ?? prev.setupHint ?? seedEx.pinnedSetupNote,
                });
              }
            }
            if (toPut.length > 0) await db.exercises.bulkPut(toPut);
          }

          if (presetCount === 0) {
            await db.presets.bulkPut(SEED_PRESETS);
          }

          if (profileCount === 0) {
            await db.equipmentProfiles.bulkPut(SEED_EQUIPMENT_PROFILES);
          }

          for (const setting of DEFAULT_SETTINGS) {
            if (setting.key === 'seedVersion') {
              await db.appSettings.put({ key: 'seedVersion', value: SEED_VERSION });
            } else {
              const exists = await db.appSettings.get(setting.key);
              if (!exists) {
                await db.appSettings.put(setting);
              }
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

export function resetSeedGuard(): void {
  seedPromise = null;
}

export function filterExercisesByQuery(
  exercises: Exercise[],
  rawQuery: string
): Exercise[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return exercises;
  return exercises.filter(
    (e) =>
      e.name.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      (e.mechanism?.toLowerCase().replace(/_/g, ' ').includes(q) ?? false) ||
      (e.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false) ||
      e.muscleGroups.some((m) => m.toLowerCase().includes(q)) ||
      (e.primaryMuscles?.some((m) => m.toLowerCase().replace(/_/g, ' ').includes(q)) ?? false) ||
      (e.pinnedSetupNote?.toLowerCase().includes(q) ?? false) ||
      (e.setupHint?.toLowerCase().includes(q) ?? false)
  );
}

export function getActiveEquipmentProfile(
  profiles: EquipmentProfile[],
  activeProfileId: string
): EquipmentProfile | undefined {
  return profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
}
