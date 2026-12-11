import StatusView from "@/components/status-view";
import { SkeletonRow } from "@/components/skeleton";
import { useThemeColors } from "@/context/ThemeContext";
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from "react-native";
import AppIcon from "@/components/app-icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useUser } from "@/context/UserContext";
import { api } from "@/services/api";

type Friend = {
  id: string;
  name: string;
  email?: string;
};

type Notice = {
  title: string;
  message: string;
  type: "success" | "error" | "info";
};

export default function AddExpense() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user } = useUser();

  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [friendsError, setFriendsError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const numericAmount = Number(amount);
  const totalPeople = participantIds.length + 1;
  const splitAmount =
    numericAmount > 0 ? numericAmount / totalPeople : 0;

  const showNotice = (
    title: string,
    message: string,
    type: Notice["type"] = "info"
  ) => {
    setNotice({ title, message, type });
  };

  const loadFriends = useCallback(async () => {
    try {
      setLoadingFriends(true);
      setFriendsError("");

      const response = await api.get("/friends");
      const friendList = response.data;

      if (!Array.isArray(friendList)) {
        throw new Error("Unexpected friends response from server.");
      }

      setFriends(friendList);

      // Remove selected participants who are no longer friends.
      setParticipantIds((current) =>
        current.filter((id) =>
          friendList.some((friend: Friend) => friend.id === id)
        )
      );
    } catch (error: any) {
      setFriendsError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to load your friends."
      );
    } finally {
      setLoadingFriends(false);
    }
  }, []);

  // Refetch friends whenever this tab becomes active.
  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        loadFriends();
      }
    }, [user?.id, loadFriends])
  );

  const toggleParticipant = (friendId: string) => {
    setParticipantIds((current) =>
      current.includes(friendId)
        ? current.filter((id) => id !== friendId)
        : [...current, friendId]
    );
  };

  const saveExpense = async () => {
    if (!description.trim()) {
      showNotice(
        "Missing description",
        "Enter what the expense was for.",
        "error"
      );
      return;
    }

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      showNotice(
        "Invalid amount",
        "Enter an amount greater than zero.",
        "error"
      );
      return;
    }

    if (Math.round(numericAmount * 100) !== numericAmount * 100) {
      showNotice(
        "Invalid amount",
        "Enter an amount with no more than 2 decimal places.",
        "error"
      );
      return;
    }

    if (participantIds.length === 0) {
      showNotice(
        "Select friends",
        "Choose at least one friend to share this expense with.",
        "error"
      );
      return;
    }

    try {
      setIsSaving(true);

      await api.post("/expenses", {
        description: description.trim(),
        notes: notes.trim(),
        totalAmount: numericAmount,
        currencyCode: "INR",
        expenseDate: new Date().toISOString().slice(0, 10),
        participantIds,
      });

      setDescription("");
      setNotes("");
      setAmount("");
      setParticipantIds([]);

      showNotice(
        "Expense saved",
        "Your expense has been saved successfully.",
        "success"
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Unable to save this expense. Please try again.";

      showNotice("Could not save expense", message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-app">
        <Text className="text-ink">
          Please log in to add an expense.
        </Text>
      </View>
    );
  }

  const noticeIcon =
    notice?.type === "success"
      ? "check-circle"
      : notice?.type === "error"
      ? "error"
      : "info";

  const noticeColor =
    notice?.type === "success"
      ? c.good
      : notice?.type === "error"
      ? c.danger
      : "#60A5FA";

  return (
    <View className="flex-1 bg-app">
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 28,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingFriends}
            onRefresh={loadFriends}
            tintColor={c.accent}
            colors={[c.accent]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View className="mb-6">
          <Text className="text-3xl font-bold text-ink">
            Add expense
          </Text>
          <Text className="mt-1 text-sm text-muted">
            Record a shared expense
          </Text>
        </View>

        {/* Amount */}
        <View className="mb-5 rounded-3xl border border-line bg-card p-5">
          <Text className="text-sm font-medium text-muted">
            Total amount
          </Text>

          <View className="mt-3 flex-row items-center">
            <Text className="mr-2 text-3xl font-bold text-accent">
              ₹
            </Text>

            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={c.muted}
              keyboardType="decimal-pad"
              className="flex-1 text-4xl font-bold text-ink"
            />
          </View>
        </View>

        {/* Description */}
        <Text className="mb-2 text-sm font-semibold text-ink-soft">
          Description
        </Text>

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. Dinner, groceries, taxi"
          placeholderTextColor={c.muted}
          className="mb-5 rounded-3xl border border-line bg-card px-4 py-4 text-base text-ink"
        />

        {/* Notes */}
        <Text className="mb-2 text-sm font-semibold text-ink-soft">
          Notes (optional)
        </Text>

        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Add details about this expense"
          placeholderTextColor={c.muted}
          multiline
          textAlignVertical="top"
          className="mb-5 min-h-[100px] rounded-3xl border border-line bg-card px-4 py-4 text-base text-ink"
        />

        {/* Payer */}
        <Text className="mb-3 text-sm font-semibold text-ink-soft">
          Paid by
        </Text>

        <View className="mb-5 flex-row items-center rounded-3xl border border-line bg-card px-4 py-4">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-raised">
            <AppIcon
              name="person-outline"
              size={18}
              color={c.inkSoft}
            />
          </View>

          <Text className="flex-1 text-base text-ink">
            {user.name || "You"} (You)
          </Text>

          <AppIcon
            name="check-circle"
            size={22}
            color={c.accent}
          />
        </View>

        {/* Friends */}
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-ink-soft">
            Split between friends
          </Text>

          <Text className="text-xs text-muted">
            {participantIds.length} selected
          </Text>
        </View>

        <View className="mb-5 overflow-hidden rounded-3xl border border-line bg-card">
          {loadingFriends ? (
            <View accessibilityLabel="Loading friends" className="px-4 py-1">
              {[1, 2, 3].map((item) => (
                <SkeletonRow key={item} />
              ))}
            </View>
          ) : friendsError ? (
            <StatusView
              compact
              tone="error"
              icon="cloud-off"
              title="Couldn't load friends"
              message={friendsError}
              actionLabel="Try again"
              onAction={loadFriends}
            />
          ) : friends.length === 0 ? (
            <StatusView
              compact
              icon="people-outline"
              title="No friends yet"
              message="Add friends first, then you can split expenses with them."
            />
          ) : (
            friends.map((friend, index) => {
              const selected = participantIds.includes(friend.id);

              return (
                <Pressable
                  key={friend.id}
                  onPress={() => toggleParticipant(friend.id)}
                  className={`flex-row items-center px-4 py-4 ${
                    index !== friends.length - 1
                      ? "border-b border-line"
                      : ""
                  }`}
                >
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-raised">
                    <Text className="text-xs font-bold text-ink-soft">
                      {friend.name
                        .split(" ")
                        .map((part) => part[0] ?? "")
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View className="flex-1">
                    <Text className="text-base text-ink">
                      {friend.name}
                    </Text>
                    {!!friend.email && (
                      <Text className="mt-0.5 text-xs text-faint">
                        {friend.email}
                      </Text>
                    )}
                  </View>

                  <AppIcon
                    name={selected ? "check-box" : "check-box-outline-blank"}
                    size={22}
                    color={selected ? c.accent : c.muted}
                  />
                </Pressable>
              );
            })
          )}
        </View>

        {/* Split preview */}
        <View className="mb-6 rounded-2xl border border-accent/20 bg-accent/10 p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-ink-soft">
              Each person's share
            </Text>

            <Text className="text-lg font-bold text-accent">
              ₹{splitAmount.toFixed(2)}
            </Text>
          </View>

          <Text className="mt-1 text-xs text-muted">
            Split equally between you and {participantIds.length}{" "}
            {participantIds.length === 1 ? "friend" : "friends"}
          </Text>
        </View>

        {/* Save */}
        <Pressable
          onPress={saveExpense}
          disabled={isSaving || loadingFriends || friends.length === 0}
          className={`items-center rounded-full py-4 ${
            isSaving || loadingFriends || friends.length === 0
              ? "bg-accent/50"
              : "bg-accent"
          }`}
        >
          {isSaving ? (
            <View className="flex-row items-center">
              <ActivityIndicator color="#FFFFFF" />
              <Text className="ml-2 text-base font-bold text-white">
                Saving...
              </Text>
            </View>
          ) : (
            <Text className="text-base font-bold text-white">
              Save expense
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* Custom notice modal */}
      <Modal
        visible={!!notice}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setNotice(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full rounded-3xl border border-line-strong bg-card p-6">
            <View className="mb-4 items-center">
              <AppIcon
                name={noticeIcon}
                size={48}
                color={noticeColor}
              />
            </View>

            <Text className="text-center text-xl font-bold text-ink">
              {notice?.title}
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-ink-soft">
              {notice?.message}
            </Text>

            <Pressable
              onPress={() => setNotice(null)}
              className="mt-6 items-center rounded-full bg-accent py-3.5"
            >
              <Text className="font-bold text-white">Okay</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}