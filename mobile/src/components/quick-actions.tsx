import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import AppIcon from "@/components/app-icon";
import type { AppIconName } from "@/components/app-icon";

const ACTIONS: { label: string; icon: AppIconName; href: string }[] = [
  { label: "Add", icon: "add", href: "/add-expense" },
  { label: "Friends", icon: "people", href: "/friends" },
  { label: "Balances", icon: "balance", href: "/balances" },
  { label: "Activity", icon: "receipt-long", href: "/activity" },
];

/** The row of shortcut buttons under the balance card on Home. */
const QuickActions = () => {
  const router = useRouter();

  return (
    <View className="mt-6 flex-row justify-between">
      {ACTIONS.map((action) => (
        <Pressable
          key={action.href}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={() => router.push(action.href as never)}
          className="flex-1 items-center active:opacity-70"
        >
          <AppIcon name={action.icon} size={58} />

          <Text className="mt-2 text-xs font-semibold text-ink-soft">
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};

export default QuickActions;
