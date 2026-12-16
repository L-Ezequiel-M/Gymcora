import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AppButton, Card, IconButton, LabeledInput, Page, PageHeading, PageTop, Pill, SectionTitle } from '@/components/design';
import { useFitness } from '@/state/fitness-context';
import { usePalette } from '@/hooks/use-palette';
import type { Exercise } from '@/types';

const PAGE_SIZE = 10;
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase();

export default function RoutinesScreen() {
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 900;
  const {
    categories, exercises, createCategory, renameCategory, deleteCategory, updateCategoryNotes, updateExerciseGoal,
    moveCategory, addExerciseToCategory, createExercise, renameExercise, deleteExercise,
    removeExerciseFromCategory, moveCategoryExercise,
  } = useFitness();
  const [selectedId, setSelectedId] = useState(categories[0]?.id ?? '');
  const [categoryName, setCategoryName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [exerciseDraft, setExerciseDraft] = useState('');
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState(false);
  const [confirmDeleteExerciseId, setConfirmDeleteExerciseId] = useState<string | null>(null);
  const selected = categories.find((item) => item.id === selectedId) ?? categories[0];
  const available = useMemo(() => exercises.filter((item) => !item.deletedAt).sort((a, b) => a.name.localeCompare(b.name, 'es')), [exercises]);
  const filtered = useMemo(() => available.filter((item) => normalize(item.name).includes(normalize(search))), [available, search]);
  const visible = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const selectedExercises = selected ? selected.exerciseIds.map((id) => available.find((exercise) => exercise.id === id)).filter((exercise): exercise is Exercise => Boolean(exercise)) : [];

  const chooseCategory = (categoryId: string) => {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    setSelectedId(category.id); setCategoryName(category.name); setConfirmDeleteCategory(false);
  };
  const addCategory = () => {
    if (!newCategory.trim()) return;
    const clean = newCategory.trim();
    const categoryId = createCategory(clean);
    if (!categoryId) return;
    setSelectedId(categoryId);
    setCategoryName(clean);
    setConfirmDeleteCategory(false);
    setNewCategory('');
  };
  const addToCategory = (exerciseId: string) => {
    if (!selected) return;
    addExerciseToCategory(selected.id, exerciseId);
  };
  const createFromSearch = () => {
    if (!search.trim()) return;
    createExercise(search, selected?.id);
    setSearch(''); setPage(0);
  };
  const confirmDeleteExercise = (exercise: Exercise) => {
    const remove = () => { deleteExercise(exercise.id); setConfirmDeleteExerciseId(null); };
    const message = `“${exercise.name}” dejará de estar disponible para rutinas nuevas. Las sesiones anteriores y sus series se conservan.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Eliminar ejercicio\n\n${message}`)) remove();
    } else Alert.alert('Eliminar ejercicio', message, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: remove }]);
  };

  return (
    <Page>
      <PageTop />
      <PageHeading eyebrow="Tus rutinas" title="Bloques de entrenamiento" subtitle="Configurá tus bloques y objetivos. Los objetivos son una referencia para la sesión; no cargan series por vos." />
      <View style={[styles.columns, wide && styles.wideColumns]}>
        <View style={[styles.leftColumn, wide && { maxWidth: 390 }]}>
          <SectionTitle title="Mis bloques" />
          <View style={[styles.categoryList, { backgroundColor: colors.surfaceSoft }]}>
            {categories.map((category) => {
              const active = selected?.id === category.id;
              return <View key={category.id} style={[styles.categoryChip, { borderColor: active ? colors.blue : colors.line, backgroundColor: active ? colors.blueSoft : colors.surface }]}>
                <Pressable onPress={() => chooseCategory(category.id)} style={{ flex: 1, justifyContent: 'center', minHeight: 42 }}><Text style={{ color: active ? colors.blue : colors.text, fontWeight: active ? '700' : '600' }}>{category.name}</Text></Pressable>
                <IconButton label="Mover bloque arriba" symbol="↑" onPress={() => moveCategory(category.id, -1)} />
                <IconButton label="Mover bloque abajo" symbol="↓" onPress={() => moveCategory(category.id, 1)} />
              </View>;
            })}
            {!categories.length ? <Text style={[styles.helper, { color: colors.muted }]}>Todavía no hay bloques.</Text> : null}
          </View>
          <Card style={{ gap: 10 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Crear bloque</Text>
            <LabeledInput label="Nombre libre" value={newCategory} onChangeText={setNewCategory} placeholder="Ej. Pecho" />
            <AppButton variant="secondary" disabled={!newCategory.trim()} onPress={addCategory}>＋ Crear bloque</AppButton>
          </Card>
          {selected ? <Card style={{ gap: 10, backgroundColor: colors.surfaceSoft }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Editar {selected.name}</Text>
            <LabeledInput label="Nombre del bloque" value={categoryName || selected.name} onChangeText={setCategoryName} />
            <AppButton variant="secondary" disabled={!categoryName.trim()} onPress={() => { renameCategory(selected.id, categoryName); setCategoryName(categoryName.trim()); }}>Guardar nombre</AppButton>
            <LabeledInput label="Nota general de la rutina" value={selected.notes ?? ''} onChangeText={(value) => updateCategoryNotes(selected.id, value)} placeholder="Ej. Priorizar técnica" multiline />
            {confirmDeleteCategory ? <View style={[styles.confirm, { backgroundColor: colors.surfaceSoft }]}>
              <Text style={[styles.helper, { color: colors.text }]}>El bloque dejará de aparecer en rutinas nuevas. El historial previo se mantiene.</Text>
              <View style={styles.row}><AppButton variant="danger" onPress={() => { deleteCategory(selected.id); setSelectedId(''); setCategoryName(''); setConfirmDeleteCategory(false); }}>Eliminar</AppButton><AppButton variant="quiet" onPress={() => setConfirmDeleteCategory(false)}>Cancelar</AppButton></View>
            </View> : <AppButton variant="quiet" onPress={() => setConfirmDeleteCategory(true)}>Eliminar bloque</AppButton>}
          </Card> : null}

          <Card style={{ gap: 9 }}>
            <View style={styles.between}><Text style={[styles.cardTitle, { color: colors.text }]}>Biblioteca de ejercicios</Text><Pill>{filtered.length}</Pill></View>
            <LabeledInput label="Buscar ejercicios" value={search} onChangeText={(value) => { setSearch(value); setPage(0); }} placeholder="Escribí un nombre" />
            {!visible.length ? <Text style={[styles.empty, { color: colors.muted }]}>{search.trim() ? 'No hay coincidencias. Podés crear un ejercicio nuevo.' : 'No hay ejercicios disponibles.'}</Text> : null}
            {visible.map((exercise) => {
              const inCategory = Boolean(selected?.exerciseIds.includes(exercise.id));
              return <View key={exercise.id} style={[styles.libraryRow, { borderBottomColor: colors.line }]}>
                {editingExerciseId === exercise.id ? <View style={{ flex: 1, gap: 7 }}>
                  <LabeledInput label="Nombre del ejercicio" value={exerciseDraft} onChangeText={setExerciseDraft} />
                  <View style={styles.row}><AppButton variant="quiet" disabled={!exerciseDraft.trim()} onPress={() => { renameExercise(exercise.id, exerciseDraft); setEditingExerciseId(null); }}>Guardar</AppButton><AppButton variant="quiet" onPress={() => setEditingExerciseId(null)}>Cancelar</AppButton></View>
                </View> : <View style={{ flex: 1, justifyContent: 'center', minHeight: 48 }}><Text style={[styles.libraryExerciseName, { color: colors.text }]}>{exercise.name}</Text><Text style={[styles.helper, { color: inCategory ? colors.muted : colors.blue }]}>{inCategory ? 'Ya está en este bloque' : selected ? `Agregar a ${selected.name}` : 'Creá un bloque para agregarlo a una rutina'}</Text></View>}
                <IconButton label={`Editar ${exercise.name}`} symbol="✎" onPress={() => { setEditingExerciseId(exercise.id); setExerciseDraft(exercise.name); }} />
                <IconButton label={`Eliminar ${exercise.name}`} symbol="×" tone="danger" onPress={() => confirmDeleteExercise(exercise)} />
                {selected && !inCategory && editingExerciseId !== exercise.id ? <AppButton variant="secondary" onPress={() => addToCategory(exercise.id)}>Agregar</AppButton> : null}
              </View>;
            })}
            {search.trim() && filtered.length === 0 ? <AppButton onPress={createFromSearch}><Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}>＋ Crear “{search.trim()}” y agregar</Text></AppButton> : null}
            <View style={styles.pager}>
              <AppButton variant="secondary" disabled={page === 0} onPress={() => setPage((current) => Math.max(0, current - 1))}>← Anterior</AppButton>
              <Text style={[styles.helper, { color: colors.muted }]}>{filtered.length ? `${page + 1} / ${Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))}` : '0 resultados'}</Text>
              <AppButton variant="secondary" disabled={(page + 1) * PAGE_SIZE >= filtered.length} onPress={() => setPage((current) => current + 1)}>Siguiente →</AppButton>
            </View>
          </Card>
        </View>

        <View style={styles.rightColumn}>
          <View style={styles.between}><SectionTitle title={selected ? `Ejercicios de ${selected.name}` : 'Ejercicios de la rutina'} />{selected ? <Pill>{selectedExercises.length}</Pill> : null}</View>
          {!selected ? <Card style={{ backgroundColor: colors.surfaceSoft }}><Text style={[styles.empty, { color: colors.muted }]}>Creá un bloque para configurar sus ejercicios y objetivos.</Text></Card> : !selectedExercises.length ? <Card style={{ backgroundColor: colors.surfaceSoft }}><Text style={[styles.empty, { color: colors.muted }]}>Agregá ejercicios desde la biblioteca de la izquierda.</Text></Card> : <Card style={{ gap: 0, backgroundColor: colors.surfaceSoft }}>
            {selectedExercises.map((exercise, index) => {
              const goal = selected.exerciseGoals?.[exercise.id] ?? { sets: '', reps: '', notes: '' };
              const goalLabel = goal.sets && goal.reps ? `${goal.sets}x${goal.reps}`.toLowerCase() : goal.sets || goal.reps ? `${goal.sets}${goal.sets && goal.reps ? 'x' : ''}${goal.reps}`.toLowerCase() : 'Sin objetivo';
              return <View key={exercise.id} style={[styles.goalBlock, { borderBottomColor: colors.line }, index === selectedExercises.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={styles.row}>
                  <Text style={[styles.order, { color: colors.muted }]}>{String(index + 1).padStart(2, '0')}</Text>
                  <View style={{ flex: 1 }}><Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text><Text style={[styles.goalPreview, { color: colors.blue }]}>{goalLabel}</Text></View>
                  <IconButton label="Mover arriba" symbol="↑" onPress={() => moveCategoryExercise(selected.id, exercise.id, -1)} />
                  <IconButton label="Mover abajo" symbol="↓" onPress={() => moveCategoryExercise(selected.id, exercise.id, 1)} />
                  <IconButton label="Quitar de este bloque" symbol="×" tone="danger" onPress={() => removeExerciseFromCategory(selected.id, exercise.id)} />
                </View>
                <View style={styles.goalInputs}>
                  <LabeledInput label="Series objetivo" value={goal.sets} onChangeText={(value) => updateExerciseGoal(selected.id, exercise.id, { sets: value })} placeholder="Ej. 3 o 2-3" keyboardType="numbers-and-punctuation" />
                  <LabeledInput label="Repeticiones objetivo" value={goal.reps} onChangeText={(value) => updateExerciseGoal(selected.id, exercise.id, { reps: value })} placeholder="Ej. 8-12" keyboardType="numbers-and-punctuation" />
                </View>
                <LabeledInput label="Nota para este ejercicio en esta rutina" value={goal.notes} onChangeText={(value) => updateExerciseGoal(selected.id, exercise.id, { notes: value })} placeholder="Ej. Pausa al pecho" multiline />
              </View>;
            })}
          </Card>}
          <Text style={[styles.footerNote, { color: colors.muted }]}>Los objetivos y notas pertenecen a este bloque; la misma biblioteca de ejercicios puede tener otros objetivos en otra rutina.</Text>
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  columns: { gap: 22 }, wideColumns: { flexDirection: 'row', alignItems: 'flex-start' }, leftColumn: { gap: 14 }, rightColumn: { flex: 1, gap: 14, minWidth: 0 }, categoryList: { gap: 7, padding: 8, borderRadius: 16 }, categoryChip: { minHeight: 48, paddingHorizontal: 7, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 3 }, cardTitle: { fontWeight: '700', fontSize: 15 }, confirm: { borderRadius: 14, padding: 12, gap: 10 }, row: { flexDirection: 'row', alignItems: 'center', gap: 7 }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, libraryRow: { minHeight: 58, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 7, borderBottomWidth: 1 }, helper: { fontSize: 12, lineHeight: 17 }, empty: { paddingVertical: 12, fontSize: 13, textAlign: 'center', lineHeight: 20 }, pager: { paddingTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }, exerciseName: { flex: 1, fontSize: 14, fontWeight: '600' }, libraryExerciseName: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: '600' }, goalBlock: { paddingVertical: 14, gap: 9, borderBottomWidth: 1 }, goalInputs: { flexDirection: 'row', gap: 10 }, order: { width: 24, fontSize: 12, fontWeight: '600' }, goalPreview: { fontSize: 12, fontWeight: '700', marginTop: 3 }, footerNote: { fontSize: 12, lineHeight: 18 },
});
