import { useState, type ReactNode, type RefObject } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '@/hooks/use-palette';
import { useFitness } from '@/state/fitness-context';

export function Page({ children, insetWebNav = true, scrollRef }: { children: ReactNode; insetWebNav?: boolean; scrollRef?: RefObject<ScrollViewInstance | null> }) {
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = Platform.OS === 'web' && width >= 760;
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        style={[styles.page, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.pageContent,
          {
            paddingLeft: desktop && insetWebNav ? 252 : 20,
            paddingRight: desktop ? 36 : 20,
            paddingTop: desktop ? 32 : Math.max(18, insets.top + 8),
            paddingBottom: Math.max(112, insets.bottom + 80),
          },
        ]}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled">
        <View style={[styles.content, desktop && { maxWidth: 1180 }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function PageTop({ compact, action }: { compact?: boolean; action?: ReactNode }) {
  const colors = usePalette();
  const { saveError } = useFitness();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 760;
  return (
    <View style={[styles.pageTop, compact && { marginBottom: 14 }]}>
      {desktop ? <View /> : <Text style={[styles.brand, { color: colors.text }]}>Gymcora</Text>}
      {saveError ? <Text style={[styles.saveError, { color: colors.red }]}>{saveError}</Text> : null}
      {action}
    </View>
  );
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  const colors = usePalette();
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={[styles.eyebrow, { color: colors.muted }]}>{eyebrow}</Text> : null}
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  const colors = usePalette();
  return (
    <View style={styles.sectionTitle}>
      <Text style={[styles.sectionText, { color: colors.text }]}>{title}</Text>
      {action}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = usePalette();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }, style]}>{children}</View>;
}

export function AppButton({
  children,
  onPress,
  variant = 'primary',
  disabled,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const colors = usePalette();
  const backgroundColor = variant === 'primary'
    ? colors.primary
    : variant === 'danger'
      ? colors.red
      : variant === 'secondary'
        ? colors.surface
        : 'transparent';
  const color = variant === 'primary' || variant === 'danger' ? '#FFFFFF' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor: colors.line, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
        variant === 'secondary' && styles.secondaryButton,
        variant === 'quiet' && styles.quietButton,
        style,
      ]}>
      {typeof children === 'string'
        ? <Text style={[styles.buttonText, { color }]}>{children}</Text>
        : children}
    </Pressable>
  );
}

export function Pill({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'green' | 'neutral' }) {
  const colors = usePalette();
  const backgroundColor = tone === 'green' ? colors.greenSoft : tone === 'blue' ? colors.blueSoft : colors.surfaceSoft;
  const color = tone === 'green' ? colors.green : tone === 'blue' ? colors.blue : colors.muted;
  return <View style={[styles.pill, { backgroundColor }]}><Text style={[styles.pillText, { color }]}>{children}</Text></View>;
}

export function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  autoFocus,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  suffix?: string;
  autoFocus?: boolean;
  multiline?: boolean;
}) {
  const colors = usePalette();
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.muted }]}>{label}</Text>
      <View style={[styles.inputShell, { backgroundColor: colors.surface, borderColor: colors.line }, multiline && { alignItems: 'flex-start', paddingVertical: 8 }]}>
        <TextInput
          accessibilityLabel={label}
          autoFocus={autoFocus}
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text }, multiline && { minHeight: 64, textAlignVertical: 'top' }]}
          value={value}
        />
        {suffix ? <Text style={[styles.suffix, { color: colors.muted }]}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function StepperInput({
  label, value, onChangeText, onDecrease, onIncrease, placeholder, keyboardType, suffix,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onDecrease: () => void;
  onIncrease: () => void;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  suffix?: string;
}) {
  const colors = usePalette();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <Text style={[styles.inputLabel, { color: colors.muted }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Disminuir ${label.toLocaleLowerCase()}`} onPress={onDecrease} style={({ pressed }) => ({ width: 38, height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ color: colors.text, fontSize: 21, fontWeight: '600' }}>−</Text>
        </Pressable>
        <View style={[styles.inputShell, { flex: 1, minWidth: 48, paddingHorizontal: 7, backgroundColor: colors.surface, borderColor: colors.line }]}>
          <TextInput accessibilityLabel={label} keyboardType={keyboardType} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, textAlign: 'center', paddingVertical: 8 }]} value={value} />
          {suffix ? <Text style={[styles.suffix, { marginLeft: 2, color: colors.muted }]}>{suffix}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Aumentar ${label.toLocaleLowerCase()}`} onPress={onIncrease} style={({ pressed }) => ({ width: 38, height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ color: colors.text, fontSize: 21, fontWeight: '600' }}>＋</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function IconButton({
  label,
  symbol,
  onPress,
  tone = 'normal',
}: {
  label: string;
  symbol: string;
  onPress: () => void;
  tone?: 'normal' | 'danger';
}) {
  const colors = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { borderColor: colors.line, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Text style={{ color: tone === 'danger' ? colors.red : colors.muted, fontSize: 17, fontWeight: '600' }}>{symbol}</Text>
    </Pressable>
  );
}

export function ConfirmDiscardAction({ onDiscard, editing = false }: { onDiscard: () => void; editing?: boolean }) {
  const colors = usePalette();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const title = editing ? 'Descartar cambios de edición' : 'Descartar sesión';
  if (step === 0) return <AppButton variant="quiet" onPress={() => setStep(1)}>{title}</AppButton>;
  if (!editing) return (
    <Card style={{ gap: 9, borderColor: colors.red }}>
      <Text style={{ color: colors.text, fontWeight: '700' }}>¿Descartar la sesión en curso?</Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>Se eliminarán esta sesión y sus datos sin finalizar. No se puede deshacer. Tus entrenamientos guardados y rutinas no se modificarán.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <AppButton variant="secondary" onPress={() => setStep(0)}>Cancelar</AppButton>
        <AppButton variant="danger" onPress={onDiscard}>Descartar sesión</AppButton>
      </View>
    </Card>
  );
  return (
    <Card style={{ gap: 9, borderColor: colors.red }}>
      <Text style={{ color: colors.text, fontWeight: '700' }}>{step === 1 ? '¿Querés continuar?' : 'Esta acción no se puede deshacer.'}</Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>{step === 1
        ? editing ? 'Se descartarán los cambios hechos en esta edición; el registro original del historial permanece.' : 'Se eliminarán la sesión en curso y sus datos sin finalizar.'
        : editing ? 'Confirmá solo si querés borrar los cambios actuales y dejar intacta la sesión original.' : 'Se eliminarán la sesión en curso y sus datos sin finalizar. No se borrarán tus otros entrenamientos ni rutinas.'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <AppButton variant="secondary" onPress={() => setStep(0)}>{step === 1 ? 'Cancelar' : 'Conservar sesión'}</AppButton>
        {step === 1
          ? <AppButton variant="danger" onPress={() => setStep(2)}>Continuar</AppButton>
          : <AppButton variant="danger" onPress={onDiscard}>Descartar definitivamente</AppButton>}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { flexGrow: 1, alignItems: 'center' },
  content: { width: '100%', gap: 22 },
  pageTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  brand: { fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  saveError: { flex: 1, textAlign: 'center', fontSize: 11, marginHorizontal: 8 },
  heading: { gap: 6, marginBottom: 2 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -1, lineHeight: 36 },
  subtitle: { fontSize: 14, lineHeight: 20, maxWidth: 620 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  sectionText: { fontSize: 17, fontWeight: '600', letterSpacing: -0.25 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  button: { minHeight: 50, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  secondaryButton: { borderWidth: 1 },
  quietButton: { paddingHorizontal: 10 },
  buttonText: { fontSize: 15, fontWeight: '600' },
  pill: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 11, fontWeight: '700' },
  inputGroup: { flex: 1, gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: '600' },
  inputShell: { minHeight: 50, borderWidth: 1, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 },
  input: { flex: 1, minWidth: 0, paddingVertical: 10, fontSize: 16 },
  suffix: { fontSize: 13, marginLeft: 8 },
  iconButton: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});





