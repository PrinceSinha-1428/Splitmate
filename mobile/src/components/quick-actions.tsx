import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const QuickActions = () => {
  const router = useRouter();

  return (
    <View className="mt-2 px-5">
      <View className="mb-4">
        <Text className="text-xl font-bold text-white">Quick Actions</Text>
        <Text className="mt-1 text-sm text-slate-400">
          Everything you need, in one place
        </Text>
      </View>

      <View className="flex-row gap-3 ">
        {/* Add Expense */}
        <Pressable
          onPress={() => router.push("/add-expense" as never)}
          className="flex-1 rounded-3xl bg-emerald-500/20 p-4 active:opacity-80"
        >
          <View className="mb-5 h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
            <Ionicons name="add" size={27} color="#FFFFFF" />
          </View>

          <Text className="text-base font-bold text-white">
            Add Expense
          </Text>
          <Text className="mt-1 text-xs text-white">
            Split a bill
          </Text>

          <View className="mt-4 flex-row items-center">
            <Text className="mr-2 text-xs font-semibold text-white">
              Get started
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
          </View>
        </Pressable>

        {/* Friends */}
        <Pressable
          onPress={() => router.push("/friends" as never)}
          className="flex-1 rounded-3xl border border-slate-700 bg-slate-800 p-4 active:opacity-80"
        >
          <View className="mb-5 h-11 w-11 items-center justify-center rounded-2xl bg-blue-400/15">
            <Ionicons name="people-outline" size={23} color="#60A5FA" />
          </View>

          <Text className="text-base font-bold text-white">Friends</Text>
          <Text className="mt-1 text-xs text-slate-400">
            Manage people
          </Text>

          <View className="mt-4 flex-row items-center">
            <Text className="mr-2 text-xs font-semibold text-white">
              View friends
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#60A5FA" />
          </View>
        </Pressable>
      </View>

      {/* Balances */}
      <Pressable
        onPress={() => router.push("/balances" as never)}
        className="mt-3 flex-row items-center rounded-3xl border border-slate-700 bg-slate-800 p-4 active:opacity-80"
      >
        <View className="mr-4 h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15">
          <Ionicons name="scale-outline" size={24} color="#FBBF24" />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold text-white">Balances</Text>
          <Text className="mt-1 text-xs text-slate-400">
            See who owes whom
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-full bg-slate-700">
          <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
        </View>
      </Pressable>
    </View>
  );
};

export default QuickActions;