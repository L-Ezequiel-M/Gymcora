import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View, useColorScheme } from 'react-native';
import { AppButton, Card, LabeledInput, Page, PageHeading, PageTop, Pill, SectionTitle } from '@/components/design';
import { useFitness } from '@/state/fitness-context';
import { usePalette } from '@/hooks/use-palette';
import { palette } from '@/theme';

const themes = [
  { value: 'system' as const, title: 'Dispositivo', detail: 'Seguir la preferencia del teléfono o navegador' },
  { value: 'light' as const, title: 'Claro', detail: 'Usar siempre el tema claro' },
  { value: 'dark' as const, title: 'Oscuro', detail: 'Usar siempre el tema oscuro' },
];
const palettes = [
  { value: 'ocean' as const, title: 'Océano', detail: 'Azules y turquesas' },
  { value: 'violet' as const, title: 'Violeta', detail: 'Tonos violetas' },
  { value: 'green' as const, title: 'Verde', detail: 'Verdes frescos' },
  { value: 'orange' as const, title: 'Naranja', detail: 'Tonos cálidos' },
  { value: 'turquoise' as const, title: 'Turquesa', detail: 'Azul profundo y turquesa' },
];

export default function OptionsScreen() {
  const router = useRouter();
  const colors = usePalette();
  const systemScheme = useColorScheme();
  const { themePreference, setThemePreference, colorPalette, setColorPalette, weightUnit, setWeightUnit, weightIncrement, repsIncrement, showRestTimer, setShowRestTimer, setWeightIncrement, setRepsIncrement, preferenceSaveError } = useFitness();
  const swatchPalette = palette[themePreference === 'system' ? systemScheme === 'dark' ? 'dark' : 'light' : themePreference];
  const [weightDraft, setWeightDraft] = useState(String(weightIncrement));
  const [repsDraft, setRepsDraft] = useState(String(repsIncrement));
  const [saved, setSaved] = useState(false);
  useEffect(() => { setWeightDraft(String(weightIncrement)); setRepsDraft(String(repsIncrement)); }, [weightIncrement, repsIncrement]);
  const validWeightIncrement = Number(weightDraft.replace(',', '.'));
  const validRepsIncrement = Number(repsDraft.replace(',', '.'));
  const canSave = Number.isFinite(validWeightIncrement) && validWeightIncrement > 0 && Number.isFinite(validRepsIncrement) && validRepsIncrement > 0;
  const save = () => {
    if (!canSave) return;
    setWeightIncrement(validWeightIncrement);
    setRepsIncrement(validRepsIncrement);
    setSaved(true);
  };

  return (
    <Page>
      <PageTop />
      <PageHeading eyebrow="Preferencias" title="Opciones" subtitle="Personalizá cómo se ve y cómo registrás los pesos y repeticiones." />
      <Card>
        <View style={styles.preferenceRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.choiceTitle, { color: colors.text }]}>Cronómetro durante el entrenamiento</Text>
            <Text style={[styles.helper, { color: colors.muted }]}>Mostrar controles de descanso mientras registrás una sesión.</Text>
          </View>
          <Switch
            accessibilityLabel="Cronómetro durante el entrenamiento"
            value={showRestTimer}
            onValueChange={setShowRestTimer}
            trackColor={{ false: colors.line, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
      </Card>
      <Card>
        <SectionTitle title="Tema" />
        <View style={styles.choiceList}>
          {themes.map((item) => {
            const active = themePreference === item.value;
            return <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { setThemePreference(item.value); setSaved(false); }} style={[styles.choice, { borderColor: active ? colors.blue : colors.line, backgroundColor: active ? colors.blueSoft : colors.surface }]}>
              <View style={{ flex: 1, gap: 3 }}><Text style={[styles.choiceTitle, { color: colors.text }]}>{item.title}</Text><Text style={[styles.helper, { color: colors.muted }]}>{item.detail}</Text></View>
              <Text style={{ color: active ? colors.blue : colors.muted, fontWeight: '700' }}>{active ? '●' : '○'}</Text>
            </Pressable>;
          })}
        </View>
      </Card>
      <Card>
        <SectionTitle title="Paleta de color" />
        <View style={styles.choiceList}>
          {palettes.map((item) => {
            const active = colorPalette === item.value;
            return <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { setColorPalette(item.value); setSaved(false); }} style={[styles.choice, { borderColor: active ? colors.blue : colors.line, backgroundColor: active ? colors.blueSoft : colors.surface }]}>
              <View style={{ flex: 1, gap: 3 }}><Text style={[styles.choiceTitle, { color: colors.text }]}>{item.title}</Text><Text style={[styles.helper, { color: colors.muted }]}>{item.detail}</Text></View>
              <View style={styles.swatches}>{[swatchPalette[item.value].primary, swatchPalette[item.value].accent, swatchPalette[item.value].chart].map((color, index) => <View key={index} style={[styles.swatch, { backgroundColor: color }]} />)}</View>
              <Text style={{ color: active ? colors.blue : colors.muted, fontWeight: '700' }}>{active ? '●' : '○'}</Text>
            </Pressable>;
          })}
        </View>
      </Card>
      <Card>
        <SectionTitle title="Unidad de peso" />
        <View style={styles.unitRow}>
          {(['kg', 'lb'] as const).map((unit) => <AppButton key={unit} variant={weightUnit === unit ? 'primary' : 'secondary'} onPress={() => { setWeightUnit(unit); setSaved(false); }} style={{ flex: 1 }}>{unit === 'kg' ? 'Kilogramos (kg)' : 'Libras (lb)'}</AppButton>)}
        </View>
        <Text style={[styles.helper, { color: colors.muted }]}>Los pesos se muestran en {weightUnit === 'kg' ? 'kilogramos' : 'libras'}; cambiar la unidad conserva el mismo valor físico.</Text>
      </Card>
      <Card>
        <SectionTitle title="Incrementos de los botones + y −" />
        <View style={styles.inputs}>
          <LabeledInput label={`Incremento de peso (${weightUnit})`} value={weightDraft} onChangeText={(value) => { setWeightDraft(value); setSaved(false); }} placeholder="2,5" keyboardType="decimal-pad" suffix={weightUnit} />
          <LabeledInput label="Incremento de repeticiones" value={repsDraft} onChangeText={(value) => { setRepsDraft(value); setSaved(false); }} placeholder="1" keyboardType="decimal-pad" suffix="reps" />
        </View>
        {!canSave ? <Text style={[styles.error, { color: colors.red }]}>Los incrementos deben ser números mayores que cero.</Text> : null}
        <AppButton onPress={save} disabled={!canSave}>Guardar incrementos</AppButton>
        {saved ? <Pill tone="green">Preferencias guardadas en este dispositivo</Pill> : null}
        {preferenceSaveError ? <Text style={[styles.error, { color: colors.red }]}>{preferenceSaveError}</Text> : null}
      </Card>
      <AppButton variant="secondary" onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/' as never); }}>Volver</AppButton>
    </Page>
  );
}

const styles = StyleSheet.create({ preferenceRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12 }, choiceList: { gap: 8 }, choice: { minHeight: 64, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }, choiceTitle: { fontSize: 15, fontWeight: '700' }, helper: { fontSize: 13, lineHeight: 18 }, swatches: { flexDirection: 'row', gap: 4 }, swatch: { width: 13, height: 13, borderRadius: 7 }, inputs: { flexDirection: 'row', gap: 12 }, unitRow: { flexDirection: 'row', gap: 8 }, error: { fontSize: 12, lineHeight: 17 } });
