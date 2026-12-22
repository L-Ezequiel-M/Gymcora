import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, View } from 'react-native';
import { AppButton, Card } from '@/components/design';
import { usePalette } from '@/hooks/use-palette';

function formatElapsed(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':');
}

export function RestTimerDock({ visible, sessionId, sidebar = false }: { visible: boolean; sessionId: string | null; sidebar?: boolean }) {
  const colors = usePalette();
  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [showResetValue, setShowResetValue] = useState(false);
  const [elapsedBeforeStart, setElapsedBeforeStart] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [clockNow, setClockNow] = useState(Date.now());
  const resetOpacity = useRef(new Animated.Value(0)).current;
  const hideZeroTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsed = elapsedBeforeStart + (running && startedAt !== null ? Math.max(0, clockNow - startedAt) : 0);

  useEffect(() => {
    if (hideZeroTimeout.current) clearTimeout(hideZeroTimeout.current);
    setRunning(false);
    setHasStarted(false);
    setShowResetValue(false);
    setElapsedBeforeStart(0);
    setStartedAt(null);
    setClockNow(Date.now());
    resetOpacity.setValue(0);
  }, [sessionId, resetOpacity]);

  useEffect(() => {
    if (!running) return;
    setClockNow(Date.now());
    const interval = setInterval(() => setClockNow(Date.now()), 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setClockNow(Date.now());
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [running]);

  useEffect(() => () => {
    if (hideZeroTimeout.current) clearTimeout(hideZeroTimeout.current);
  }, []);

  const start = () => {
    if (hideZeroTimeout.current) clearTimeout(hideZeroTimeout.current);
    setShowResetValue(false);
    setHasStarted(true);
    setClockNow(Date.now());
    setStartedAt(Date.now());
    setRunning(true);
  };

  const stop = () => {
    if (startedAt !== null) setElapsedBeforeStart((current) => current + Math.max(0, Date.now() - startedAt));
    setClockNow(Date.now());
    setStartedAt(null);
    setRunning(false);
  };

  const reset = () => {
    if (hideZeroTimeout.current) clearTimeout(hideZeroTimeout.current);
    setRunning(false);
    setHasStarted(false);
    setElapsedBeforeStart(0);
    setStartedAt(null);
    setClockNow(Date.now());
    setShowResetValue(true);
    resetOpacity.setValue(0);
    Animated.timing(resetOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    hideZeroTimeout.current = setTimeout(() => {
      Animated.timing(resetOpacity, { toValue: 0, duration: 320, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setShowResetValue(false);
      });
    }, 1000);
  };

  const showTime = hasStarted || showResetValue;

  return (
    <View pointerEvents={visible ? 'auto' : 'none'} style={[styles.dock, sidebar && styles.sidebarDock, !visible && { display: 'none' }]}>
      <Card style={[styles.panel, sidebar && styles.sidebarPanel, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {showTime ? (
          showResetValue && !hasStarted
            ? <Animated.Text style={[styles.time, { color: colors.text, opacity: resetOpacity }]}>{formatElapsed(0)}</Animated.Text>
            : <Animated.Text style={[styles.time, { color: colors.text }]}>{formatElapsed(elapsed)}</Animated.Text>
        ) : null}
        <View style={[styles.actions, sidebar && styles.sidebarActions]}>
          <AppButton style={sidebar ? styles.sidebarButton : hasStarted ? { flex: 1 } : styles.startButton} onPress={running ? stop : start}>
            {running ? 'Detener' : 'Iniciar'}
          </AppButton>
          {hasStarted ? <AppButton variant="secondary" style={sidebar ? styles.sidebarButton : { flex: 1 }} onPress={reset}>Restablecer</AppButton> : null}
        </View>
      </Card>
    </View>
  );
}

const styles = {
  dock: { width: '100%' as const, paddingHorizontal: 12, paddingTop: 8 },
  sidebarDock: { paddingHorizontal: 0, paddingTop: 10 },
  panel: { maxWidth: 520, width: '100%' as const, alignSelf: 'center' as const, gap: 8, padding: 10 },
  sidebarPanel: { padding: 9 },
  time: { textAlign: 'center' as const, fontSize: 24, fontWeight: '700' as const, fontVariant: ['tabular-nums'] as const, lineHeight: 30 },
  actions: { flexDirection: 'row' as const, justifyContent: 'center' as const, gap: 8 },
  sidebarActions: { flexDirection: 'column' as const },
  sidebarButton: { width: '100%' as const },
  startButton: { width: 164 },
};
