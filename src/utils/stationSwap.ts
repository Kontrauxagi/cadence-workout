import type { Exercise } from '../types/workout';

export interface StationSwapResult {
  exercise: Exercise;
  isAlternativeEquipment: boolean;
  matchScore: number;
  sharedMuscles: string[];
}

/**
 * Finds beginner-friendly "Station Taken" substitutes matching the current exercise's
 * primary muscles, prioritizing alternative equipment categories (e.g., Hip Thrust Machine ->
 * Smith Machine Hip Thrust, Barbell Hip Thrust, Bodyweight Glute Bridge, Cable Pull-Through).
 */
export function findStationTakenSubstitutes(
  currentExercise: Exercise | null,
  allExercises: Exercise[],
  limit = 16
): StationSwapResult[] {
  if (!currentExercise) return [];

  const curPrimary = new Set(currentExercise.primaryMuscles ?? []);
  const curGroups = new Set(
    currentExercise.muscleGroups.map((m) => m.toLowerCase().trim())
  );
  const curEquiv = new Set(currentExercise.equivalentExerciseIds ?? []);

  const candidates: StationSwapResult[] = [];

  for (const ex of allExercises) {
    if (ex.isArchived || ex.id === currentExercise.id) continue;
    if (ex.isCardio !== currentExercise.isCardio && !currentExercise.isCardio) {
      continue;
    }

    const sharedPrimary = (ex.primaryMuscles ?? []).filter((m) =>
      curPrimary.has(m)
    );
    const sharedGroups = ex.muscleGroups.filter((m) =>
      curGroups.has(m.toLowerCase().trim())
    );

    if (
      sharedPrimary.length === 0 &&
      sharedGroups.length === 0 &&
      !curEquiv.has(ex.id)
    ) {
      continue;
    }

    const isAlternativeEquipment = ex.category !== currentExercise.category;
    let score = 0;

    // Strong signal for exact shared primary muscles
    score += sharedPrimary.length * 10;
    // Slight bonus when primaryMuscle[0] matches verbatim
    if (
      curPrimary.size > 0 &&
      ex.primaryMuscles?.[0] &&
      currentExercise.primaryMuscles?.[0] === ex.primaryMuscles[0]
    ) {
      score += 6;
    }
    // Strong bonus for alternative equipment category when the machine is taken!
    if (isAlternativeEquipment) score += 18;
    // Bonus for curated equivalent substitutes
    if (curEquiv.has(ex.id)) score += 14;
    // Overlap on friendly muscleGroups labels
    score += sharedGroups.length * 3;

    // Bonus for matching key movement word (e.g., "hip thrust", "row", "press", "curl", "squat")
    const movementKeywords = ['hip thrust', 'glute bridge', 'press', 'row', 'curl', 'fly', 'squat', 'pulldown', 'raise', 'extension', 'rdl', 'deadlift'];
    const curLower = currentExercise.name.toLowerCase();
    const exLower = ex.name.toLowerCase();
    for (const kw of movementKeywords) {
      if (curLower.includes(kw) && exLower.includes(kw)) {
        score += 10;
        break;
      }
    }

    candidates.push({
      exercise: ex,
      isAlternativeEquipment,
      matchScore: score,
      sharedMuscles:
        sharedPrimary.length > 0
          ? sharedPrimary.map((m) => m.replace(/_/g, ' '))
          : sharedGroups,
    });
  }

  return candidates
    .sort((a, b) => b.matchScore - a.matchScore || a.exercise.name.localeCompare(b.exercise.name))
    .slice(0, limit);
}
