import { useEffect } from "react";
import { Image, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { UserProvider, useUser } from "@/context/UserContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { variant } from "../../theme/palettes";
import "../../global.css";

// Same colour as the native splash in app.json, so the hand-over is seamless.
const SPLASH_BACKGROUND = variant === "moonrow" ? "#F1F2F5" : "#F3EFFF";

function RootNavigator() {
  const { user, loading } = useUser();
  const router = useRouter();
  const segments = useSegments();
  const { isDark } = useTheme();

  useEffect(() => {
    if (loading) return;

    const inTabs = String(segments[0]) === "(tabs)";
    const inAuth =  String(segments[0]) === "login" || String(segments[0]) === "register";


    if (!user && !inAuth) {
      router.replace("/login");
    } else if (user && !inTabs) {
      router.replace("/");
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      // Matches the native splash: the logo centred on the brand backdrop.
      <View
        style={{
          flex: 1,
          backgroundColor: SPLASH_BACKGROUND,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Image
          source={variant === "moonrow"
              ? require("../../assets/images/moonrow/splash-icon.png")
              : require("../../assets/images/splash-icon.png")}
          resizeMode="contain"
          style={{ width: 140, height: 140 }}
        />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <UserProvider>
        <SafeAreaProvider>
          <RootNavigator />
        </SafeAreaProvider>
      </UserProvider>
    </ThemeProvider>
  );
}