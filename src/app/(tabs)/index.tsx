import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AppButton, Card, ConfirmDiscardAction, Page, PageHeading, PageTop, Pill, SectionTitle } from '@/components/design';
import { useFitness } from '@/state/fitness-context';
import { formatDate } from '@/utils/dates';
import { usePalette } from '@/hooks/use-palette';
import { formatWeight } from '@/utils/units';

// Incrementá este identificador y agregá un aviso cada vez que se implemente una actualización.
const CHANGELOG_ID = '1.0.0-update-history-2026-12-17';
const CHANGELOG_KEY = 'gymcora:changelog:last-seen';
const CHANGELOG_VERSIONS = [
  {
    version: '1.0.0',
    updates: [
      {
        date: '17 de diciembre de 2026',
        title: 'Cronómetro e historial de actualizaciones',
        items: [
          'Cronómetro opcional durante el entrenamiento, con pausa, reanudación y tiempo correcto al volver de segundo plano.',
          'Ahora se puede borrar un entrenamiento finalizado con confirmación y descartar una sesión en curso con una sola confirmación.',
          'Novedades ahora reúne los avisos anteriores en una lista agrupada por versión.',
        ],
      },
      {
        date: '9 de diciembre de 2026',
        title: 'Ajustes de interfaz',
        items: [
          'Ajustes visuales y reorganización de algunas secciones.',
          'Textos más claros y mejor legibilidad en rutinas e historial.',
        ],
      },
    ],
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const { history, metrics, activeWorkout, discardWorkout, weightUnit } = useFitness();
  const wide = Platform.OS === 'web' && width >= 850;
  const latest = metrics[metrics.length - 1];
  const [showChangelog, setShowChangelog] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(CHANGELOG_KEY).then((seenId) => {
      if (mounted && seenId !== CHANGELOG_ID) setShowChangelog(true);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const dismissChangelog = () => {
    setShowChangelog(false);
    void AsyncStorage.setItem(CHANGELOG_KEY, CHANGELOG_ID).catch(() => {});
  };

  return (
    <Page>
      <PageTop action={<Pressable accessibilityRole="button" accessibilityLabel="Abrir opciones" onPress={() => router.push('/opciones' as never)} style={({ pressed }) => [styles.optionsButton, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.75 : 1 }]}><Text style={{ color: colors.blue, fontSize: 23, lineHeight: 26 }}>⚙</Text></Pressable>} />
      <PageHeading eyebrow="Tu espacio de entrenamiento" title="¿Qué vas a hacer hoy?" subtitle="Registrá tus sesiones y seguí tu progreso en un solo lugar." />
      <View style={[styles.mainGrid, wide && styles.wideGrid]}>
        <View style={styles.primaryColumn}>
          <Card style={styles.heroCard}>
            <View style={{ gap: 8 }}>
              <Pill tone="green">{activeWorkout ? 'Sesión en curso' : 'Listo para empezar'}</Pill>
              <Text style={[styles.heroTitle, { color: colors.text }]}>{activeWorkout ? activeWorkout.categoryName : 'Un paso a la vez.'}</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{activeWorkout ? 'Volvé a tu entrenamiento y continuá donde lo dejaste.' : 'Elegí un bloque y registrá tu primera serie.'}</Text>
            </View>
            <AppButton onPress={() => router.push('/entrenamiento' as never)}>
              {activeWorkout ? 'Continuar entrenamiento' : 'Empezar entrenamiento'}
            </AppButton>
            {activeWorkout ? <ConfirmDiscardAction onDiscard={discardWorkout} editing={Boolean(activeWorkout && activeWorkout.source === 'user' && history.some((session) => session.id === activeWorkout.id))} /> : null}
            {!activeWorkout ? (
              <AppButton
                variant="secondary"
                onPress={() => router.push({ pathname: '/entrenamiento', params: { mode: 'previous' } } as never)}>
                Registrar entrenamiento anterior
              </AppButton>
            ) : null}
            <Text style={[styles.note, { color: colors.muted }]}>Registro rápido de series, repeticiones y peso.</Text>
          </Card>

          <View>
            <SectionTitle title="Accesos rápidos" />
            <View style={styles.quickGrid}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Registrar medida corporal"
                onPress={() => router.push('/medicion')}
                style={({ pressed }) => [styles.quickCard, { backgroundColor: colors.blueSoft, borderColor: colors.blue, opacity: pressed ? 0.78 : 1 }]}>
                <View style={styles.quickTop}>
                  <Text style={[styles.quickSymbol, { backgroundColor: colors.surface, color: colors.blue }]}>＋</Text>
                  <Text style={{ color: colors.blue, fontSize: 18, fontWeight: '700' }}>→</Text>
                </View>
                <Text style={[styles.quickTitle, { color: colors.text }]}>Registrar medida</Text>
                <Text style={[styles.quickBody, { color: colors.muted }]}>Peso corporal y % de grasa</Text>
                <Text style={[styles.quickAction, { color: colors.blue }]}>Abrir registro</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver progreso"
                onPress={() => router.push('/progreso')}
                style={({ pressed }) => [styles.quickCard, { backgroundColor: colors.greenSoft, borderColor: colors.green, opacity: pressed ? 0.78 : 1 }]}>
                <View style={styles.quickTop}>
                  <Text style={[styles.quickSymbol, { backgroundColor: colors.surface, color: colors.green }]}>↗</Text>
                  <Text style={{ color: colors.green, fontSize: 18, fontWeight: '700' }}>→</Text>
                </View>
                <Text style={[styles.quickTitle, { color: colors.text }]}>Ver progreso</Text>
                <Text style={[styles.quickBody, { color: colors.muted }]}>Fuerza</Text>
                <Text style={[styles.quickAction, { color: colors.green }]}>Abrir gráficos</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.secondaryColumn}>
          <Card style={styles.metricCard}>
            <View style={styles.inlineBetween}>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>Último peso corporal</Text>
              <Pill tone="green">LOCAL</Pill>
            </View>
            <View style={styles.inlineEnd}>
              <Text style={[styles.metricValue, { color: colors.text }]}>{latest ? formatWeight(latest.weight, weightUnit) : '—'}</Text>
              <Text style={[styles.metricUnit, { color: colors.muted }]}>{weightUnit}</Text>
            </View>
            <Text style={[styles.body, { color: colors.muted }]}>{latest ? formatDate(latest.date) : 'Sin mediciones'}</Text>
          </Card>
          <View>
            <SectionTitle title="Últimas sesiones" action={<Pressable onPress={() => router.push('/historial')}><Text style={{ color: colors.blue, fontWeight: '600' }}>Ver historial →</Text></Pressable>} />
            <Card style={{ paddingVertical: 4, gap: 0 }}>
              {history.slice(0, 3).map((item, index) => (
                <View key={item.id} style={[styles.historyItem, index < Math.min(history.length, 3) - 1 && { borderBottomColor: colors.line, borderBottomWidth: 1 }]}>
                  <View style={[styles.historyMark, { backgroundColor: colors.blueSoft }]}><Text style={{ color: colors.blue, fontWeight: '700' }}>↗</Text></View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.historyTitle, { color: colors.text }]}>{item.categoryName}</Text>
                    <Text style={[styles.historySubtitle, { color: colors.muted }]}>{formatDate(item.date)} · {item.exercises.length} ejercicios</Text>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => setShowChangelog(true)} style={styles.newsLink}><Text style={{ color: colors.blue, fontWeight: '600' }}>Novedades</Text></Pressable>
      <Modal visible={showChangelog} transparent animationType="fade" onRequestClose={dismissChangelog}>
        <View style={styles.modalBackdrop}>
          <Card style={[styles.newsCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[styles.newsTitle, { color: colors.text }]}>Novedades de Gymcora</Text>
            <ScrollView style={styles.newsScroll} contentContainerStyle={{ gap: 18 }}>
              {CHANGELOG_VERSIONS.map((release) => (
                <View key={release.version} style={{ gap: 12 }}>
                  <Text style={[styles.versionTitle, { color: colors.blue }]}>Versión {release.version}</Text>
                  {release.updates.map((update) => (
                    <View key={`${release.version}-${update.date}`} style={[styles.updateGroup, { borderTopColor: colors.line }]}>
                      <Text style={[styles.updateTitle, { color: colors.text }]}>{update.title}</Text>
                      <Text style={[styles.updateDate, { color: colors.muted }]}>{update.date}</Text>
                      <View style={{ gap: 8, marginTop: 8 }}>
                        {update.items.map((item) => <Text key={item} style={[styles.newsItem, { color: colors.text }]}>•  {item}</Text>)}
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
            <AppButton onPress={dismissChangelog}>Entendido</AppButton>
          </Card>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  mainGrid: { gap: 24 },
  optionsButton: { width: 48, height: 48, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  newsLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.48)' },
  newsCard: { width: '100%', maxWidth: 460, maxHeight: '85%' },
  newsScroll: { flexShrink: 1 },
  newsTitle: { fontSize: 21, fontWeight: '700' },
  versionTitle: { fontSize: 16, fontWeight: '700' },
  updateGroup: { borderTopWidth: 1, paddingTop: 12 },
  updateTitle: { fontSize: 14, fontWeight: '700' },
  updateDate: { fontSize: 12, marginTop: 3 },
  newsItem: { fontSize: 14, lineHeight: 21 },
  wideGrid: { flexDirection: 'row', alignItems: 'flex-start' },
  primaryColumn: { flex: 1.05, gap: 24 },
  secondaryColumn: { flex: 0.95, gap: 24 },
  heroCard: { padding: 22, gap: 18 },
  heroTitle: { fontSize: 25, lineHeight: 31, fontWeight: '700', letterSpacing: -0.7 },
  body: { fontSize: 14, lineHeight: 20 },
  note: { fontSize: 12, textAlign: 'center' },
  quickGrid: { flexDirection: 'row', gap: 12 },
  quickCard: { flex: 1, minHeight: 158, borderWidth: 1.5, borderRadius: 17, padding: 14, gap: 7 },
  quickTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  quickAction: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  quickSymbol: { width: 30, height: 30, textAlign: 'center', textAlignVertical: 'center', borderRadius: 10, overflow: 'hidden', fontWeight: '700', fontSize: 19 },
  quickTitle: { fontSize: 14, fontWeight: '600' },
  quickBody: { fontSize: 12, lineHeight: 17 },
  metricCard: { gap: 7 },
  inlineBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inlineEnd: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  cardLabel: { fontSize: 13, fontWeight: '600' },
  metricValue: { fontSize: 34, fontWeight: '700', letterSpacing: -1 },
  metricUnit: { fontSize: 14 },
  historyItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  historyMark: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  historyTitle: { fontSize: 14, fontWeight: '600' },
  historySubtitle: { fontSize: 12 },
});





