import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { UserProvider, useUser } from "@/context/UserContext";
import "../../global.css";

function RootNavigator() {
  const { user, loading } = useUser();
  const router = useRouter();
  const segments = useSegments();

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
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B1220",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color="#35D07F" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <UserProvider>
      <SafeAreaProvider>
        <RootNavigator />
      </SafeAreaProvider>
    </UserProvider>
  );
}