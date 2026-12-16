import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppButton, Card, LabeledInput, Page, PageHeading, PageTop, Pill, SectionTitle } from '@/components/design';
import { TrendChart } from '@/components/trend-chart';
import { useFitness } from '@/state/fitness-context';
import { usePalette } from '@/hooks/use-palette';
import { formatDate } from '@/utils/dates';
import { kgToDisplay } from '@/utils/units';

export default function ProgressScreen() {
  const colors = usePalette();
  const params = useLocalSearchParams<{ exerciseIds?: string; sessionId?: string }>();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 900;
  const { metrics, history, exercises, weightUnit } = useFitness();
  const [query, setQuery] = useState('');
  const [selectedExerciseIds, setSelectedExerciseIds] = useState<string[]>([]);
  const autoSelectedSession = useRef<string | null>(null);
  useEffect(() => {
    if (!params.sessionId || autoSelectedSession.current === params.sessionId) return;
    autoSelectedSession.current = params.sessionId;
    const ids = (params.exerciseIds ?? '').split(',').filter(Boolean);
    setSelectedExerciseIds([...new Set(ids)]);
  }, [params.exerciseIds, params.sessionId]);
  const weightPoints = [...metrics].sort((a,b) => a.date.localeCompare(b.date)).map((metric) => ({ label: formatDate(metric.date), value: kgToDisplay(metric.weight, weightUnit) }));
  const fatPoints = [...metrics].sort((a,b) => a.date.localeCompare(b.date)).flatMap((metric) => metric.bodyFat === null ? [] : [{ label: formatDate(metric.date), value: metric.bodyFat }]);
  const strengthData = useMemo(() => {
    const recordedIds = new Set(history.flatMap((session) => session.exercises.filter((item) => item.sets.some((set) => set.weight !== null && set.reps !== null)).map((item) => item.exerciseId)));
    const available = exercises.filter((exercise) => !exercise.deletedAt && recordedIds.has(exercise.id));
    const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
    const matches = query.trim() ? available.filter((exercise) => normalize(exercise.name).includes(normalize(query))) : [];
    const graphs = selectedExerciseIds.map((id) => {
      const selected = exercises.find((exercise) => exercise.id === id)
        ?? history.flatMap((session) => session.exercises).find((item) => item.exerciseId === id);
      const points = history.map((session) => {
        const sets = session.exercises.filter((item) => item.exerciseId === id).flatMap((item) => item.sets).filter((set) => set.weight !== null && set.reps !== null);
        if (!sets.length) return null;
        const best = sets.reduce((winner, set) => set.weight! > winner.weight! || (set.weight === winner.weight && set.reps! > winner.reps!) ? set : winner);
        return { label: formatDate(session.date), value: kgToDisplay(best.weight!, weightUnit), detail: `${best.reps} reps`, sort: session.date };
      }).filter((point): point is NonNullable<typeof point> => point !== null).sort((a,b) => a.sort.localeCompare(b.sort));
      return { id, name: selected?.name ?? 'Ejercicio eliminado', points: points.map(({ sort: _sort, ...point }) => point) };
    });
    return { available, matches: matches.filter((exercise) => !selectedExerciseIds.includes(exercise.id)), graphs };
  }, [history, exercises, query, selectedExerciseIds, weightUnit]);

  return (
    <Page>
      <PageTop />
      <PageHeading eyebrow="Tendencias" title="Tu progreso" subtitle="Gráficos sencillos para seguir tu fuerza y tus medidas a lo largo del tiempo." />
      <View style={[styles.chartGrid, wide && styles.wideChartGrid]}>
        <Card style={styles.chartCard}>
          <View style={styles.cardHeader}><SectionTitle title="Peso corporal" /><Pill>LOCAL</Pill></View>
          {weightPoints.length ? <TrendChart points={weightPoints} suffix={` ${weightUnit}`} /> : <Text style={[styles.empty, { color: colors.muted }]}>Todavía no hay registros de peso.</Text>}
        </Card>
        <Card style={styles.chartCard}>
          <View style={styles.cardHeader}><SectionTitle title="Grasa corporal" /><Pill>LOCAL</Pill></View>
          {fatPoints.length ? <TrendChart points={fatPoints} suffix="%" color={colors.green} /> : <Text style={[styles.empty, { color: colors.muted }]}>Todavía no hay registros de grasa corporal.</Text>}
        </Card>
      </View>
      <Card style={styles.chartCard}>
        <View style={{ gap: 5 }}><Text style={[styles.cardTitle, { color: colors.text }]}>Progreso de fuerza</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Buscá un ejercicio con series registradas para ver su mejor serie en cada sesión.</Text></View>
        <LabeledInput label="Buscar ejercicio" value={query} onChangeText={setQuery} placeholder="Escribí para buscar" />
        {selectedExerciseIds.length ? <AppButton variant="secondary" style={{ alignSelf: 'flex-start' }} onPress={() => setSelectedExerciseIds([])}>Limpiar filtros</AppButton> : null}
        {selectedExerciseIds.length ? <View style={styles.tags}>{selectedExerciseIds.map((id, index) => {
          const graph = strengthData.graphs.find((item) => item.id === id);
          if (!graph) return null;
          return <View key={id} style={[styles.tag, { backgroundColor: index % 2 ? colors.accentSoft : colors.blueSoft, borderColor: index % 2 ? colors.accent : colors.blue }]}>
            <Text numberOfLines={1} style={{ color: index % 2 ? colors.accent : colors.blue, fontWeight: '700', flexShrink: 1 }}>{graph.name}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${graph.name}`} onPress={() => setSelectedExerciseIds((current) => current.filter((item) => item !== id))} hitSlop={8}><Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>×</Text></Pressable>
          </View>;
        })}</View> : null}
        {query.trim() ? <View style={styles.matches}>
          {strengthData.matches.map((exercise) => <Pressable key={exercise.id} onPress={() => { setSelectedExerciseIds((current) => current.includes(exercise.id) ? current : [...current, exercise.id]); setQuery(''); }} style={[styles.match, { borderColor: colors.line }]}><Text style={{ color: colors.text, fontWeight: '600' }}>{exercise.name}</Text><Text style={{ color: colors.blue }}>Agregar +</Text></Pressable>)}
          {!strengthData.matches.length ? <Text style={[styles.empty, { color: colors.muted }]}>No hay ejercicios con registros que coincidan.</Text> : null}
        </View> : strengthData.available.length === 0 ? <Text style={[styles.empty, { color: colors.muted }]}>Todavía no hay series completas de peso y repeticiones para mostrar.</Text> : <Text style={[styles.empty, { color: colors.muted }]}>Empezá a escribir para buscar entre {strengthData.available.length} ejercicios con registros.</Text>}
        {strengthData.graphs.map((graph) => <View key={graph.id} style={[styles.exerciseChart, { borderTopColor: colors.line }]}><SectionTitle title={graph.name} />{graph.points.length >= 2 ? <TrendChart points={graph.points} suffix={` ${weightUnit}`} /> : <Text style={[styles.empty, { color: colors.muted }]}>{graph.points.length === 1 ? 'Hay una sola sesión registrada. Necesitás otra para comparar el progreso.' : 'Este ejercicio todavía no tiene datos para graficar.'}</Text>}</View>)}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({ chartGrid: { gap: 14 }, wideChartGrid: { flexDirection: 'row' }, chartCard: { flex: 1, gap: 12, minWidth: 0 }, cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, cardTitle: { fontSize: 16, fontWeight: '700' }, subtitle: { fontSize: 12, lineHeight: 18 }, empty: { paddingVertical: 12, fontSize: 13, lineHeight: 19 }, matches: { gap: 6 }, match: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, paddingHorizontal: 4 }, tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, tag: { minHeight: 38, maxWidth: '100%', borderWidth: 1, borderRadius: 20, paddingLeft: 12, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }, exerciseChart: { gap: 9, borderTopWidth: 1, paddingTop: 12 } });
