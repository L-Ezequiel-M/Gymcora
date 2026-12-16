import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { AppButton, Card, ConfirmDiscardAction, IconButton, LabeledInput, Page, PageHeading, PageTop, Pill, SectionTitle, StepperInput } from '@/components/design';
import { useFitness } from '@/state/fitness-context';
import { usePalette } from '@/hooks/use-palette';
import { formatDate, isValidPastOrToday, todayISO } from '@/utils/dates';
import { displayToKg, formatWeight, kgToDisplay } from '@/utils/units';

function numericValue(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}
function formatNumber(value: number, digits = 3) { return String(Number(value.toFixed(digits))); }

export default function WorkoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const previousMode = params.mode === 'previous';
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 850;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const pendingScroll = useRef(false);
  const workoutTop = useRef(0);
  const columnTop = useRef(0);
  const {
    categories, exercises, activeWorkout, selectedExerciseId, editingSessionId,
    weightUnit, weightIncrement, repsIncrement, discardWorkout,
    startWorkout, beginEditSession, updateWorkoutDate, selectExercise,
    addExerciseToWorkout, removeExerciseFromWorkout, moveWorkoutExercise, addSet,
    duplicateSet, updateSet, removeSet, finishWorkout,
  } = useFitness();
  const [showExercises, setShowExercises] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [savedExerciseId, setSavedExerciseId] = useState<string | null>(null);
  const [dateInput, setDateInput] = useState(previousMode ? '' : todayISO());
  const [completionMessage, setCompletionMessage] = useState('');
  const selectedIndex = activeWorkout?.exercises.findIndex((exercise) => exercise.exerciseId === selectedExerciseId) ?? -1;
  const selected = selectedIndex >= 0 ? activeWorkout?.exercises[selectedIndex] : undefined;
  const includedIds = activeWorkout?.exercises.map((exercise) => exercise.exerciseId) ?? [];
  const categoryNote = activeWorkout?.categoryId
    ? categories.find((category) => category.id === activeWorkout.categoryId)?.notes?.trim()
    : '';
  const allowDateEdit = Boolean(editingSessionId || previousMode);

  useEffect(() => {
    if (activeWorkout) setDateInput(activeWorkout.date);
    else setDateInput(previousMode ? '' : todayISO());
  }, [activeWorkout?.date, previousMode]);

  const validDate = isValidPastOrToday(dateInput);
  const start = (categoryId: string) => {
    if (!previousMode) { startWorkout(categoryId, todayISO()); return; }
    if (validDate) startWorkout(categoryId, dateInput);
  };
  const navigateExercise = (direction: -1 | 1) => {
    if (!activeWorkout || selectedIndex < 0) return;
    const next = activeWorkout.exercises[selectedIndex + direction];
    if (next) chooseExercise(next.exerciseId);
  };
  const chooseExercise = (exerciseId: string) => {
    Keyboard.dismiss();
    pendingScroll.current = true;
    selectExercise(exerciseId);
    setShowExercises(false);
    setSavedExerciseId(null);
  };
  const setSelectedValue = (field: 'reps' | 'weight', setId: string, value: number | null) => {
    if (!selected) return;
    const safeValue = value === null ? null : Math.max(0, value);
    updateSet(selected.exerciseId, setId, field, field === 'weight' && safeValue !== null ? displayToKg(safeValue, weightUnit) : safeValue);
    setSavedExerciseId(null);
  };
  const adjust = (field: 'reps' | 'weight', set: { id: string; reps: number | null; weight: number | null }, direction: -1 | 1) => {
    const increment = field === 'reps' ? repsIncrement : weightIncrement;
    if (field === 'reps') {
      const current = set.reps ?? 0;
      setSelectedValue(field, set.id, Math.max(0, current + increment * direction));
    } else {
      if (direction < 0 && set.weight === null) return;
      const visible = set.weight === null ? 0 : kgToDisplay(set.weight, weightUnit);
      setSelectedValue(field, set.id, Math.max(0, visible + increment * direction));
    }
  };
  const endSession = () => {
    if ((!allowDateEdit || validDate) && finishWorkout()) {
      setCompletionMessage(editingSessionId ? 'Cambios guardados en el historial.' : 'Sesión guardada en el historial.');
      setSavedExerciseId(null);
      setDateInput(todayISO());
      if (!editingSessionId && activeWorkout) {
        const exerciseIds = [...new Set(activeWorkout.exercises.map((exercise) => exercise.exerciseId))];
        router.replace({ pathname: '/progreso', params: { exerciseIds: exerciseIds.join(','), sessionId: activeWorkout.id } } as never);
      } else {
        router.replace('/entrenamiento' as never);
      }
    }
  };
  const goalLabel = (goal?: { sets: string; reps: string }) => {
    if (goal?.sets && goal.reps) return `${goal.sets}x${goal.reps}`.toLowerCase();
    return goal?.sets || goal?.reps || '';
  };

  if (!activeWorkout) {
    return (
      <Page>
        <PageTop />
        <PageHeading eyebrow="Entrenamiento" title={previousMode ? 'Registrar entrenamiento anterior' : 'Elegí un bloque'} subtitle={previousMode ? 'Primero indicá el día en que entrenaste y después elegí el bloque.' : 'La sesión comienza con los ejercicios guardados y su orden actual.'} />
        {previousMode ? <Card style={{ maxWidth: 680 }}>
          <LabeledInput label="Fecha del entrenamiento (AAAA-MM-DD)" value={dateInput} onChangeText={setDateInput} placeholder="AAAA-MM-DD" />
          {dateInput && !validDate ? <Text style={[styles.dateError, { color: colors.red }]}>Usá una fecha válida de hoy o anterior. No se permiten fechas futuras.</Text> : null}
        </Card> : <Pill>La sesión quedará fechada para hoy · {formatDate(todayISO())}</Pill>}
        <SectionTitle title="Elegí un bloque" />
        <View style={styles.categoryGrid}>
          {categories.map((category) => <Pressable key={category.id} accessibilityRole="button" disabled={previousMode && !validDate} onPress={() => start(category.id)} style={({ pressed }) => [styles.categoryChoice, { backgroundColor: colors.surface, borderColor: colors.line, opacity: previousMode && !validDate ? 0.45 : pressed ? 0.78 : 1 }]}>
            <View style={[styles.choiceMark, { backgroundColor: colors.blueSoft }]}><Text style={{ color: colors.blue, fontWeight: '700' }}>↗</Text></View>
            <View style={{ flex: 1, gap: 4 }}><Text style={[styles.categoryName, { color: colors.text }]}>{category.name}</Text><Text style={[styles.helper, { color: colors.muted }]}>{category.exerciseIds.length} ejercicios</Text></View>
            <Text style={{ fontSize: 19, color: colors.muted }}>›</Text>
          </Pressable>)}
          {!categories.length ? <Card><Text style={[styles.helper, { color: colors.muted }]}>Primero creá un bloque en Rutinas.</Text></Card> : null}
        </View>
        <AppButton variant="secondary" onPress={() => router.push('/rutinas' as never)}>Configurar bloques</AppButton>
        {completionMessage ? <Pill tone="green">{completionMessage}</Pill> : null}
      </Page>
    );
  }

  return (
    <Page scrollRef={scrollRef}>
      <PageTop compact />
      <View style={[styles.sessionHeading, wide && { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }]}>
        <View style={{ gap: 6 }}><Text style={[styles.eyebrow, { color: colors.muted }]}>{activeWorkout.categoryName} · {editingSessionId ? 'EDICIÓN' : 'SESIÓN ACTUAL'}</Text><Text style={[styles.title, { color: colors.text }]}>{editingSessionId ? 'Editar entrenamiento' : 'Entrenamiento'}</Text></View>
        <Pill tone="green">{editingSessionId ? 'Editando' : 'En curso'}</Pill>
      </View>
      {allowDateEdit ? <Card style={styles.dateCard}>
        <LabeledInput label="Fecha de la sesión (AAAA-MM-DD)" value={dateInput} onChangeText={(value) => { setDateInput(value); if (isValidPastOrToday(value)) updateWorkoutDate(value); }} placeholder="AAAA-MM-DD" />
        {dateInput && !validDate ? <Text style={[styles.dateError, { color: colors.red }]}>Ingresá una fecha válida que no sea futura.</Text> : null}
      </Card> : <Pill>Sesión de hoy · {formatDate(todayISO())}</Pill>}

      <View style={[styles.workoutColumns, wide && styles.wideColumns]} onLayout={(event) => { workoutTop.current = event.nativeEvent.layout.y; }}>
        <View style={styles.exerciseColumn} onLayout={(event) => { columnTop.current = event.nativeEvent.layout.y; }}>
          <SectionTitle title="Ejercicio actual" />
          <View style={styles.activeExerciseBlock}>
            <Pressable accessibilityRole="button" onPress={() => setShowExercises((value) => !value)} style={({ pressed }) => [styles.exercisePicker, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.8 : 1 }]}>
              <View style={{ flex: 1, gap: 3 }}><Text style={[styles.helper, { color: colors.muted }]}>{selected ? 'SELECCIONADO' : 'SELECCIONÁ UN EJERCICIO'}</Text><Text style={[styles.pickerTitle, { color: colors.text }]}>{selected?.name ?? 'Elegir ejercicio'}</Text></View>
              <Text style={{ fontSize: 18, color: colors.muted }}>{showExercises ? '⌃' : '⌄'}</Text>
            </Pressable>
            {selected && activeWorkout.exercises.length > 1 ? <View style={styles.exerciseNavigation}>
              <Pressable accessibilityRole="button" accessibilityLabel="Ejercicio anterior" disabled={selectedIndex <= 0} onPress={() => navigateExercise(-1)} style={[styles.navArrow, { backgroundColor: colors.surface, borderColor: colors.line, opacity: selectedIndex <= 0 ? 0.35 : 1 }]}><Text style={{ color: colors.text, fontSize: 18 }}>← Anterior</Text></Pressable>
              <Text style={[styles.helper, { color: colors.muted }]}>{selectedIndex + 1} / {activeWorkout.exercises.length}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Ejercicio siguiente" disabled={selectedIndex >= activeWorkout.exercises.length - 1} onPress={() => navigateExercise(1)} style={[styles.navArrow, { backgroundColor: colors.surface, borderColor: colors.line, opacity: selectedIndex >= activeWorkout.exercises.length - 1 ? 0.35 : 1 }]}><Text style={{ color: colors.text, fontSize: 18 }}>Siguiente →</Text></Pressable>
            </View> : null}
            {showExercises ? <Card style={{ gap: 4 }}>
              {activeWorkout.exercises.map((exercise, index) => <Pressable key={exercise.id} onPress={() => chooseExercise(exercise.exerciseId)} style={({ pressed }) => [styles.menuItem, { borderBottomColor: colors.line, opacity: pressed ? 0.7 : 1 }]}><Text style={[styles.menuIndex, { color: colors.muted }]}>{String(index + 1).padStart(2, '0')}</Text><Text style={[styles.exerciseName, { color: exercise.exerciseId === selectedExerciseId ? colors.blue : colors.text }]}>{exercise.name}</Text>{exercise.exerciseId === selectedExerciseId ? <Text style={{ color: colors.blue, fontWeight: '700' }}>●</Text> : null}</Pressable>)}
              <AppButton variant="secondary" onPress={() => { setShowLibrary((value) => !value); setShowExercises(false); }}>＋ Agregar ejercicio a esta sesión</AppButton>
            </Card> : null}
            {showLibrary ? <Card style={{ gap: 4 }}>
              <View style={styles.spaceBetween}><Text style={[styles.cardTitle, { color: colors.text }]}>Elegir ejercicio</Text><Pill>Solo esta sesión</Pill></View>
              {exercises.filter((exercise) => !exercise.deletedAt && !includedIds.includes(exercise.id)).sort((a, b) => a.name.localeCompare(b.name, 'es')).map((exercise) => <Pressable key={exercise.id} onPress={() => { addExerciseToWorkout(exercise.id); setShowLibrary(false); setSavedExerciseId(null); }} style={[styles.menuItem, { borderBottomColor: colors.line }]}><Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text><Text style={{ color: colors.blue, fontWeight: '700' }}>＋</Text></Pressable>)}
              {exercises.filter((exercise) => !exercise.deletedAt).every((exercise) => includedIds.includes(exercise.id)) ? <Text style={[styles.helper, { color: colors.muted }]}>Ya agregaste todos los ejercicios disponibles.</Text> : null}
            </Card> : null}
          </View>

          {selected ? <View key={selected.exerciseId} style={{ gap: 13 }} onLayout={(event) => {
            if (pendingScroll.current && Platform.OS !== 'web') {
              pendingScroll.current = false;
              const y = event.nativeEvent.layout.y + columnTop.current + workoutTop.current + (wide ? 32 : 18) - 12;
              setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(y, 0), animated: true }), 80);
            }
          }}>
            <View style={styles.spaceBetween}><SectionTitle title="Series" /><Pill>{selected.sets.length} {selected.sets.length === 1 ? 'serie' : 'series'}</Pill></View>
            {selected.routineGoal && (selected.routineGoal.sets || selected.routineGoal.reps || selected.routineGoal.notes) ? <Card style={{ gap: 6, backgroundColor: colors.blueSoft, borderColor: colors.blueSoft }}>
              {selected.routineGoal.sets || selected.routineGoal.reps ? <Text style={[styles.goalText, { color: colors.blue }]}>{goalLabel(selected.routineGoal)}</Text> : null}
              {selected.routineGoal.notes ? <Text style={[styles.helper, { color: colors.text }]}>{selected.routineGoal.notes}</Text> : null}
              <Text style={[styles.helper, { color: colors.muted }]}>Objetivo de la rutina · referencia</Text>
            </Card> : null}
            {selected.sets.map((set, index) => <Card key={set.id} style={styles.setCard}>
              <View style={styles.spaceBetween}><Text style={[styles.cardTitle, { color: colors.text }]}>Serie {index + 1}</Text><View style={styles.controlsRow}><AppButton variant="quiet" onPress={() => duplicateSet(selected.exerciseId, set.id)}>Duplicar</AppButton><IconButton label="Quitar serie" symbol="×" tone="danger" onPress={() => removeSet(selected.exerciseId, set.id)} /></View></View>
              <View style={styles.inputs}>
                <StepperInput label="Repeticiones" value={set.reps === null ? '' : formatNumber(set.reps)} onChangeText={(value) => setSelectedValue('reps', set.id, numericValue(value))} onDecrease={() => adjust('reps', set, -1)} onIncrease={() => adjust('reps', set, 1)} placeholder="0" keyboardType="decimal-pad" />
                <StepperInput label="Peso" value={set.weight === null ? '' : formatWeight(set.weight, weightUnit)} onChangeText={(value) => { const entered = numericValue(value); if (!selected) return; updateSet(selected.exerciseId, set.id, 'weight', entered === null ? null : displayToKg(Math.max(0, entered), weightUnit)); }} onDecrease={() => adjust('weight', set, -1)} onIncrease={() => adjust('weight', set, 1)} placeholder="0" keyboardType="decimal-pad" suffix={weightUnit} />
              </View>
            </Card>)}
            <AppButton variant="secondary" onPress={() => addSet(selected.exerciseId)}>＋ Agregar serie</AppButton>
          </View> : <Card><Text style={[styles.helper, { color: colors.muted }]}>Agregá un ejercicio para empezar a registrar series.</Text></Card>}
        </View>

        <View style={styles.sessionSide}>
          <Card style={{ gap: 8 }}>
            <View style={styles.spaceBetween}><Text style={[styles.cardTitle, { color: colors.text }]}>{editingSessionId ? 'Sesión editada' : 'Esta sesión'}</Text><Pill>{activeWorkout.exercises.length} ejercicios</Pill></View>
            <Text style={[styles.helper, { color: colors.muted }]}>{editingSessionId ? 'Los cambios actualizarán este registro.' : 'Ordená o quitá ejercicios solo para hoy.'}</Text>
            {categoryNote ? <View style={{ padding: 10, borderRadius: 12, backgroundColor: colors.surfaceSoft, gap: 3 }}><Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 }}>NOTA GENERAL DEL BLOQUE</Text><Text style={[styles.helper, { color: colors.text }]}>{categoryNote}</Text></View> : null}
            {activeWorkout.exercises.map((exercise) => <View key={exercise.id} style={[styles.sessionListItem, { borderBottomColor: colors.line }]}>
              <Pressable onPress={() => chooseExercise(exercise.exerciseId)} style={{ flex: 1 }}><Text style={[styles.exerciseName, { color: selectedExerciseId === exercise.exerciseId ? colors.blue : colors.text }]}>{exercise.name}</Text></Pressable>
              <IconButton label="Mover ejercicio arriba" symbol="↑" onPress={() => moveWorkoutExercise(exercise.exerciseId, -1)} />
              <IconButton label="Mover ejercicio abajo" symbol="↓" onPress={() => moveWorkoutExercise(exercise.exerciseId, 1)} />
              <IconButton label="Quitar ejercicio de esta sesión" symbol="×" tone="danger" onPress={() => removeExerciseFromWorkout(exercise.exerciseId)} />
            </View>)}
            <AppButton variant="secondary" onPress={() => setShowLibrary((value) => !value)}>＋ Agregar ejercicio</AppButton>
          </Card>
          {!editingSessionId ? <Card style={{ backgroundColor: colors.blueSoft, borderColor: colors.blueSoft }}><Text style={[styles.cardTitle, { color: colors.text }]}>Alcance de esta sesión</Text><Text style={[styles.helper, { color: colors.muted }]}>Los ejercicios que reordenes o quites acá no cambian el bloque guardado.</Text></Card> : null}
          <AppButton variant="secondary" disabled={allowDateEdit && !validDate} onPress={endSession}>{editingSessionId ? 'Guardar cambios' : 'Finalizar sesión'}</AppButton>
          <ConfirmDiscardAction onDiscard={discardWorkout} editing={Boolean(editingSessionId)} />
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  categoryGrid: { gap: 10, maxWidth: 680 }, categoryChoice: { minHeight: 76, borderWidth: 1, borderRadius: 18, flexDirection: 'row', alignItems: 'center', padding: 15, gap: 13 }, choiceMark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, categoryName: { fontSize: 16, fontWeight: '600' }, helper: { fontSize: 13, lineHeight: 19 }, dateCard: { maxWidth: 680 }, dateError: { fontSize: 12, lineHeight: 17 }, eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 }, title: { fontSize: 29, fontWeight: '700', letterSpacing: -0.8 }, sessionHeading: { gap: 12, marginBottom: 2 }, workoutColumns: { gap: 22 }, wideColumns: { flexDirection: 'row', alignItems: 'flex-start' }, exerciseColumn: { flex: 1.2, gap: 13 }, sessionSide: { flex: 0.8, gap: 13 }, exercisePicker: { minHeight: 68, borderWidth: 1, borderRadius: 16, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center' }, activeExerciseBlock: { gap: 8 }, pickerTitle: { fontSize: 17, fontWeight: '600' }, exerciseNavigation: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, navArrow: { minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderRadius: 12, justifyContent: 'center' }, menuItem: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1 }, menuIndex: { width: 26, fontSize: 12 }, exerciseName: { flex: 1, fontSize: 14, fontWeight: '600' }, cardTitle: { fontSize: 15, fontWeight: '700' }, spaceBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, setCard: { gap: 12, padding: 14 }, controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 }, inputs: { flexDirection: 'row', gap: 8 }, goalText: { fontSize: 15, fontWeight: '700' }, sessionListItem: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomWidth: 1 },
});
