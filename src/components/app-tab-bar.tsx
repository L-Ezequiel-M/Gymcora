import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '@/hooks/use-palette';
import { useFitness } from '@/state/fitness-context';
import { RestTimerDock } from '@/components/rest-timer-dock';

const items = [
  { route: 'index', title: 'Inicio', symbol: '⌂' },
  { route: 'rutinas', title: 'Rutinas', symbol: '▤' },
  { route: 'entrenamiento', title: 'Entrenar', symbol: '＋' },
  { route: 'historial', title: 'Historial', symbol: '◷' },
  { route: 'progreso', title: 'Progreso', symbol: '⌁' },
];

type TabBarProps = {
  state: { index: number; routes: Array<{ name: string; key: string; params?: object }> };
  navigateToTab: (routeKey: string) => void;
};

export function AppTabBar({ state, navigateToTab }: TabBarProps) {
  const colors = usePalette();
  const { activeWorkout, editingSessionId, showRestTimer } = useFitness();
  const insets = useSafeAreaInsets();
  const web = Platform.OS === 'web';
  const { width } = useWindowDimensions();
  const desktop = web && width >= 760;
  const timerActive = showRestTimer && Boolean(activeWorkout) && !editingSessionId && state.routes[state.index]?.name === 'entrenamiento';
  const timerVisible = timerActive && !desktop;
  const sidebarTimerVisible = timerActive && desktop;
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (event) => setKeyboardHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const navigationItems = items.map((item) => {
    const index = state.routes.findIndex((route) => route.name === item.route);
    const route = state.routes[index];
    const selected = state.index === index;
    return (
      <Pressable
        key={item.route}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => {
          if (!selected && route) navigateToTab(route.key);
        }}
        style={({ pressed }) => [
          styles.item,
          desktop
            ? { minHeight: 48, flexDirection: 'row', justifyContent: 'flex-start', gap: 12, paddingHorizontal: 12, marginVertical: 3 }
            : { minWidth: 58, flexDirection: 'column', gap: 2, paddingHorizontal: 8, paddingVertical: 2 },
          selected && { backgroundColor: colors.blueSoft },
          pressed && { opacity: 0.75 },
        ]}>
        <Text style={[styles.symbol, { color: selected ? colors.blue : colors.muted }]}>{item.symbol}</Text>
        <Text style={[styles.label, { color: selected ? colors.blue : colors.muted, fontWeight: selected ? '700' : '500' }]}>{item.title}</Text>
      </Pressable>
    );
  });

  if (desktop) return (
    <View style={[styles.bar, { position: 'absolute', left: 0, top: 0, bottom: 0, width: 232, borderRightWidth: 1, paddingTop: 34, paddingHorizontal: 18, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Text style={[styles.brand, { color: colors.text }]}>Gymcora</Text>
      {navigationItems}
      <View style={styles.desktopFooter}>
        <RestTimerDock sidebar visible={sidebarTimerVisible} sessionId={activeWorkout && !editingSessionId ? activeWorkout.id : null} />
        <View style={[styles.note, { borderColor: colors.line }]}>
          <Text style={[styles.noteTitle, { color: colors.text }]}>Datos locales</Text>
          <Text style={[styles.noteText, { color: colors.muted }]}>Tus datos se guardan en este dispositivo.</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.mobileDock, Platform.OS === 'android' && { transform: [{ translateY: -keyboardHeight }] }]}>
      <RestTimerDock visible={timerVisible} sessionId={activeWorkout && !editingSessionId ? activeWorkout.id : null} />
      <View style={[styles.bar, styles.mobileBar, { backgroundColor: colors.surface, borderColor: colors.line, paddingBottom: 10 + insets.bottom }]}>
        {navigationItems}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'relative', zIndex: 5, alignItems: 'center' },
  mobileDock: { position: 'relative', zIndex: 5, width: '100%' },
  mobileBar: { borderTopWidth: 1, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-around' },
  brand: { fontSize: 21, fontWeight: '700', letterSpacing: -0.8, marginLeft: 12, marginBottom: 34 },
  item: { borderRadius: 13, alignItems: 'center' },
  symbol: { fontSize: 19, lineHeight: 24 },
  label: { fontSize: 11 },
  desktopFooter: { marginTop: 'auto' },
  note: { borderTopWidth: 1, paddingTop: 16, marginBottom: 20, gap: 6 },
  noteTitle: { fontWeight: '600', fontSize: 13 },
  noteText: { fontSize: 12, lineHeight: 17 },
});






