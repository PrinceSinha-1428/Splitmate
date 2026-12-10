import { useThemeColors } from "@/context/ThemeContext";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const QuickActions = () => {
  const c = useThemeColors();
  const router = useRouter();

  return (
    <View className="mt-2 px-5">
      <View className="mb-4">
        <Text className="text-xl font-bold text-ink">Quick Actions</Text>
        <Text className="mt-1 text-sm text-muted">
          Everything you need, in one place
        </Text>
      </View>

      <View className="flex-row gap-3 ">
        {/* Add Expense */}
        <Pressable
          onPress={() => router.push("/add-expense" as never)}
          className="flex-1 rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-4 active:opacity-80"
        >
          <View className="mb-5 h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/20">
            <Ionicons name="add" size={27} color={c.accent} />
          </View>

          <Text className="text-base font-bold text-ink">
            Add Expense
          </Text>
          <Text className="mt-1 text-xs text-muted">
            Split a bill
          </Text>

          <View className="mt-4 flex-row items-center">
            <Text className="mr-2 text-xs font-semibold text-accent">
              Get started
            </Text>
            <Ionicons name="arrow-forward" size={14} color={c.accent} />
          </View>
        </Pressable>

        {/* Friends */}
        <Pressable
          onPress={() => router.push("/friends" as never)}
          className="flex-1 rounded-3xl border border-line-strong bg-raised p-4 active:opacity-80"
        >
          <View className="mb-5 h-11 w-11 items-center justify-center rounded-2xl bg-blue-400/15">
            <Ionicons name="people-outline" size={23} color="#60A5FA" />
          </View>

          <Text className="text-base font-bold text-ink">Friends</Text>
          <Text className="mt-1 text-xs text-muted">
            Manage people
          </Text>

          <View className="mt-4 flex-row items-center">
            <Text className="mr-2 text-xs font-semibold text-ink">
              View friends
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#60A5FA" />
          </View>
        </Pressable>
      </View>

      {/* Balances */}
      <Pressable
        onPress={() => router.push("/balances" as never)}
        className="mt-3 flex-row items-center rounded-3xl border border-line-strong bg-raised p-4 active:opacity-80"
      >
        <View className="mr-4 h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15">
          <Ionicons name="scale-outline" size={24} color="#FBBF24" />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold text-ink">Balances</Text>
          <Text className="mt-1 text-xs text-muted">
            See who owes whom
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-full bg-raised-strong">
          <Ionicons name="chevron-forward" size={18} color={c.inkSoft} />
        </View>
      </Pressable>
    </View>
  );
};

export default QuickActions;