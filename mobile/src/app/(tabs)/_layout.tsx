import { useThemeColors } from "@/context/ThemeContext";
import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Tabs } from "expo-router";
import { useUser } from "@/context/UserContext";
import TabBar from "@/components/tab-bar";

export default function AppTabs() {
  const c = useThemeColors();
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.app,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color={c.accent} />
      </View>
    );
  }

  return (
    // Labels and icons for each tab live in components/tab-bar.
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="friends" />
      <Tabs.Screen name="add-expense" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="balances" />
    </Tabs>
  );
}
