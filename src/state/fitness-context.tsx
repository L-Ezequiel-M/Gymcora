import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type {
  ActiveWorkout,
  BodyMetric,
  Exercise,
  HistoryEntry,
  SessionExercise,
  TrainingCategory,
  TrainingSet,
} from '@/types';
import { usePalette } from '@/hooks/use-palette';
import { usePreferences } from '@/state/preferences-context';
import { isValidPastOrToday } from '@/utils/dates';

const STORAGE_KEY = 'entrena.local-data.v1';
const STORAGE_VERSION = 1;

type SavedData = {
  version: number;
  categories: TrainingCategory[];
  exercises: Exercise[];
  activeWorkout: ActiveWorkout | null;
  selectedExerciseId: string | null;
  editingSessionId: string | null;
  history: HistoryEntry[];
  metrics: BodyMetric[];
};

type FitnessState = {
  ready: boolean;
  saveError: string | null;
  categories: TrainingCategory[];
  exercises: Exercise[];
  activeWorkout: ActiveWorkout | null;
  selectedExerciseId: string | null;
  editingSessionId: string | null;
  history: HistoryEntry[];
  metrics: BodyMetric[];
  preferenceSaveError: string | null;
  themePreference: 'system' | 'light' | 'dark';
  colorPalette: 'ocean' | 'violet' | 'green' | 'orange' | 'turquoise';
  weightUnit: 'kg' | 'lb';
  weightIncrement: number;
  repsIncrement: number;
  showRestTimer: boolean;
  setThemePreference: (value: 'system' | 'light' | 'dark') => void;
  setColorPalette: (value: 'ocean' | 'violet' | 'green' | 'orange' | 'turquoise') => void;
  setWeightUnit: (value: 'kg' | 'lb') => void;
  setWeightIncrement: (value: number) => void;
  setRepsIncrement: (value: number) => void;
  setShowRestTimer: (value: boolean) => void;
  createCategory: (name: string) => string | null;
  renameCategory: (categoryId: string, name: string) => void;
  deleteCategory: (categoryId: string) => void;
  updateCategoryNotes: (categoryId: string, notes: string) => void;
  updateExerciseGoal: (categoryId: string, exerciseId: string, goal: Partial<{ sets: string; reps: string; notes: string }>) => void;
  moveCategory: (categoryId: string, direction: -1 | 1) => void;
  addExerciseToCategory: (categoryId: string, exerciseId: string) => void;
  createExercise: (name: string, categoryId?: string) => string | null;
  renameExercise: (exerciseId: string, name: string) => void;
  deleteExercise: (exerciseId: string) => void;
  removeExerciseFromCategory: (categoryId: string, exerciseId: string) => void;
  moveCategoryExercise: (categoryId: string, exerciseId: string, direction: -1 | 1) => void;
  startWorkout: (categoryId: string, date: string) => void;
  beginEditSession: (sessionId: string) => void;
  updateWorkoutDate: (date: string) => void;
  selectExercise: (exerciseId: string) => void;
  addExerciseToWorkout: (exerciseId: string) => void;
  removeExerciseFromWorkout: (exerciseId: string) => void;
  moveWorkoutExercise: (exerciseId: string, direction: -1 | 1) => void;
  addSet: (exerciseId: string) => void;
  duplicateSet: (exerciseId: string, setId: string) => void;
  updateSet: (exerciseId: string, setId: string, field: 'reps' | 'weight', value: number | null) => void;
  removeSet: (exerciseId: string, setId: string) => void;
  finishWorkout: () => boolean;
  discardWorkout: () => void;
  deleteHistorySession: (sessionId: string) => void;
  addMetric: (weight: number, bodyFat: number | null, date: string) => void;
  updateMetric: (id: string, weight: number, bodyFat: number | null, date: string) => void;
  deleteMetric: (id: string) => void;
};

const FitnessContext = createContext<FitnessState | null>(null);
const makeId = (prefix: string) => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
const blankSet = (): TrainingSet => ({ id: makeId('set'), reps: null, weight: null });
const nowIso = () => new Date().toISOString();


function cloneDefaults(): Omit<SavedData, 'version'> {
  return {
    categories: [],
    exercises: [],
    activeWorkout: null,
    selectedExerciseId: null,
    editingSessionId: null,
    history: [],
    metrics: [],
  };
}

function LoadingView({ error }: { error?: string | null }) {
  const colors = usePalette();
  return (
    <View style={[styles.loading, { backgroundColor: colors.background }]}>
      {error ? (
        <>
          <Text style={[styles.loadingTitle, { color: colors.text }]}>No pudimos leer tus datos locales</Text>
          <Text style={[styles.loadingMessage, { color: colors.muted }]}>{error}</Text>
          <Text style={[styles.loadingMessage, { color: colors.muted }]}>No se reemplazaron ni borraron tus datos guardados.</Text>
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.blue} />
          <Text style={[styles.loadingMessage, { color: colors.muted }]}>Cargando tus datos guardados…</Text>
        </>
      )}
    </View>
  );
}

export function FitnessProvider({ children }: { children: ReactNode }) {
  const preferences = usePreferences();
  const [categories, setCategories] = useState<TrainingCategory[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (cancelled) return;
      if (raw) {
        const saved = JSON.parse(raw) as SavedData;
        if (saved.version !== STORAGE_VERSION || !Array.isArray(saved.categories) || !Array.isArray(saved.history)) {
          throw new Error('La versión de tus datos no es compatible con esta versión de la app.');
        }
        setCategories(saved.categories.filter((item) => item.source !== 'demo'));
        setExercises(Array.isArray(saved.exercises) ? saved.exercises.filter((item) => item.source !== 'demo') : []);
        setActiveWorkout(saved.activeWorkout?.source === 'demo' ? null : saved.activeWorkout ?? null);
        setSelectedExerciseId(saved.selectedExerciseId ?? null);
        setEditingSessionId(saved.editingSessionId ?? null);
        setHistory(saved.history.filter((item) => item.source !== 'demo'));
        setMetrics(Array.isArray(saved.metrics) ? saved.metrics.filter((item) => item.source !== 'demo') : []);
      } else {
        const defaults = cloneDefaults();
        setCategories(defaults.categories);
        setExercises(defaults.exercises);
        setHistory(defaults.history);
        setMetrics(defaults.metrics);
      }
      setReady(true);
    }).catch((error: unknown) => {
      if (cancelled) return;
      setLoadError(error instanceof Error ? error.message : 'El almacenamiento local no está disponible.');
    });
    return () => { cancelled = true; };
  }, []);

  const snapshot: SavedData = {
    version: STORAGE_VERSION,
    categories,
    exercises,
    activeWorkout,
    selectedExerciseId,
    editingSessionId,
    history,
    metrics,
  };

  useEffect(() => {
    if (!ready) return;
    const encoded = JSON.stringify(snapshot);
    persistenceQueue.current = persistenceQueue.current
      .catch(() => undefined)
      .then(() => AsyncStorage.setItem(STORAGE_KEY, encoded))
      .then(() => setSaveError(null))
      .catch((error: unknown) => {
        setSaveError(error instanceof Error ? error.message : 'No se pudieron guardar tus cambios.');
      });
  }, [ready, categories, exercises, activeWorkout, selectedExerciseId, editingSessionId, history, metrics]);

  const createCategory = (name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const id = makeId('category');
    setCategories((current) => [...current, { id, name: clean, exerciseIds: [], source: 'user' }]);
    return id;
  };

  const renameCategory = (categoryId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setCategories((current) => current.map((category) => category.id === categoryId ? { ...category, name: clean, source: 'user' } : category));
  };

  const deleteCategory = (categoryId: string) => {
    const deletedAt = nowIso();
    setCategories((current) => current.map((category) => category.id === categoryId ? { ...category, deletedAt, source: 'user' } : category));
  };

  const updateCategoryNotes = (categoryId: string, notes: string) => {
    setCategories((current) => current.map((category) => category.id === categoryId ? { ...category, notes, source: 'user' } : category));
  };

  const updateExerciseGoal = (categoryId: string, exerciseId: string, goal: Partial<{ sets: string; reps: string; notes: string }>) => {
    setCategories((current) => current.map((category) => {
      if (category.id !== categoryId) return category;
      const next = { ...(category.exerciseGoals?.[exerciseId] ?? { sets: '', reps: '', notes: '' }), ...goal };
      const exerciseGoals = { ...category.exerciseGoals };
      if (!next.sets && !next.reps && !next.notes) delete exerciseGoals[exerciseId];
      else exerciseGoals[exerciseId] = next;
      return { ...category, exerciseGoals, source: 'user' };
    }));
  };

  const moveCategory = (categoryId: string, direction: -1 | 1) => {
    setCategories((current) => {
      const active = current.filter((category) => !category.deletedAt);
      const index = active.findIndex((category) => category.id === categoryId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= active.length) return current;
      const first = current.findIndex((category) => category.id === active[index].id);
      const second = current.findIndex((category) => category.id === active[target].id);
      const next = [...current];
      [next[first], next[second]] = [next[second], next[first]];
      next[first] = { ...next[first], source: 'user' };
      next[second] = { ...next[second], source: 'user' };
      return next;
    });
  };

  const addExerciseToCategory = (categoryId: string, exerciseId: string) => {
    if (!exercises.some((exercise) => exercise.id === exerciseId && !exercise.deletedAt)) return;
    setCategories((current) => current.map((category) =>
      category.id === categoryId && !category.exerciseIds.includes(exerciseId)
        ? { ...category, exerciseIds: [...category.exerciseIds, exerciseId], source: 'user' }
        : category
    ));
  };

  const renameExercise = (exerciseId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setExercises((current) => current.map((exercise) => exercise.id === exerciseId && !exercise.deletedAt
      ? { ...exercise, name: clean, source: 'user' }
      : exercise));
  };

  const createExercise = (name: string, categoryId?: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase();
    const existing = exercises.find((exercise) => !exercise.deletedAt && normalize(exercise.name) === normalize(clean));
    if (existing) {
      if (categoryId) addExerciseToCategory(categoryId, existing.id);
      return existing.id;
    }
    const exercise: Exercise = { id: makeId('exercise'), name: clean, source: 'user' };
    setExercises((current) => [...current, exercise]);
    if (categoryId) {
      setCategories((current) => current.map((category) =>
        category.id === categoryId && !category.exerciseIds.includes(exercise.id)
          ? { ...category, exerciseIds: [...category.exerciseIds, exercise.id], source: 'user' }
          : category
      ));
    }
    return exercise.id;
  };

  const deleteExercise = (exerciseId: string) => {
    const deletedAt = nowIso();
    setExercises((current) => current.map((exercise) => exercise.id === exerciseId ? { ...exercise, deletedAt, source: 'user' } : exercise));
    setCategories((current) => current.map((category) => category.exerciseIds.includes(exerciseId)
      ? { ...category, exerciseIds: category.exerciseIds.filter((id) => id !== exerciseId), exerciseGoals: Object.fromEntries(Object.entries(category.exerciseGoals ?? {}).filter(([id]) => id !== exerciseId)), source: 'user' }
      : category));
  };

  const removeExerciseFromCategory = (categoryId: string, exerciseId: string) => {
    setCategories((current) => current.map((category) =>
      category.id === categoryId
        ? { ...category, exerciseIds: category.exerciseIds.filter((id) => id !== exerciseId), exerciseGoals: Object.fromEntries(Object.entries(category.exerciseGoals ?? {}).filter(([id]) => id !== exerciseId)), source: 'user' }
        : category
    ));
  };

  const moveCategoryExercise = (categoryId: string, exerciseId: string, direction: -1 | 1) => {
    setCategories((current) => current.map((category) => {
      if (category.id !== categoryId || category.deletedAt) return category;
      const index = category.exerciseIds.indexOf(exerciseId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= category.exerciseIds.length) return category;
      const next = [...category.exerciseIds];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...category, exerciseIds: next, source: 'user' };
    }));
  };

  const startWorkout = (categoryId: string, date: string) => {
    if (activeWorkout || !isValidPastOrToday(date)) return;
    const category = categories.find((item) => item.id === categoryId && !item.deletedAt);
    if (!category) return;
    const workoutExercises: SessionExercise[] = category.exerciseIds.flatMap((exerciseId) => {
      const exercise = exercises.find((item) => item.id === exerciseId && !item.deletedAt);
      if (!exercise) return [];
      const previous = history
        .filter((session) => session.date < date && session.exercises.some((item) => item.exerciseId === exerciseId))
        .sort((a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt))[0];
      const firstSet = previous?.exercises.find((item) => item.exerciseId === exerciseId)?.sets[0];
      return [{
        id: makeId('session-exercise'), exerciseId, name: exercise.name,
        sets: [{ id: makeId('set'), reps: firstSet?.reps ?? null, weight: firstSet?.weight ?? null }],
        routineGoal: category.exerciseGoals?.[exerciseId] ? { ...category.exerciseGoals[exerciseId] } : undefined,
      }];
    });
    const timestamp = nowIso();
    const workout: ActiveWorkout = {
      id: makeId('workout'),
      date,
      categoryId,
      categoryName: category.name,
      startedAt: timestamp,
      updatedAt: timestamp,
      source: 'user',
      exercises: workoutExercises,
    };
    setActiveWorkout(workout);
    setEditingSessionId(null);
    setSelectedExerciseId(workoutExercises[0]?.exerciseId ?? null);
  };

  const beginEditSession = (sessionId: string) => {
    if (activeWorkout) return;
    const session = history.find((item) => item.id === sessionId);
    if (!session) return;
    setActiveWorkout({
      ...session,
      source: 'user',
      exercises: session.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) => ({ ...set })),
      })),
    });
    setEditingSessionId(sessionId);
    setSelectedExerciseId(session.exercises[0]?.exerciseId ?? null);
  };

  const updateWorkoutDate = (date: string) => {
    if (!activeWorkout || !isValidPastOrToday(date)) return;
    setActiveWorkout((current) => current ? { ...current, date, updatedAt: nowIso() } : current);
  };

  const selectExercise = (exerciseId: string) => setSelectedExerciseId(exerciseId);

  const addExerciseToWorkout = (exerciseId: string) => {
    const exercise = exercises.find((item) => item.id === exerciseId && !item.deletedAt);
    if (!exercise || !activeWorkout || activeWorkout.exercises.some((item) => item.exerciseId === exerciseId)) return;
    const sessionExercise: SessionExercise = {
      id: makeId('session-exercise'),
      exerciseId,
      name: exercise.name,
      sets: [blankSet()],
    };
    setActiveWorkout((current) => current ? { ...current, exercises: [...current.exercises, sessionExercise], updatedAt: nowIso() } : current);
    setSelectedExerciseId(exerciseId);
  };

  const removeExerciseFromWorkout = (exerciseId: string) => {
    const remaining = activeWorkout?.exercises.filter((exercise) => exercise.exerciseId !== exerciseId) ?? [];
    setActiveWorkout((current) => current ? { ...current, exercises: remaining, updatedAt: nowIso() } : current);
    setSelectedExerciseId((current) => current === exerciseId ? (remaining[0]?.exerciseId ?? null) : current);
  };

  const moveWorkoutExercise = (exerciseId: string, direction: -1 | 1) => {
    setActiveWorkout((current) => {
      if (!current) return current;
      const index = current.exercises.findIndex((exercise) => exercise.exerciseId === exerciseId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.exercises.length) return current;
      const next = [...current.exercises];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, exercises: next, updatedAt: nowIso() };
    });
  };

  const updateWorkoutExercise = (exerciseId: string, updater: (exercise: SessionExercise) => SessionExercise) => {
    setActiveWorkout((current) => current ? {
      ...current,
      exercises: current.exercises.map((exercise) => exercise.exerciseId === exerciseId ? updater(exercise) : exercise),
      updatedAt: nowIso(),
    } : current);
  };

  const addSet = (exerciseId: string) => updateWorkoutExercise(exerciseId, (exercise) => ({
    ...exercise,
    sets: [...exercise.sets, blankSet()],
  }));

  const duplicateSet = (exerciseId: string, setId: string) => updateWorkoutExercise(exerciseId, (exercise) => {
    const index = exercise.sets.findIndex((set) => set.id === setId);
    if (index < 0) return exercise;
    const source = exercise.sets[index];
    const copy = { id: makeId('set'), reps: source.reps, weight: source.weight };
    const sets = [...exercise.sets];
    sets.splice(index + 1, 0, copy);
    return { ...exercise, sets };
  });

  const updateSet = (exerciseId: string, setId: string, field: 'reps' | 'weight', value: number | null) => updateWorkoutExercise(
    exerciseId,
    (exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => set.id === setId ? { ...set, [field]: value } : set),
    })
  );

  const removeSet = (exerciseId: string, setId: string) => updateWorkoutExercise(exerciseId, (exercise) => ({
    ...exercise,
    sets: exercise.sets.filter((set) => set.id !== setId),
  }));

  const finishWorkout = () => {
    if (!activeWorkout || !isValidPastOrToday(activeWorkout.date)) return false;
    const saved: HistoryEntry = {
      ...activeWorkout,
      source: 'user',
      updatedAt: nowIso(),
      exercises: activeWorkout.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) => ({ ...set })),
      })),
    };
    setHistory((current) => editingSessionId
      ? current.map((item) => item.id === editingSessionId ? saved : item).sort((a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt))
      : [saved, ...current].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt)));
    setActiveWorkout(null);
    setEditingSessionId(null);
    setSelectedExerciseId(null);
    return true;
  };

  const discardWorkout = () => {
    setActiveWorkout(null);
    setEditingSessionId(null);
    setSelectedExerciseId(null);
  };

  const deleteHistorySession = (sessionId: string) => {
    if (editingSessionId === sessionId) return;
    setHistory((current) => current.filter((session) => session.id !== sessionId));
  };

  const addMetric = (weight: number, bodyFat: number | null, date: string) => {
    if (!isValidPastOrToday(date)) return;
    setMetrics((current) => [...current, { id: makeId('metric'), date, weight, bodyFat, source: 'user' as const }].sort((a, b) => a.date.localeCompare(b.date)));
  };

  const updateMetric = (id: string, weight: number, bodyFat: number | null, date: string) => {
    if (!isValidPastOrToday(date)) return;
    setMetrics((current) => current.map((metric) => metric.id === id ? { ...metric, date, weight, bodyFat, source: 'user' as const } : metric).sort((a, b) => a.date.localeCompare(b.date)));
  };

  const deleteMetric = (id: string) => setMetrics((current) => current.filter((metric) => metric.id !== id));

  const activeCategories = categories.filter((category) => !category.deletedAt);

  const value: FitnessState = {
    ready: true,
    saveError,
    categories: activeCategories,
    exercises,
    activeWorkout,
    selectedExerciseId,
    editingSessionId,
    history: [...history].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt)),
    metrics: [...metrics].sort((a, b) => a.date.localeCompare(b.date)),
    preferenceSaveError: preferences.saveError,
    themePreference: preferences.theme,
    colorPalette: preferences.colorPalette,
    weightUnit: preferences.weightUnit,
    weightIncrement: preferences.weightIncrement,
    repsIncrement: preferences.repsIncrement,
    showRestTimer: preferences.showRestTimer,
    setThemePreference: preferences.setTheme,
    setColorPalette: preferences.setColorPalette,
    setWeightUnit: preferences.setWeightUnit,
    setWeightIncrement: preferences.setWeightIncrement,
    setRepsIncrement: preferences.setRepsIncrement,
    setShowRestTimer: preferences.setShowRestTimer,
    createCategory, renameCategory, deleteCategory, updateCategoryNotes, updateExerciseGoal, moveCategory, addExerciseToCategory,
    createExercise, renameExercise, deleteExercise, removeExerciseFromCategory,
    moveCategoryExercise, startWorkout, beginEditSession, updateWorkoutDate,
    selectExercise, addExerciseToWorkout, removeExerciseFromWorkout, moveWorkoutExercise,
    addSet, duplicateSet, updateSet, removeSet, finishWorkout, discardWorkout, deleteHistorySession, addMetric, updateMetric, deleteMetric,
  };

  if (loadError) return <LoadingView error={loadError} />;
  if (!ready || !preferences.ready) return <LoadingView />;

  return <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>;
}

export function useFitness() {
  const value = useContext(FitnessContext);
  if (!value) throw new Error('useFitness debe usarse dentro de FitnessProvider');
  return value;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  loadingTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  loadingMessage: { fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 440 },
});






