import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';
export type WeightUnit = 'kg' | 'lb';
export type ColorPaletteName = 'ocean' | 'violet' | 'green' | 'orange' | 'turquoise';
export type AppPreferences = { theme: ThemePreference; colorPalette: ColorPaletteName; weightUnit: WeightUnit; weightIncrement: number; repsIncrement: number; showRestTimer: boolean };
type PreferencesContextType = AppPreferences & { ready: boolean; saveError: string | null; setTheme: (value: ThemePreference) => void; setColorPalette: (value: ColorPaletteName) => void; setWeightUnit: (value: WeightUnit) => void; setWeightIncrement: (value: number) => void; setRepsIncrement: (value: number) => void; setShowRestTimer: (value: boolean) => void };
const KEY = 'entrena.preferences.v1';
const defaults: AppPreferences = { theme: 'system', colorPalette: 'ocean', weightUnit: 'kg', weightIncrement: 2.5, repsIncrement: 1, showRestTimer: true };
const PreferencesContext = createContext<PreferencesContextType | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [canPersist, setCanPersist] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(KEY).then((raw) => {
      if (cancelled) return;
      if (raw) {
        const saved = JSON.parse(raw) as Partial<AppPreferences>;
        setPreferences({
          theme: saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system',
          colorPalette: saved.colorPalette === 'violet' || saved.colorPalette === 'green' || saved.colorPalette === 'orange' || saved.colorPalette === 'turquoise' ? saved.colorPalette : 'ocean',
          weightUnit: saved.weightUnit === 'lb' ? 'lb' : 'kg',
          weightIncrement: Number.isFinite(saved.weightIncrement) && (saved.weightIncrement ?? 0) > 0 ? saved.weightIncrement! : 2.5,
          repsIncrement: Number.isFinite(saved.repsIncrement) && (saved.repsIncrement ?? 0) > 0 ? saved.repsIncrement! : 1,
          showRestTimer: typeof saved.showRestTimer === 'boolean' ? saved.showRestTimer : true,
        });
      }
      setCanPersist(true);
      setReady(true);
    }).catch((error: unknown) => {
      if (!cancelled) {
        setSaveError(error instanceof Error ? error.message : 'No se pudieron leer las opciones guardadas.');
        setReady(true);
      }
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (ready && canPersist) {
      void AsyncStorage.setItem(KEY, JSON.stringify(preferences))
        .then(() => setSaveError(null))
        .catch((error: unknown) => setSaveError(error instanceof Error ? error.message : 'No se pudieron guardar las opciones.'));
    }
  }, [ready, canPersist, preferences]);
  const value: PreferencesContextType = {
    ...preferences, ready, saveError,
    setTheme: (theme) => setPreferences((current) => ({ ...current, theme })),
    setColorPalette: (colorPalette) => setPreferences((current) => ({ ...current, colorPalette })),
    setWeightUnit: (weightUnit) => setPreferences((current) => ({ ...current, weightUnit })),
    setWeightIncrement: (weightIncrement) => setPreferences((current) => ({ ...current, weightIncrement })),
    setRepsIncrement: (repsIncrement) => setPreferences((current) => ({ ...current, repsIncrement })),
    setShowRestTimer: (showRestTimer) => setPreferences((current) => ({ ...current, showRestTimer })),
  };
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences debe usarse dentro de PreferencesProvider');
  return value;
}
