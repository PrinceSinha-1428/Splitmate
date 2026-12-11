import StatusView from "@/components/status-view";
import { SkeletonCard } from "@/components/skeleton";
import { useThemeColors } from "@/context/ThemeContext";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  View,
  Text,
  ScrollView,
  RefreshControl,
} from "react-native";
import AppIcon from "@/components/app-icon";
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
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user } = useUser();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const deleteExpense = async () => {
    if (!expenseToDelete) {
      return;
    }

    const expenseId = normalizeId(expenseToDelete.id);
    setDeleting(true);
    setDeleteError("");

    try {
      await api.delete(`/expenses/${expenseId}`);

      setExpenses((current) =>
        current.filter((item) => normalizeId(item.id) !== expenseId)
      );
      setExpenseToDelete(null);
    } catch (err: any) {
      setDeleteError(
        err?.message || "Unable to delete this expense. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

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
    <View className="flex-1 bg-app">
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
            tintColor={c.accent}
            colors={[c.accent]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View className="mb-6">
          <Text className="text-3xl font-bold text-ink">Activity</Text>
          <Text className="mt-1 text-sm text-muted">
            Your recent shared expenses
          </Text>
        </View>

        {loading ? (
          <View accessibilityLabel="Loading activity">
            {[1, 2, 3].map((item) => (
              <SkeletonCard key={item} />
            ))}
          </View>
        ) : error ? (
          <StatusView
            card
            tone="error"
            icon="cloud-off"
            title="Couldn't load activity"
            message={error}
            actionLabel="Try again"
            onAction={() => loadExpenses()}
          />
        ) : expenses.length === 0 ? (
          <StatusView
            card
            icon="receipt-long"
            title="No expenses yet"
            message="Expenses you add will appear here with payer and split details."
          />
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

            // The server refuses to delete an expense once any share is paid,
            // so the delete button is not offered for those.
            const hasPaidShare = participants.some(
              (participant) => participant.paymentStatus === "paid"
            );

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
                className="mb-3 rounded-3xl border border-line bg-card p-5"
              >
                <View className="mb-4 flex-row items-start justify-between">
                  <View className="mr-3 flex-1">
                    <Text className="text-lg font-bold text-ink">
                      {expense.description}
                    </Text>
                    <Text className="mt-1 text-xs text-muted">
                      {formatDate(expense.createdAt)}
                    </Text>
                  </View>

                  <Text className="text-lg font-bold text-ink">
                    ₹{formatAmount(totalAmount)}
                  </Text>
                </View>

                {expense.notes ? (
                  <View className="mb-3 rounded-2xl bg-raised px-3 py-2">
                    <Text className="text-xs text-muted">Notes</Text>
                    <Text className="mt-1 text-sm text-ink-soft">
                      {expense.notes}
                    </Text>
                  </View>
                ) : null}

                <View className="mb-3 flex-row gap-3">
                  <View className="flex-1 rounded-2xl bg-raised p-3">
                    <View className="flex-row items-center">
                      <AppIcon
                        name="account-circle"
                        size={16}
                        color={c.muted}
                      />
                      <Text className="ml-1.5 text-xs text-muted">Paid by</Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      className="mt-1.5 text-base font-bold text-ink"
                    >
                      {payerName}
                    </Text>
                  </View>

                  <View className="flex-1 rounded-2xl bg-accent/15 p-3">
                    <View className="flex-row items-center">
                      <AppIcon
                        name="pie-chart-outline"
                        size={16}
                        color={c.accent}
                      />
                      <Text className="ml-1.5 text-xs text-muted">
                        Your share
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      className="mt-1.5 text-base font-bold text-accent"
                    >
                      ₹{formatAmount(yourShare)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-start rounded-2xl bg-raised p-3">
                  <AppIcon
                    name="people-outline"
                    size={18}
                    color={c.muted}
                  />
                  <Text className="ml-2 flex-1 text-sm text-ink-soft">
                    Split between {splitNames}
                  </Text>
                </View>

                {isCreatedByMe && hasPaidShare ? (
                  <Text className="mt-3 text-center text-xs text-faint">
                    A share is already paid, so this expense can no longer be
                    deleted.
                  </Text>
                ) : isCreatedByMe ? (
                  <Pressable
                    onPress={() => {
                      setDeleteError("");
                      setExpenseToDelete(expense);
                    }}
                    className="mt-3 flex-row items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 py-2.5"
                  >
                    <AppIcon
                      name="delete-outline"
                      size={15}
                      color={c.danger}
                    />
                    <Text className="ml-1.5 text-xs font-semibold text-danger">
                      Delete expense
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={!!expenseToDelete}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setExpenseToDelete(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-sm rounded-3xl border border-line-strong bg-card p-6">
            <Text className="text-center text-xl font-bold text-ink">
              Delete "{expenseToDelete?.description}"?
            </Text>

            <Text className="mt-2 text-center text-sm leading-6 text-muted">
              This removes the expense and everyone's share of it. This cannot
              be undone.
            </Text>

            {deleteError ? (
              <Text className="mt-3 text-center text-sm text-danger">
                {deleteError}
              </Text>
            ) : null}

            <View className="mt-5 flex-row gap-3">
              <Pressable
                onPress={() => setExpenseToDelete(null)}
                disabled={deleting}
                className="flex-1 items-center rounded-2xl border border-line-strong bg-raised py-3.5"
              >
                <Text className="font-semibold text-ink-soft">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={deleteExpense}
                disabled={deleting}
                className="flex-1 items-center rounded-2xl bg-red-500 py-3.5"
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-bold text-white">Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}