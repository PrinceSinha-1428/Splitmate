import { useThemeColors } from "@/context/ThemeContext";
import { useEffect } from "react";
import { View, ActivityIndicator, Pressable } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "@/context/UserContext";

export default function AppTabs() {
  const c = useThemeColors();
  const GREEN = c.accent;
  const MUTED = c.muted;
  const insets = useSafeAreaInsets();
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
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: GREEN,
        tabBarInactiveTintColor: MUTED,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.line,
          height: 82 + insets.bottom,
          paddingTop: 10,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
        // A plain button: the default one draws a large grey ripple on
        // Android every time a tab is pressed.
        tabBarButton: ({
          children,
          onPress,
          onLongPress,
          style,
          accessibilityLabel,
          accessibilityState,
          testID,
        }) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={accessibilityState}
            testID={testID}
            onPress={onPress}
            onLongPress={onLongPress ?? undefined}
            style={style as StyleProp<ViewStyle>}
          >
            {children}
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" color={String(color ?? MUTED)} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="friends"
        options={{
          title: "Friends",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" color={String(color ?? MUTED)} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="add-expense"
        options={{
          title: "Add",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="add-circle"
              color={String(color ?? MUTED)}
              size={size + 5}
            />
          ),
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "700",
          },
        }}
      />

      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt" color={String(color ?? MUTED)} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="balances"
        options={{
          title: "Balances",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="wallet-outline"
              color={String(color ?? MUTED)}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}