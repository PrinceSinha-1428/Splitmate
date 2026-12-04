import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/services/api";

type Friend = {
  id: string;
  name: string;
  email: string;
};

type ExpenseParticipant = {
  id: string;
  expenseId: string;
  userId: string;
  shareAmount: string | number;
  paymentStatus: "pending" | "paid";
  paymentSubmittedAt?: string | null;
};

type CreatedExpense = {
  id: string;
  description: string;
  totalAmount: string | number;
  currencyCode?: string;
  createdByUserId: string;
  participants?: ExpenseParticipant[];
};

type SharedExpense = {
  id: string;
  description: string;
  totalAmount: string | number;
  currencyCode?: string;
  createdByUserId: string;
  myShare: string | number;
  paymentStatus: "pending" | "paid";
  paidAt?: string | null;
};

type FriendBalance = {
  friend: Friend;
  youOwe: number;
  theyOwe: number;
  net: number;
};

function amount(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
}

function getApiError(error: any, endpoint: string): string {
  const status = error?.response?.status;
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unknown error";

  return `${endpoint} (${status ?? "Network"}): ${message}`;
}

export default function BalanceScreen() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [createdExpenses, setCreatedExpenses] = useState<CreatedExpense[]>([]);
  const [sharedExpenses, setSharedExpenses] = useState<SharedExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBalances = useCallback(async () => {
    setError("");

    const [friendsResult, createdResult, sharedResult] =
      await Promise.allSettled([
        api.get("/friends"),
        api.get("/expenses/created-by-me"),
        api.get("/expenses/shared-with-me"),
      ]);

    const errorMessages: string[] = [];

    if (friendsResult.status === "fulfilled") {
      const data = friendsResult.value.data;
      setFriends(Array.isArray(data) ? data : []);
    } else {
      errorMessages.push(
        getApiError(friendsResult.reason, "GET /friends")
      );
    }

    if (createdResult.status === "fulfilled") {
      const data = createdResult.value.data?.expenses;
      setCreatedExpenses(Array.isArray(data) ? data : []);
    } else {
      errorMessages.push(
        getApiError(
          createdResult.reason,
          "GET /expenses/created-by-me"
        )
      );
    }

    if (sharedResult.status === "fulfilled") {
      const data = sharedResult.value.data?.expenses;
      setSharedExpenses(Array.isArray(data) ? data : []);
    } else {
      errorMessages.push(
        getApiError(
          sharedResult.reason,
          "GET /expenses/shared-with-me"
        )
      );
    }

    setError(errorMessages.join("\n"));
    setLoading(false);
    setRefreshing(false);
  }, []);

  // Automatically refetch whenever this tab/screen comes into focus.
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadBalances();
    }, [loadBalances])
  );

  const balances = useMemo<FriendBalance[]>(() => {
    const balanceMap = new Map<string, FriendBalance>();

    for (const friend of friends) {
      balanceMap.set(friend.id, {
        friend,
        youOwe: 0,
        theyOwe: 0,
        net: 0,
      });
    }

    // Unpaid shares from expenses you created.
    for (const expense of createdExpenses) {
      if (!Array.isArray(expense.participants)) continue;

      for (const participant of expense.participants) {
        if (participant.paymentStatus === "paid") continue;

        const friendBalance = balanceMap.get(participant.userId);
        if (!friendBalance) continue;

        friendBalance.theyOwe += amount(participant.shareAmount);
      }
    }

    // Unpaid shares from expenses created by friends.
    for (const expense of sharedExpenses) {
      if (expense.paymentStatus === "paid") continue;

      const friendBalance = balanceMap.get(expense.createdByUserId);
      if (!friendBalance) continue;

      friendBalance.youOwe += amount(expense.myShare);
    }

    for (const balance of balanceMap.values()) {
      balance.net = balance.theyOwe - balance.youOwe;
    }

    return Array.from(balanceMap.values()).sort(
      (a, b) => Math.abs(b.net) - Math.abs(a.net)
    );
  }, [friends, createdExpenses, sharedExpenses]);

  const totalYouOwe = balances.reduce(
    (total, balance) => total + balance.youOwe,
    0
  );

  const totalOwedToYou = balances.reduce(
    (total, balance) => total + balance.theyOwe,
    0
  );

  const netBalance = totalOwedToYou - totalYouOwe;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBalances();
  }, [loadBalances]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#0B1220]">
        <ActivityIndicator size="large" color="#35D07F" />
        <Text className="mt-3 text-sm text-slate-400">
          Loading your balances...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#0B1220]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#35D07F"
            colors={["#35D07F"]}
            progressBackgroundColor="#111B2E"
          />
        }
      >
        <View className="mb-6">
          <Text className="text-3xl font-bold text-white">Balances</Text>
          <Text className="mt-1 text-sm text-slate-400">
            Your overall balances with friends
          </Text>
        </View>

        {error ? (
          <View className="mb-5 rounded-2xl border border-red-900 bg-red-950/40 p-4">
            <Text className="text-sm text-red-300">{error}</Text>
            <Text
              onPress={() => {
                setLoading(true);
                loadBalances();
              }}
              className="mt-3 font-semibold text-emerald-400"
            >
              Try again
            </Text>
          </View>
        ) : null}

        <View className="mb-5 rounded-3xl border border-slate-800 bg-[#111B2E] p-5">
          <Text className="text-sm text-slate-400">
            Overall net balance
          </Text>

          <Text
            className={`mt-2 text-3xl font-bold ${
              netBalance > 0
                ? "text-emerald-400"
                : netBalance < 0
                  ? "text-rose-400"
                  : "text-white"
            }`}
          >
            {netBalance > 0
              ? `You are owed ${formatAmount(netBalance)}`
              : netBalance < 0
                ? `You owe ${formatAmount(netBalance)}`
                : formatAmount(0)}
          </Text>

          <Text className="mt-2 text-xs text-slate-500">
            Based on unpaid expense shares
          </Text>
        </View>

        <View className="mb-6 flex-row gap-3">
          <View className="flex-1 rounded-2xl border border-slate-800 bg-[#111B2E] p-4">
            <View className="mb-2 flex-row items-center">
              <Ionicons
                name="arrow-down-circle-outline"
                size={18}
                color="#FB7185"
              />
              <Text className="ml-2 text-xs text-slate-400">
                You owe
              </Text>
            </View>

            <Text className="text-lg font-bold text-rose-400">
              {formatAmount(totalYouOwe)}
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-slate-800 bg-[#111B2E] p-4">
            <View className="mb-2 flex-row items-center">
              <Ionicons
                name="arrow-up-circle-outline"
                size={18}
                color="#35D07F"
              />
              <Text className="ml-2 text-xs text-slate-400">
                You are owed
              </Text>
            </View>

            <Text className="text-lg font-bold text-emerald-400">
              {formatAmount(totalOwedToYou)}
            </Text>
          </View>
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xl font-bold text-white">
            Your friends
          </Text>

          <Text className="text-xs text-slate-500">
            {balances.length}{" "}
            {balances.length === 1 ? "friend" : "friends"}
          </Text>
        </View>

        {balances.length === 0 ? (
          <View className="items-center rounded-2xl border border-slate-800 bg-[#111B2E] px-5 py-8">
            <Ionicons
              name="people-outline"
              size={34}
              color="#64748B"
            />

            <Text className="mt-3 text-center font-semibold text-white">
              No friends yet
            </Text>

            <Text className="mt-1 text-center text-sm text-slate-400">
              Add friends and split expenses to see balances here.
            </Text>
          </View>
        ) : (
          balances.map((balance) => (
            <View
              key={balance.friend.id}
              className="mb-3 rounded-2xl border border-slate-800 bg-[#111B2E] p-4"
            >
              <View className="flex-row items-center">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15">
                  <Text className="text-base font-bold text-emerald-400">
                    {(balance.friend.name || balance.friend.email || "?")
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>

                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-white">
                    {balance.friend.name || "Friend"}
                  </Text>

                  <Text className="mt-0.5 text-xs text-slate-500">
                    {balance.friend.email}
                  </Text>
                </View>

                <View className="items-end">
                  {balance.net > 0 ? (
                    <>
                      <Text className="text-sm font-semibold text-emerald-400">
                        {formatAmount(balance.net)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-slate-500">
                        owes you
                      </Text>
                    </>
                  ) : balance.net < 0 ? (
                    <>
                      <Text className="text-sm font-semibold text-rose-400">
                        {formatAmount(balance.net)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-slate-500">
                        you owe
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text className="text-sm font-semibold text-white">
                        {formatAmount(0)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-slate-500">
                        settled up
                      </Text>
                    </>
                  )}
                </View>
              </View>

              <View className="mt-4 flex-row justify-between border-t border-slate-800 pt-3">
                <View>
                  <Text className="text-xs text-slate-500">
                    You owe
                  </Text>
                  <Text className="mt-1 text-sm font-medium text-rose-400">
                    {formatAmount(balance.youOwe)}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-xs text-slate-500">
                    Owes you
                  </Text>
                  <Text className="mt-1 text-sm font-medium text-emerald-400">
                    {formatAmount(balance.theyOwe)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}

        <Text className="mt-3 text-center text-xs text-slate-600">
          Pull down to refresh balances
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}