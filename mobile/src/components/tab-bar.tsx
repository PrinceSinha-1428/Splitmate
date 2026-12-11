import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppIcon from "@/components/app-icon";
import type { AppIconName } from "@/components/app-icon";
import { useThemeColors } from "@/context/ThemeContext";
import { variant } from "../../theme/palettes";

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const TABS: Record<string, { label: string; icon: AppIconName }> = {
  index: { label: "Home", icon: "home" },
  friends: { label: "Friends", icon: "people" },
  "add-expense": { label: "Add", icon: "add" },
  activity: { label: "Activity", icon: "receipt" },
  balances: { label: "Balances", icon: "balance" },
};

/**
 * A floating pill instead of the stock bar: the selected tab opens into a
 * tinted capsule with its label, the others stay as icons, and "Add" is a
 * solid blue tile in the middle.
 */
export default function TabBar({
  state,
  emitter,
  navigateToTab,
}: TabBarProps) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();

  // MoonRow look: a flat white bar with small line icons and labels; the
  // selected tab turns orange.
  if (variant === "moonrow") {
    return (
      <View
        className="flex-row border-t border-line bg-card px-2 pt-2"
        style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      >
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;

          const focused = state.index === index;
          const tint = focused ? c.accent : c.muted;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });

                if (!focused && !event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}
              className="flex-1 items-center py-1.5 active:opacity-70"
            >
              <AppIcon name={tab.icon} size={22} color={tint} />
              <Text
                className="mt-1 text-[10px] font-semibold"
                style={{ color: tint }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View
      className="bg-app px-4 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 18) }}
    >
      <View className="h-[68px] flex-row items-center rounded-[34px] border border-line bg-card px-2 shadow-lg shadow-accent/20">
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;

          const focused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          if (route.name === "add-expense") {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel="Add expense"
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                className="flex-1 items-center active:opacity-80"
              >
                <AppIcon name="add" size={42} />
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              style={{ flex: focused ? 1.7 : 1 }}
              className="items-center active:opacity-70"
            >
              {/* The pill is always a real, clipped native view and its tint
                  layer is always mounted, only faded. Toggling the
                  background on and off let Android flatten the view while
                  unselected and recreate it without its radius (seen after
                  visiting the Add tab), leaving a square highlight.
                  24 = half of h-12, a true pill. */}
              <View
                collapsable={false}
                className="h-12 flex-row items-center justify-center"
                style={{
                  borderRadius: 24,
                  overflow: "hidden",
                  paddingHorizontal: focused ? 14 : 8,
                }}
              >
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    borderRadius: 24,
                    backgroundColor: `${c.accent}1A`,
                    opacity: focused ? 1 : 0,
                  }}
                />
                <AppIcon name={tab.icon} size={28} dim={!focused} />

                {focused ? (
                  <Text
                    numberOfLines={1}
                    className="ml-2 text-xs font-bold text-accent"
                  >
                    {tab.label}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
