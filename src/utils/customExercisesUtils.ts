import {
  CustomExercise,
  CustomExerciseCategory,
  Exercise,
  MuscleGroup,
  RUNNING_TYPES,
  TrainingCycleCatalog,
  WorkoutLogEntry,
  normalizeMuscleGroup,
} from '../types/hyrox';
import { EXERCISE_CATALOG, CatalogExerciseItem } from '../data/exerciseCatalog';

export interface UnifiedCatalogItem extends CatalogExerciseItem {
  id: string;
  isCustom: boolean;
  customCategory: CustomExerciseCategory;
}

/**
 * Normalizes exercise name for case-insensitive, whitespace-insensitive comparison.
 */
export function normalizeExerciseName(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Cleans display name by trimming and collapsing redundant spaces without changing casing.
 */
export function cleanExerciseDisplayName(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ');
}

const BUILTIN_NAME_SET = new Set<string>(
  EXERCISE_CATALOG.map((item) => normalizeExerciseName(item.name)).filter(Boolean)
);

const RUNNING_TYPE_SET = new Set<string>(
  RUNNING_TYPES.map((rt) => normalizeExerciseName(rt))
);

/**
 * Checks whether an exercise name already exists in the built-in catalog.
 */
export function isBuiltInExerciseName(name: string): boolean {
  const norm = normalizeExerciseName(name);
  return norm.length > 0 && BUILTIN_NAME_SET.has(norm);
}

/**
 * Infers STRENGTH vs CARDIO category from an Exercise object.
 */
export function inferExerciseCategory(
  ex: Pick<Exercise, 'name' | 'category' | 'exerciseType' | 'targetDistance' | 'targetPace'>
): CustomExerciseCategory {
  if (
    ex.category === 'cardio' ||
    ex.exerciseType === 'RUNNING' ||
    ex.exerciseType === 'INTERVAL_CARDIO' ||
    RUNNING_TYPE_SET.has(normalizeExerciseName(ex.name))
  ) {
    return 'CARDIO';
  }
  return 'STRENGTH';
}

/**
 * Infers STRENGTH vs CARDIO category from a historical WorkoutLogEntry.
 */
export function inferLogCategory(log: WorkoutLogEntry): CustomExerciseCategory {
  if (
    log.activityType === 'RUNNING' ||
    log.activityType === 'CYCLING' ||
    RUNNING_TYPE_SET.has(normalizeExerciseName(log.exerciseName)) ||
    Boolean(
      log.actualPace ||
        log.targetPace ||
        (typeof log.distanceKm === 'number' && log.distanceKm > 0) ||
        (typeof log.targetDistance === 'number' && log.targetDistance > 0 && (log.weightKg || 0) === 0)
    )
  ) {
    return 'CARDIO';
  }
  return 'STRENGTH';
}

/**
 * Sanitizes an arbitrary customExercises array loaded from localStorage or Firestore.
 */
export function sanitizeCustomExercises(raw: unknown): CustomExercise[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CustomExercise[] = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<CustomExercise> | null;
    if (!item || typeof item.name !== 'string') continue;
    const displayName = cleanExerciseDisplayName(item.name);
    const norm = normalizeExerciseName(displayName);
    if (!norm || seen.has(norm) || BUILTIN_NAME_SET.has(norm)) continue;

    seen.add(norm);
    const category: CustomExerciseCategory =
      item.category === 'CARDIO' || (item.category as string)?.toUpperCase() === 'CARDIO'
        ? 'CARDIO'
        : 'STRENGTH';

    const muscleGroup: MuscleGroup | undefined =
      category === 'CARDIO'
        ? undefined
        : item.muscleGroup
        ? normalizeMuscleGroup(item.muscleGroup)
        : 'Klatka piersiowa';

    result.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `custom-ex-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      name: displayName,
      muscleGroup,
      category,
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt.trim()
          ? item.createdAt
          : new Date().toISOString(),
    });
  }

  return result;
}

/**
 * Creates a new CustomExercise entry if the given exercise does not yet exist
 * in either the built-in catalog or the user's customExercises list.
 * Returns null if it already exists or the name is empty.
 */
export function buildCustomExerciseIfMissing(
  exercise: Pick<Exercise, 'name' | 'muscleGroup' | 'category' | 'exerciseType' | 'targetDistance' | 'targetPace'>,
  existingCustomExercises: CustomExercise[]
): CustomExercise | null {
  const displayName = cleanExerciseDisplayName(exercise.name);
  const norm = normalizeExerciseName(displayName);
  if (!norm) return null;

  if (BUILTIN_NAME_SET.has(norm)) return null;

  const alreadyInCustom = (existingCustomExercises || []).some(
    (ce) => normalizeExerciseName(ce?.name) === norm
  );
  if (alreadyInCustom) return null;

  const category = inferExerciseCategory(exercise);
  const muscleGroup: MuscleGroup | undefined =
    category === 'CARDIO'
      ? undefined
      : exercise.muscleGroup
      ? normalizeMuscleGroup(exercise.muscleGroup)
      : 'Klatka piersiowa';

  return {
    id: `custom-ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: displayName,
    muscleGroup,
    category,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Non-invasive migration helper:
 * Read-only scan across all training cycles, weeks, workout days, and historical workout logs.
 * Extracts every unique exercise not yet present in the built-in catalog or existingCustomExercises.
 * Never mutates cycles, weeks, plans, or logs.
 */
export function extractMissingCustomExercises(
  cycles: TrainingCycleCatalog[],
  logs: WorkoutLogEntry[],
  existingCustomExercises: CustomExercise[]
): CustomExercise[] {
  const knownNames = new Set<string>(BUILTIN_NAME_SET);
  (existingCustomExercises || []).forEach((ce) => {
    const norm = normalizeExerciseName(ce?.name);
    if (norm) knownNames.add(norm);
  });

  const discovered: CustomExercise[] = [];
  const baseTs = Date.now();
  const createdAtIso = new Date(baseTs).toISOString();
  let counter = 0;

  const tryAdd = (
    rawName: string | undefined,
    category: CustomExerciseCategory,
    rawMuscleGroup?: string | null
  ) => {
    const displayName = cleanExerciseDisplayName(rawName);
    const norm = normalizeExerciseName(displayName);
    if (!norm || knownNames.has(norm)) return;

    knownNames.add(norm);
    counter += 1;
    discovered.push({
      id: `custom-ex-mig-${baseTs}-${counter}-${Math.random().toString(36).slice(2, 5)}`,
      name: displayName,
      muscleGroup:
        category === 'CARDIO'
          ? undefined
          : rawMuscleGroup
          ? normalizeMuscleGroup(rawMuscleGroup)
          : 'Klatka piersiowa',
      category,
      createdAt: createdAtIso,
    });
  };

  // 1. Scan all cycles -> weeksPlansMap -> days -> exercises (richer metadata first)
  if (Array.isArray(cycles)) {
    for (const cycle of cycles) {
      if (!cycle || !cycle.weeksPlansMap || typeof cycle.weeksPlansMap !== 'object') continue;
      const weekArrays = Object.values(cycle.weeksPlansMap);
      for (const days of weekArrays) {
        if (!Array.isArray(days)) continue;
        for (const day of days) {
          if (!day || !Array.isArray(day.exercises)) continue;
          for (const ex of day.exercises) {
            if (!ex || !ex.name) continue;
            const cat = inferExerciseCategory(ex);
            tryAdd(ex.name, cat, ex.muscleGroup);
          }
        }
      }
    }
  }

  // 2. Scan all historical workout logs (catches legacy/deleted exercises from history)
  if (Array.isArray(logs)) {
    for (const log of logs) {
      if (!log || !log.exerciseName) continue;
      const cat = inferLogCategory(log);
      tryAdd(log.exerciseName, cat, log.muscleGroup);
    }
  }

  return discovered;
}

/**
 * Merges the built-in EXERCISE_CATALOG with the user's customExercises into one unified list.
 * Custom exercises are flagged with `isCustom: true` and deduplicated against built-in items.
 */
export function getUnifiedExerciseCatalog(
  customExercises: CustomExercise[] = []
): UnifiedCatalogItem[] {
  const seen = new Set<string>();
  const unified: UnifiedCatalogItem[] = [];

  EXERCISE_CATALOG.forEach((item, idx) => {
    const norm = normalizeExerciseName(item.name);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);

    const isCardio =
      item.category === 'cardio' || RUNNING_TYPE_SET.has(norm);

    unified.push({
      ...item,
      id: `builtin-${idx}-${norm.replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
      category: isCardio ? 'cardio' : 'strength',
      customCategory: isCardio ? 'CARDIO' : 'STRENGTH',
      isCustom: false,
    });
  });

  (customExercises || []).forEach((ce) => {
    const displayName = cleanExerciseDisplayName(ce?.name);
    const norm = normalizeExerciseName(displayName);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);

    const isCardio = ce.category === 'CARDIO';
    unified.push({
      id: ce.id,
      name: displayName,
      category: isCardio ? 'cardio' : 'strength',
      customCategory: isCardio ? 'CARDIO' : 'STRENGTH',
      muscleGroup: isCardio
        ? undefined
        : ce.muscleGroup
        ? normalizeMuscleGroup(ce.muscleGroup)
        : 'Klatka piersiowa',
      defaultSets: isCardio ? 1 : 3,
      defaultReps: isCardio ? '1' : '8-10',
      defaultWeight: 0,
      defaultRIR: 2,
      defaultRPE: 8,
      restSeconds: isCardio ? 60 : 90,
      hyroxRelevance: isCardio ? 'Własne ćwiczenie cardio / biegowe.' : 'Własne ćwiczenie z bazy użytkownika.',
      techniqueNotes: '',
      distance: isCardio ? 800 : undefined,
      distanceUnit: isCardio ? 'm' : undefined,
      pace: isCardio ? '4:30' : undefined,
      targetHr: isCardio ? 160 : undefined,
      isCustom: true,
    });
  });

  return unified;
}
