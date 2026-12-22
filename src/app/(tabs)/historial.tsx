import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AppButton, Card, Page, PageHeading, PageTop, Pill, SectionTitle } from '@/components/design';
import { useFitness } from '@/state/fitness-context';
import { usePalette } from '@/hooks/use-palette';
import { formatDate } from '@/utils/dates';
import { formatWeight } from '@/utils/units';

export default function HistoryScreen() {
  const router = useRouter();
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 760;
  const { history, activeWorkout, editingSessionId, beginEditSession, deleteHistorySession, weightUnit } = useFitness();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <Page>
      <PageTop />
      <PageHeading eyebrow="Tu actividad" title="Historial" subtitle="Volvé a consultar tus entrenamientos anteriores. Los registros guardados conservan su bloque y ejercicios." />
      <Card style={styles.tableCard}>
        <View style={styles.tableHeading}>
          <SectionTitle title="Sesiones anteriores" />
          <Pill>{history.length} sesiones</Pill>
        </View>
        {wide ? (
          <View style={[styles.row, styles.headerRow, { borderBottomColor: colors.line }]}>
            <Text style={[styles.headerCell, { flex: 1.1, color: colors.muted }]}>SESIÓN</Text>
            <Text style={[styles.headerCell, { flex: 1, color: colors.muted }]}>FECHA</Text>
            <Text style={[styles.headerCell, { flex: 0.7, color: colors.muted }]}>EJERCICIOS</Text>
            <Text style={{ width: 70 }} />
          </View>
        ) : null}
        {history.map((item) => {
          const expanded = expandedId === item.id;
          return (
            <View key={item.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => { setExpandedId(expanded ? null : item.id); setConfirmDeleteId(null); }}
                style={[styles.historyRow, wide && styles.wideHistoryRow, { borderBottomColor: colors.line }]}>
                <View style={styles.dateCell}>
                  <View style={[styles.mark, { backgroundColor: colors.blueSoft }]}><Text style={{ color: colors.blue, fontWeight: '700' }}>↗</Text></View>
                  <View style={{ gap: 3 }}>
                    <Text style={[styles.category, { color: colors.text }]}>{item.categoryName}</Text>
                    {!wide ? <Text style={[styles.detail, { color: colors.muted }]}>{formatDate(item.date)} · {item.exercises.length} ejercicios</Text> : null}
                  </View>
                </View>
                {wide ? (
                  <>
                    <Text style={[styles.cell, { flex: 1, color: colors.muted }]}>{formatDate(item.date)}</Text>
                    <Text style={[styles.cell, { flex: 0.7, color: colors.text }]}>{item.exercises.length} ejercicios</Text>
                  </>
                ) : null}
                <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: colors.muted }}>{expanded ? '⌃' : '⌄'}</Text>
                </View>
              </Pressable>
              {expanded ? (
                <View style={[styles.details, { backgroundColor: colors.surfaceSoft }]}>
                  {item.exercises.map((exercise, index) => (
                    <View key={exercise.id || exercise.name + index} style={styles.detailRow}>
                      <Text style={[styles.detailName, { color: colors.text }]}>{exercise.name}</Text>
                      <Text style={[styles.detailSets, { color: colors.muted }]}>
                        {exercise.sets.map((set) => (set.reps ?? '—') + ' reps · ' + (set.weight === null ? '—' : formatWeight(set.weight, weightUnit)) + ' ' + weightUnit).join('  /  ')}
                      </Text>
                    </View>
                  ))}
                  {editingSessionId === item.id ? (
                    <Text style={[styles.detail, { color: colors.muted }]}>Guardá o cancelá la edición antes de eliminar este entrenamiento.</Text>
                  ) : activeWorkout ? (
                    <Text style={[styles.detail, { color: colors.muted }]}>Terminá la sesión en curso antes de editar otro entrenamiento.</Text>
                  ) : (
                    <AppButton
                      variant="secondary"
                      onPress={() => { beginEditSession(item.id); router.push('/entrenamiento' as never); }}>
                      Editar sesión
                    </AppButton>
                  )}
                  {editingSessionId === item.id ? null : confirmDeleteId === item.id ? (
                    <View style={[styles.deleteConfirmation, { borderColor: colors.red, backgroundColor: colors.surface }]}>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>¿Eliminar “{item.categoryName}” del {formatDate(item.date)}?</Text>
                      <Text style={[styles.detail, { color: colors.muted }]}>Se borrarán del historial este entrenamiento y sus series. Las rutinas, los demás entrenamientos y las medidas corporales se conservarán.</Text>
                      <View style={styles.deleteActions}>
                        <AppButton variant="secondary" onPress={() => setConfirmDeleteId(null)}>Cancelar</AppButton>
                        <AppButton variant="danger" onPress={() => { deleteHistorySession(item.id); setConfirmDeleteId(null); setExpandedId(null); }}>Eliminar entrenamiento</AppButton>
                      </View>
                    </View>
                  ) : (
                    <AppButton variant="danger" onPress={() => setConfirmDeleteId(item.id)}>Eliminar entrenamiento</AppButton>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  tableCard: { gap: 4 },
  tableHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  headerRow: { minHeight: 38, borderBottomWidth: 1 },
  headerCell: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  historyRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, gap: 12 },
  wideHistoryRow: { minHeight: 64 },
  dateCell: { flex: 1.1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  mark: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  category: { fontSize: 14, fontWeight: '600' },
  detail: { fontSize: 12 },
  cell: { fontSize: 13 },
  details: { margin: 8, marginTop: 0, borderRadius: 13, padding: 12, gap: 9 },
  deleteConfirmation: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 9 },
  deleteActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  detailRow: { flexDirection: 'column', alignItems: 'stretch', gap: 5 },
  detailName: { fontSize: 13, fontWeight: '600' },
  detailSets: { width: '100%', fontSize: 12 },
  footnote: { fontSize: 12, lineHeight: 17, marginTop: 10 },
});




