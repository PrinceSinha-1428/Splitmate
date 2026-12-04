import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { api } from "@/services/api";
import { useUser } from "@/context/UserContext";

type PersonId = string | number;

type Person = {
  id?: PersonId;
  name?: string | null;
  email?: string | null;
};

type ExpenseParticipant = {
  userId: PersonId;
  shareAmount: number | string;
  paymentStatus?: string;
  user?: Person | null;
};

type Expense = {
  id: PersonId;
  description: string;
  notes?: string | null;
  totalAmount?: number | string;
  amount?: number | string;
  currencyCode?: string;
  expenseDate?: string;
  createdAt: string;

  createdByUserId?: PersonId;
  creatorId?: PersonId;
  paidById?: PersonId;
  payerId?: PersonId;
  userId?: PersonId;

  creator?: Person | null;
  paidBy?: Person | null;
  payer?: Person | null;
  user?: Person | null;

  myShare?: number | string;
  participants?: ExpenseParticipant[];
  participantIds?: PersonId[];
};

const formatAmount = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (date?: string) => {
  if (!date) {
    return "Date unavailable";
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const toAmount = (value: number | string | undefined) => {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount : 0;
};

const normalizeId = (id?: PersonId | null) =>
  id == null ? "" : String(id);

const getExpenseArray = (data: any): Expense[] => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.expenses)) {
    return data.expenses;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
};

export default function Activity() {
  const insets = useSafeAreaInsets();
  const { user } = useUser();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const people: Person[] = [
    {
      id: user?.id,
      name: user?.name || "You",
    },
    ...(user?.friends ?? []).map((friend: Person) => ({
      id: friend.id,
      name: friend.name,
    })),
  ];

  const getPersonName = (personId?: PersonId | null) => {
    if (
      personId == null ||
      normalizeId(personId) === normalizeId(user?.id)
    ) {
      return "You";
    }

    const person = people.find(
      (item) => normalizeId(item.id) === normalizeId(personId)
    );

    return person?.name?.trim() || "Friend";
  };

  const getPayerId = (expense: Expense): PersonId | undefined => {
    return (
      expense.paidById ??
      expense.payerId ??
      expense.createdByUserId ??
      expense.creatorId ??
      expense.userId
    );
  };

  const getPayerName = (expense: Expense) => {
    const payerId = getPayerId(expense);

    if (
      payerId != null &&
      normalizeId(payerId) === normalizeId(user?.id)
    ) {
      return "You";
    }

    // Backend now returns creator: { id, name } for shared expenses.
    const payerObject =
      expense.creator ??
      expense.paidBy ??
      expense.payer ??
      expense.user;

    const payerObjectName = payerObject?.name?.trim();

    if (payerObjectName) {
      return payerObjectName;
    }

    return getPersonName(payerId);
  };

  const loadExpenses = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [createdResponse, sharedResponse] = await Promise.all([
        api.get("/expenses/created-by-me"),
        api.get("/expenses/shared-with-me"),
      ]);

      const createdExpenses = getExpenseArray(createdResponse.data);
      const sharedExpenses = getExpenseArray(sharedResponse.data);

      console.log(
        "SHARED EXPENSES:",
        JSON.stringify(sharedResponse.data, null, 2)
      );

      // Keep creator and shared-expense records separate until deduplication.
      const combined = [...createdExpenses, ...sharedExpenses];

      const uniqueExpenses = Array.from(
        new Map(
          combined
            .filter((expense) => expense && expense.id != null)
            .map((expense) => [normalizeId(expense.id), expense])
        ).values()
      );

      uniqueExpenses.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

      setExpenses(uniqueExpenses);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load activity. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [loadExpenses])
  );

  return (
    <View className="flex-1 bg-primary">
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 28,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadExpenses(true)}
            tintColor="#35D07F"
            colors={["#35D07F"]}
            progressBackgroundColor="#111B2E"
          />
        }
      >
        <View className="mb-6">
          <Text className="text-3xl font-bold text-white">Activity</Text>
          <Text className="mt-1 text-sm text-slate-400">
            Your recent shared expenses
          </Text>
        </View>

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#35D07F" />
            <Text className="mt-3 text-sm text-slate-400">
              Loading activity...
            </Text>
          </View>
        ) : error ? (
          <View className="items-center rounded-3xl border border-slate-800 bg-slate-900 px-6 py-10">
            <Ionicons
              name="alert-circle-outline"
              size={32}
              color="#F87171"
            />
            <Text className="mt-3 text-center text-sm text-red-300">
              {error}
            </Text>
            <Text
              className="mt-3 text-sm font-semibold text-emerald-400"
              onPress={() => loadExpenses()}
            >
              Try again
            </Text>
          </View>
        ) : expenses.length === 0 ? (
          <View className="items-center rounded-3xl border border-slate-800 bg-slate-900 px-6 py-10">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-slate-800">
              <Ionicons
                name="receipt-outline"
                size={30}
                color="#35D07F"
              />
            </View>

            <Text className="text-lg font-bold text-white">
              No expenses yet
            </Text>
            <Text className="mt-2 text-center text-sm text-slate-400">
              Expenses you add will appear here with payer and split details.
            </Text>
          </View>
        ) : (
          expenses.map((expense) => {
            const totalAmount = toAmount(
              expense.totalAmount ?? expense.amount
            );

            const payerId = getPayerId(expense);
            const isCreatedByMe =
              normalizeId(payerId) !== "" &&
              normalizeId(payerId) === normalizeId(user?.id);

            const payerName = getPayerName(expense);
            const participants = expense.participants ?? [];

            const participantNames = participants.map((participant) => {
              const participantName = participant.user?.name?.trim();

              if (participantName) {
                return normalizeId(participant.userId) ===
                  normalizeId(user?.id)
                  ? "You"
                  : participantName;
              }

              return getPersonName(participant.userId);
            });

            const participantShares = participants.map((participant) =>
              toAmount(participant.shareAmount)
            );

            // Created expenses: creator's share = total minus friend shares.
            // Shared expenses: myShare comes from the participant record.
            const myShare = toAmount(expense.myShare);

            const creatorShare =
              totalAmount -
              participantShares.reduce((sum, share) => sum + share, 0);

            const yourShare = isCreatedByMe
              ? Math.max(0, creatorShare)
              : myShare;

            const splitNames = isCreatedByMe
              ? ["You", ...participantNames].join(", ")
              : "You and the other participants";

            return (
              <View
                key={normalizeId(expense.id)}
                className="mb-4 rounded-3xl border border-slate-800 bg-slate-900 p-5"
              >
                <View className="mb-4 flex-row items-start justify-between">
                  <View className="mr-3 flex-1">
                    <Text className="text-lg font-bold text-white">
                      {expense.description}
                    </Text>
                    <Text className="mt-1 text-xs text-slate-400">
                      {formatDate(expense.createdAt)}
                    </Text>
                  </View>

                  <Text className="text-lg font-bold text-white">
                    ₹{formatAmount(totalAmount)}
                  </Text>
                </View>

                {expense.notes ? (
                  <View className="mb-3 rounded-xl bg-slate-800 px-3 py-2">
                    <Text className="text-xs text-slate-400">Notes</Text>
                    <Text className="mt-1 text-sm text-slate-200">
                      {expense.notes}
                    </Text>
                  </View>
                ) : null}

                <View className="mb-3 flex-row items-center">
                  <Ionicons
                    name="person-circle-outline"
                    size={18}
                    color="#94A3B8"
                  />
                  <Text className="ml-2 flex-1 text-sm text-slate-300">
                    Paid by{" "}
                    <Text className="font-semibold text-white">
                      {payerName}
                    </Text>
                  </Text>
                </View>

                <View className="mb-4 flex-row items-start">
                  <Ionicons
                    name="people-outline"
                    size={18}
                    color="#94A3B8"
                  />
                  <Text className="ml-2 flex-1 text-sm text-slate-300">
                    Split between {splitNames}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between rounded-2xl bg-slate-800 px-4 py-3">
                  <Text className="text-sm text-slate-300">
                    Your share
                  </Text>
                  <Text className="text-base font-bold text-emerald-400">
                    ₹{formatAmount(yourShare)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}