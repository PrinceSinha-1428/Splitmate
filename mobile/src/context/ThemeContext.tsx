import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";

export type ThemeMode = "light" | "dark";

// Same palette as global.css, for props that need a raw color
// (icons, spinners, navigation bars).
const palette = {
  light: {
    app: "#F3EFFF",
    card: "#FFFFFF",
    line: "#E4DCFA",
    inkSoft: "#373255",
    muted: "#706A8C",
    accent: "#2B4BFF",
    danger: "#E11D48",
    good: "#059669",
  },
  dark: {
    app: "#0D0C1C",
    card: "#17152E",
    line: "#242146",
    inkSoft: "#DCD7F5",
    muted: "#A09BC3",
    accent: "#5C78FF",
    danger: "#FB7185",
    good: "#34D399",
  },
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
