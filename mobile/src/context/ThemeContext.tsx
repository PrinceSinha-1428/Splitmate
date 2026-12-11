import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";
import { palettes, variant } from "../../theme/palettes";

export type ThemeMode = "light" | "dark";

// The palette for this build's look, as hex, for props that need a raw
// colour (icons, spinners, navigation bars).
const hex = (triplet: string) =>
  "#" +
  triplet
    .split(" ")
    .map((part) => Number(part).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

const toColors = (tokens: Record<string, string>) => ({
  app: hex(tokens.app),
  card: hex(tokens.card),
  line: hex(tokens.line),
  ink: hex(tokens.ink),
  inkSoft: hex(tokens["ink-soft"]),
  muted: hex(tokens.muted),
  accent: hex(tokens.accent),
  danger: hex(tokens.danger),
  good: hex(tokens.good),
});

const palette = {
  light: toColors(palettes[variant].light),
  dark: toColors(palettes[variant].dark),
};

export type ThemeColors = typeof palette.dark;

type ThemeContextType = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
  colors: ThemeColors;
};

const STORAGE_KEY = "theme_mode";

const ThemeContext = createContext<ThemeContextType | null>(null);

async function readStoredMode(): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem(STORAGE_KEY);
  }

  return AsyncStorage.getItem(STORAGE_KEY);
}

async function storeMode(mode: ThemeMode): Promise<void> {
  if (Platform.OS === "web") {
    localStorage.setItem(STORAGE_KEY, mode);
    return;
  }

  await AsyncStorage.setItem(STORAGE_KEY, mode);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { colorScheme, setColorScheme } = useColorScheme();
  // Light is the default; a saved choice overrides it.
  const [mode, setModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    readStoredMode()
      .then((stored) => {
        if (stored === "light" || stored === "dark") {
          setModeState(stored);
        }
      })
      .catch(() => {
        // Keep the default.
      });
  }, []);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    setColorScheme(next);
    storeMode(next).catch(() => {});
  };

  // Read the scheme NativeWind is actually rendering, not the requested
  // mode, so icon/tab-bar colors change in the same frame as the styles.
  const isDark = (colorScheme ?? mode) === "dark";

  return (
    <ThemeContext.Provider
      value={{
        mode,
        setMode,
        isDark,
        colors: isDark ? palette.dark : palette.light,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

export function useThemeColors(): ThemeColors {
  return useTheme().colors;
}
