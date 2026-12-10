import { useEffect } from "react";
import { Image, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { UserProvider, useUser } from "@/context/UserContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import "../../global.css";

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
      // Full-screen branded splash shown after the native splash hides.
      <View style={{ flex: 1, backgroundColor: "#01282B" }}>
        <Image
          source={require("../../assets/images/splash-icon.png")}
          resizeMode="cover"
          style={{ width: "100%", height: "100%" }}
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