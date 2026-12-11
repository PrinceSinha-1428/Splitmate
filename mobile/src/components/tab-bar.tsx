import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppIcon from "@/components/app-icon";
import type { AppIconName } from "@/components/app-icon";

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

  return (
    <View
      className="bg-app px-4 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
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
              <View
                className={`h-12 flex-row items-center justify-center rounded-full ${
                  focused ? "bg-accent/10 px-3.5" : "px-2"
                }`}
              >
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
