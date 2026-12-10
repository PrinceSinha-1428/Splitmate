import { Skeleton, SkeletonRow } from "@/components/skeleton";
import { useThemeColors } from "@/context/ThemeContext";
import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Modal,
  Pressable,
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
  paidAt?: string | null;
};

type CreatedExpense = {
  id: string;
  description: string;
  totalAmount: string | number;
  currencyCode?: string;
  createdByUserId: string;
  createdAt?: string;
  participants?: ExpenseParticipant[];
};

type SharedExpense = {
  id: string;
  description: string;
  totalAmount: string | number;
  currencyCode?: string;
  createdByUserId: string;
  createdAt?: string;
  myShare: string | number;
  paymentStatus: "pending" | "paid";
  paymentSubmittedAt?: string | null;
  paidAt?: string | null;
};

type HistoryItem = {
  key: string;
  description: string;
  amount: number;
  direction: "youOwe" | "theyOwe";
  status: "paid" | "awaiting" | "unpaid";
  date: string;
};

type FriendBalance = {
  // Every share between you and this friend, including paid ones.
  history: HistoryItem[];
  friend: Friend;
  youOwe: number;
  theyOwe: number;
  net: number;
  // Part of youOwe that you can still settle.
  canSettle: number;
  // Part of youOwe you reported as paid, awaiting their confirmation.
  awaitingTheirConfirmation: number;
  // Part of theyOwe they reported as paid, awaiting your confirmation.
  awaitingYourConfirmation: number;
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

function getApiError(error: any): string {
  return error?.message || "Something went wrong. Please try again.";
}

export default function BalanceScreen() {
  const c = useThemeColors();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [createdExpenses, setCreatedExpenses] = useState<CreatedExpense[]>([]);
  const [sharedExpenses, setSharedExpenses] = useState<SharedExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyFriendId, setBusyFriendId] = useState("");
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    type: "success" | "error";
  } | null>(null);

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
        getApiError(friendsResult.reason)
      );
    }

    if (createdResult.status === "fulfilled") {
      const data = createdResult.value.data?.expenses;
      setCreatedExpenses(Array.isArray(data) ? data : []);
    } else {
      errorMessages.push(
        getApiError(createdResult.reason)
      );
    }

    if (sharedResult.status === "fulfilled") {
      const data = sharedResult.value.data?.expenses;
      setSharedExpenses(Array.isArray(data) ? data : []);
    } else {
      errorMessages.push(
        getApiError(sharedResult.reason)
      );
    }

    setError(
      errorMessages.length > 0
        ? `We couldn't load your balances. ${errorMessages[0]}`
        : ""
    );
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
        history: [],
        youOwe: 0,
        theyOwe: 0,
        net: 0,
        canSettle: 0,
        awaitingTheirConfirmation: 0,
        awaitingYourConfirmation: 0,
      });
    }

    // Unpaid shares from expenses you created.
    for (const expense of createdExpenses) {
      if (!Array.isArray(expense.participants)) continue;

      for (const participant of expense.participants) {
        const friendBalance = balanceMap.get(participant.userId);
        if (!friendBalance) continue;

        const paid = participant.paymentStatus === "paid";

        friendBalance.history.push({
          key: `created-${participant.id}`,
          description: expense.description,
          amount: amount(participant.shareAmount),
          direction: "theyOwe",
          status: paid
            ? "paid"
            : participant.paymentSubmittedAt
              ? "awaiting"
              : "unpaid",
          date: expense.createdAt ?? "",
        });

        if (paid) continue;

        friendBalance.theyOwe += amount(participant.shareAmount);

        if (participant.paymentSubmittedAt) {
          friendBalance.awaitingYourConfirmation += amount(
            participant.shareAmount
          );
        }
      }
    }

    // Unpaid shares from expenses created by friends.
    for (const expense of sharedExpenses) {
      const friendBalance = balanceMap.get(expense.createdByUserId);
      if (!friendBalance) continue;

      const paid = expense.paymentStatus === "paid";

      friendBalance.history.push({
        key: `shared-${expense.id}`,
        description: expense.description,
        amount: amount(expense.myShare),
        direction: "youOwe",
        status: paid
          ? "paid"
          : expense.paymentSubmittedAt
            ? "awaiting"
            : "unpaid",
        date: expense.createdAt ?? "",
      });

      if (paid) continue;

      friendBalance.youOwe += amount(expense.myShare);

      if (expense.paymentSubmittedAt) {
        friendBalance.awaitingTheirConfirmation += amount(expense.myShare);
      } else {
        friendBalance.canSettle += amount(expense.myShare);
      }
    }

    for (const balance of balanceMap.values()) {
      balance.net = balance.theyOwe - balance.youOwe;
      balance.history.sort((a, b) => b.date.localeCompare(a.date));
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

  const pendingConfirmations = balances.filter(
    (balance) => balance.awaitingYourConfirmation > 0
  );

  // You report that you paid this friend everything you owe them.
  const settleUp = async (balance: FriendBalance) => {
    const name = balance.friend.name || "your friend";
    setBusyFriendId(balance.friend.id);

    try {
      await api.post(`/payments/settlements/${balance.friend.id}`);

      setNotice({
        title: "Settlement sent",
        message: `We've asked ${name} to confirm they received ${formatAmount(balance.canSettle)}.`,
        type: "success",
      });
    } catch (settleError: any) {
      setNotice({
        title: "Couldn't settle up",
        message: getApiError(settleError),
        type: "error",
      });
    }

    await loadBalances();
    setBusyFriendId("");
  };

  // You accept or reject a payment a friend says they made to you.
  const respondToSettlement = async (
    balance: FriendBalance,
    action: "accept" | "reject"
  ) => {
    const name = balance.friend.name || "Your friend";
    setBusyFriendId(balance.friend.id);

    try {
      await api.patch(`/payments/settlements/${balance.friend.id}`, {
        action,
      });

      setNotice(
        action === "accept"
          ? {
              title: "Payment confirmed",
              message: `${formatAmount(balance.awaitingYourConfirmation)} from ${name} is marked as paid.`,
              type: "success",
            }
          : {
              title: "Payment rejected",
              message: `${name} has been told you didn't receive the payment.`,
              type: "success",
            }
      );
    } catch (respondError: any) {
      setNotice({
        title:
          action === "accept"
            ? "Couldn't confirm the payment"
            : "Couldn't reject the payment",
        message: getApiError(respondError),
        type: "error",
      });
    }

    await loadBalances();
    setBusyFriendId("");
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBalances();
  }, [loadBalances]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-app">
        <View className="p-5" accessibilityLabel="Loading your balances">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="mt-2 h-3 w-52" />

          <View className="mt-6 rounded-3xl border border-line bg-card p-5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-3 h-8 w-56" />
            <Skeleton className="mt-3 h-3 w-40" />
          </View>

          <View className="mb-6 mt-5 flex-row gap-3">
            {[1, 2].map((item) => (
              <View
                key={item}
                className="flex-1 rounded-2xl border border-line bg-card p-4"
              >
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-3 h-5 w-24" />
              </View>
            ))}
          </View>

          {[1, 2, 3].map((item) => (
            <View
              key={item}
              className="mb-3 rounded-2xl border border-line bg-card px-4 py-1"
            >
              <SkeletonRow />
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-app">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={c.accent}
            colors={[c.accent]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View className="mb-6">
          <Text className="text-3xl font-bold text-ink">Balances</Text>
          <Text className="mt-1 text-sm text-muted">
            Your overall balances with friends
          </Text>
        </View>

        {error ? (
          <View className="mb-5 rounded-2xl border border-danger/30 bg-danger/10 p-4">
            <Text className="text-sm text-danger">{error}</Text>
            <Text
              onPress={() => {
                setLoading(true);
                loadBalances();
              }}
              className="mt-3 font-semibold text-accent"
            >
              Try again
            </Text>
          </View>
        ) : null}

        {pendingConfirmations.length > 0 ? (
          <View className="mb-5">
            <Text className="mb-3 text-xl font-bold text-ink">
              Confirm payments
            </Text>

            {pendingConfirmations.map((balance) => {
              const busy = busyFriendId === balance.friend.id;

              return (
                <View
                  key={balance.friend.id}
                  className="mb-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4"
                >
                  <Text className="text-sm leading-5 text-ink">
                    <Text className="font-bold">
                      {balance.friend.name || "A friend"}
                    </Text>{" "}
                    says they paid you{" "}
                    <Text className="font-bold">
                      {formatAmount(balance.awaitingYourConfirmation)}
                    </Text>
                    . Did you receive it?
                  </Text>

                  <View className="mt-3 flex-row gap-3">
                    <Pressable
                      disabled={!!busyFriendId}
                      onPress={() =>
                        respondToSettlement(balance, "accept")
                      }
                      className="flex-1 items-center rounded-xl bg-emerald-400 py-3"
                    >
                      {busy ? (
                        <ActivityIndicator color="#07111F" />
                      ) : (
                        <Text className="font-bold text-slate-950">
                          Accept
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      disabled={!!busyFriendId}
                      onPress={() =>
                        respondToSettlement(balance, "reject")
                      }
                      className="flex-1 items-center rounded-xl border border-line-strong bg-raised py-3"
                    >
                      <Text className="font-semibold text-ink-soft">
                        Reject
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        <View className="mb-5 rounded-3xl border border-line bg-card p-5">
          <Text className="text-sm text-muted">
            Overall net balance
          </Text>

          <Text
            className={`mt-2 text-3xl font-bold ${
              netBalance > 0
                ? "text-accent"
                : netBalance < 0
                  ? "text-danger"
                  : "text-ink"
            }`}
          >
            {netBalance > 0
              ? `You are owed ${formatAmount(netBalance)}`
              : netBalance < 0
                ? `You owe ${formatAmount(netBalance)}`
                : formatAmount(0)}
          </Text>

          <Text className="mt-2 text-xs text-faint">
            Based on unpaid expense shares
          </Text>
        </View>

        <View className="mb-6 flex-row gap-3">
          <View className="flex-1 rounded-2xl border border-line bg-card p-4">
            <View className="mb-2 flex-row items-center">
              <Ionicons
                name="arrow-down-circle-outline"
                size={18}
                color={c.danger}
              />
              <Text className="ml-2 text-xs text-muted">
                You owe
              </Text>
            </View>

            <Text className="text-lg font-bold text-danger">
              {formatAmount(totalYouOwe)}
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-line bg-card p-4">
            <View className="mb-2 flex-row items-center">
              <Ionicons
                name="arrow-up-circle-outline"
                size={18}
                color={c.accent}
              />
              <Text className="ml-2 text-xs text-muted">
                You are owed
              </Text>
            </View>

            <Text className="text-lg font-bold text-accent">
              {formatAmount(totalOwedToYou)}
            </Text>
          </View>
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xl font-bold text-ink">
            Your friends
          </Text>

          <Text className="text-xs text-faint">
            {balances.length}{" "}
            {balances.length === 1 ? "friend" : "friends"}
          </Text>
        </View>

        {balances.length === 0 ? (
          <View className="items-center rounded-2xl border border-line bg-card px-5 py-8">
            <Ionicons
              name="people-outline"
              size={34}
              color={c.muted}
            />

            <Text className="mt-3 text-center font-semibold text-ink">
              No friends yet
            </Text>

            <Text className="mt-1 text-center text-sm text-muted">
              Add friends and split expenses to see balances here.
            </Text>
          </View>
        ) : (
          balances.map((balance) => (
            <View
              key={balance.friend.id}
              className="mb-3 rounded-2xl border border-line bg-card p-4"
            >
              <View className="flex-row items-center">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15">
                  <Text className="text-base font-bold text-accent">
                    {(balance.friend.name || balance.friend.email || "?")
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>

                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-ink">
                    {balance.friend.name || "Friend"}
                  </Text>

                  <Text className="mt-0.5 text-xs text-faint">
                    {balance.friend.email}
                  </Text>
                </View>

                <View className="items-end">
                  {balance.net > 0 ? (
                    <>
                      <Text className="text-sm font-semibold text-accent">
                        {formatAmount(balance.net)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-faint">
                        owes you
                      </Text>
                    </>
                  ) : balance.net < 0 ? (
                    <>
                      <Text className="text-sm font-semibold text-danger">
                        {formatAmount(balance.net)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-faint">
                        you owe
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text className="text-sm font-semibold text-ink">
                        {formatAmount(0)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-faint">
                        settled up
                      </Text>
                    </>
                  )}
                </View>
              </View>

              {/* Nothing outstanding either way: the "settled up" label says it all. */}
              {balance.youOwe > 0 || balance.theyOwe > 0 ? (
                <View className="mt-4 flex-row justify-between border-t border-line pt-3">
                  <View>
                    <Text className="text-xs text-faint">
                      You owe
                    </Text>
                    <Text className="mt-1 text-sm font-medium text-danger">
                      {formatAmount(balance.youOwe)}
                    </Text>
                  </View>

                  <View className="items-end">
                    <Text className="text-xs text-faint">
                      Owes you
                    </Text>
                    <Text className="mt-1 text-sm font-medium text-accent">
                      {formatAmount(balance.theyOwe)}
                    </Text>
                  </View>
                </View>
              ) : null}

              {balance.canSettle > 0 ? (
                <Pressable
                  disabled={!!busyFriendId}
                  onPress={() => settleUp(balance)}
                  className="mt-4 items-center rounded-xl bg-emerald-400 py-3"
                >
                  {busyFriendId === balance.friend.id ? (
                    <ActivityIndicator color="#07111F" />
                  ) : (
                    <Text className="font-bold text-slate-950">
                      Settle {formatAmount(balance.canSettle)}
                    </Text>
                  )}
                </Pressable>
              ) : null}

              {balance.awaitingTheirConfirmation > 0 ? (
                <Text className="mt-3 text-center text-xs text-warn">
                  Waiting for {balance.friend.name || "your friend"} to confirm{" "}
                  {formatAmount(balance.awaitingTheirConfirmation)}
                </Text>
              ) : null}

              {balance.history.length > 0 ? (
                <View className="mt-4 border-t border-line pt-3">
                  <Text className="mb-1 text-xs font-bold tracking-widest text-faint">
                    HISTORY
                  </Text>

                  {balance.history.map((item) => (
                    <View
                      key={item.key}
                      className="flex-row items-center justify-between py-2"
                    >
                      <View className="mr-3 flex-1">
                        <Text
                          numberOfLines={1}
                          className={`text-sm ${
                            item.status === "paid"
                              ? "text-muted"
                              : "text-ink"
                          }`}
                        >
                          {item.description}
                        </Text>
                        <Text className="mt-0.5 text-xs text-faint">
                          {item.direction === "youOwe"
                            ? "Your share"
                            : "Their share"}{" "}
                          · {formatAmount(item.amount)}
                        </Text>
                      </View>

                      <View
                        className={`rounded-full px-2.5 py-1 ${
                          item.status === "paid"
                            ? "bg-emerald-400/15"
                            : item.status === "awaiting"
                              ? "bg-amber-400/15"
                              : "bg-rose-400/15"
                        }`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            item.status === "paid"
                              ? "text-accent"
                              : item.status === "awaiting"
                                ? "text-warn"
                                : "text-danger"
                          }`}
                        >
                          {item.status === "paid"
                            ? "Paid"
                            : item.status === "awaiting"
                              ? "Awaiting confirmation"
                              : "Unpaid"}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ))
        )}

        <Text className="mt-3 text-center text-xs text-faint">
          Pull down to refresh balances
        </Text>
      </ScrollView>

      <Modal
        visible={!!notice}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setNotice(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-sm rounded-3xl border border-line-strong bg-card p-6">
            <View className="mb-5 items-center">
              <Ionicons
                name={
                  notice?.type === "error"
                    ? "alert-circle"
                    : "checkmark-circle"
                }
                size={40}
                color={notice?.type === "error" ? c.danger : c.accent}
              />

              <Text className="mt-3 text-center text-xl font-bold text-ink">
                {notice?.title}
              </Text>

              <Text className="mt-2 text-center text-sm leading-6 text-muted">
                {notice?.message}
              </Text>
            </View>

            <Pressable
              onPress={() => setNotice(null)}
              className="items-center rounded-2xl bg-emerald-400 py-3.5"
            >
              <Text className="font-bold text-slate-950">Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}