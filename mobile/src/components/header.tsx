import { useThemeColors } from "@/context/ThemeContext";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { Entypo, Feather, Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { api } from "@/services/api";
import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import type { ThemeMode } from "@/context/ThemeContext";
import { Skeleton } from "@/components/skeleton";

type ExpenseParticipant = {
  userId?: string;
  shareAmount?: number | string;
  paymentStatus?: string;
};

type Expense = {
  id: string;
  description?: string;
  totalAmount?: number | string;
  myShare?: number | string;
  paymentStatus?: string;
  participants?: ExpenseParticipant[];
};

type NotificationItem = {
  id: string;
  title?: string;
  message?: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
};

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";

  return "Good night";
};

const formatAmount = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);

const toAmount = (value: number | string | undefined) => {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount : 0;
};

const getExpenseArray = (data: any): Expense[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.expenses)) return data.expenses;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const isUnpaid = (status?: string) => {
  const normalized = (status ?? "").trim().toLowerCase();

  return !["paid", "settled", "completed"].includes(normalized);
};

const getNotificationsArray = (data: any): NotificationItem[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.notifications)) return data.notifications;

  if (Array.isArray(data?.data?.notifications)) {
    return data.data.notifications;
  }

  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const getNotificationTitle = (notification: NotificationItem) => {
  if (notification.title?.trim()) {
    return notification.title;
  }

  switch ((notification.type ?? "").toLowerCase()) {
    case "expense":
    case "expense_created":
      return "New expense";

    case "friend_request":
      return "Friend request";

    case "payment":
    case "payment_submitted":
      return "Payment update";

    default:
      return "Notification";
  }
};

const formatNotificationDate = (value?: string) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

// Skeleton placeholder for loading balance values.
const BalanceSkeleton = () => <Skeleton className="h-7 w-28" />;

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: "light", label: "Light" },
  { mode: "dark", label: "Dark" },
];

const Header = () => {
  const c = useThemeColors();
  const { user, logout } = useUser();
  const { mode, setMode } = useTheme();

  const [due, setDue] = useState<number>(0);
  const [owed, setOwed] = useState<number>(0);
  const [loadingBalance, setLoadingBalance] = useState<boolean>(true);

  const [notificationCount, setNotificationCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationModalVisible, setNotificationModalVisible] =
    useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);

  const [newNotification, setNewNotification] =
    useState<NotificationItem | null>(null);

  const previousUnreadCount = useRef<number | null>(null);

  const loadBalance = useCallback(async () => {
    try {
      setLoadingBalance(true);

      const [createdResponse, sharedResponse] = await Promise.all([
        api.get("/expenses/created-by-me"),
        api.get("/expenses/shared-with-me"),
      ]);

      const createdExpenses = getExpenseArray(createdResponse.data);
      const sharedExpenses = getExpenseArray(sharedResponse.data);

      const totalDue = sharedExpenses.reduce((sum, expense) => {
        if (!isUnpaid(expense.paymentStatus)) return sum;

        return sum + toAmount(expense.myShare);
      }, 0);

      const totalOwed = createdExpenses.reduce((sum, expense) => {
        const unpaidShares = (expense.participants ?? [])
          .filter((participant) =>
            isUnpaid(participant.paymentStatus)
          )
          .reduce(
            (participantSum, participant) =>
              participantSum + toAmount(participant.shareAmount),
            0
          );

        return sum + unpaidShares;
      }, 0);

      setDue(totalDue);
      setOwed(totalOwed);
    } catch (error) {
      console.log("Unable to load header balance:", error);
    } finally {
      setLoadingBalance(false);
    }
  }, []);

  const loadUnreadCount = useCallback(async () => {
    try {
      const response = await api.get("/notifications/unread-count");
      const count = Number(response.data?.unreadCount ?? 0);

      if (Number.isFinite(count)) {
        setNotificationCount(count);
      }
    } catch (error) {
      console.log("Unable to load unread notification count:", error);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      setLoadingNotifications(true);
      setNotificationError("");

      const response = await api.get("/notifications", {
        params: {
          limit: 30,
          offset: 0,
        },
      });

      const items = getNotificationsArray(response.data);
      setNotifications(items);

      await loadUnreadCount();
    } catch (error) {
      console.log("Unable to load notifications:", error);
      setNotificationError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      setLoadingNotifications(false);
    }
  }, [loadUnreadCount]);

  const checkForNewNotifications = useCallback(async () => {
    try {
      const response = await api.get("/notifications/unread-count");
      const count = Number(response.data?.unreadCount ?? 0);

      if (!Number.isFinite(count)) return;

      setNotificationCount(count);

      if (previousUnreadCount.current === null) {
        previousUnreadCount.current = count;
        return;
      }

      if (count > previousUnreadCount.current) {
        const notificationsResponse = await api.get("/notifications", {
          params: {
            limit: 30,
            offset: 0,
          },
        });

        const items = getNotificationsArray(
          notificationsResponse.data
        );

        setNotifications(items);

        const latestUnread = items.find((item) => !item.isRead);

        if (latestUnread) {
          setNewNotification(latestUnread);
        }
      }

      previousUnreadCount.current = count;
    } catch (error) {
      console.log("Unable to check for new notifications:", error);
    }
  }, []);

  useEffect(() => {
    checkForNewNotifications();

    const interval = setInterval(() => {
      checkForNewNotifications();
    }, 10000);

    return () => clearInterval(interval);
  }, [checkForNewNotifications]);

  const openNotifications = async () => {
    setNotificationModalVisible(true);

    await Promise.all([
      loadNotifications(),
      loadUnreadCount(),
    ]);
  };

  const markAllAsRead = async () => {
    if (notificationCount === 0 || markingAllRead) return;

    try {
      setMarkingAllRead(true);

      await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      setNotificationCount(0);
      previousUnreadCount.current = 0;
    } catch (error) {
      console.log("Unable to mark notifications as read:", error);
      setNotificationError("Could not mark notifications as read.");
    } finally {
      setMarkingAllRead(false);
    }
  };

  const markOneAsRead = async (notificationId: string) => {
    const notification = notifications.find(
      (item) => item.id === notificationId
    );

    if (!notification || notification.isRead) return;

    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setNotificationCount((current) =>
        Math.max(0, current - 1)
      );

      previousUnreadCount.current = Math.max(
        0,
        (previousUnreadCount.current ?? 0) - 1
      );
    } catch (error) {
      console.log("Unable to mark notification as read:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBalance();
      checkForNewNotifications();
    }, [loadBalance, checkForNewNotifications])
  );

  const netBalance = owed - due;
  const displayName = user?.name?.trim() || "Welcome";
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      <View className="bg-app px-5 pb-6 pt-4">
        {/* Greeting and actions */}
        <View className="mb-6 flex-row items-center justify-between">
          <View className="mr-3 flex-1">
            <Text className="text-sm text-muted">
              Hi, {getGreeting()}
            </Text>

            <Text
              className="mt-1 text-2xl font-bold text-ink"
              numberOfLines={1}
            >
              {displayName}
            </Text>
          </View>

          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                notificationCount > 0
                  ? `${notificationCount} unread notifications`
                  : "Notifications"
              }
              onPress={openNotifications}
              className="h-11 w-11 items-center justify-center rounded-full bg-raised active:bg-raised-strong"
            >
              <Ionicons
                name="notifications-outline"
                size={21}
                color={c.inkSoft}
              />

              {notificationCount > 0 && (
                <View className="absolute -right-1 -top-1 min-w-[19px] h-[19px] items-center justify-center rounded-full border-2 border-app bg-rose-500 px-1">
                  <Text className="text-[10px] font-bold text-white">
                    {notificationCount > 9
                      ? "9+"
                      : notificationCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Profile"
              onPress={() => setProfileMenuVisible(true)}
              className="h-11 w-11 items-center justify-center rounded-full border-2 border-emerald-500 active:bg-raised"
            >
              <Text className="text-base font-bold text-accent">
                {initial}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Net balance */}
        <View className="mb-4 overflow-hidden rounded-3xl bg-raised p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-sm font-medium text-ink-soft">
              Your total balance
            </Text>

            <View className="h-9 w-9 items-center justify-center rounded-full bg-raised-strong">
              <Entypo
                name="wallet"
                size={22}
                color={c.accent}
              />
            </View>
          </View>

          {loadingBalance ? (
            <BalanceSkeleton />
          ) : (
            <Text
            className={`text-3xl font-bold ${
              netBalance < 0 ? "text-danger" : "text-accent"
            }`}
          >
            {netBalance < 0 ? "- " : ""}
            ₹{formatAmount(Math.abs(netBalance))}
          </Text>
          )}

          <View className="mt-4 flex-row items-center">
            <View
              className={`mr-2 h-2 w-2 rounded-full ${
                netBalance > 0
                  ? "bg-emerald-400"
                  : netBalance < 0
                    ? "bg-rose-400"
                    : "bg-muted"
              }`}
            />

            <Text className="text-xs text-muted">
              {loadingBalance
                ? "Calculating your balance"
                : netBalance > 0
                  ? "You are owed overall"
                  : netBalance < 0
                    ? "You owe overall"
                    : "You are all settled up"}
            </Text>
          </View>
        </View>

        {/* You owe / you're owed */}
        <View className="flex-row gap-3">
          <View className="flex-1 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
            <View className="mb-3 flex-row items-center">
              <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-rose-400/15">
                <Feather
                  name="arrow-up-right"
                  size={18}
                  color={c.danger}
                />
              </View>

              <Text className="text-sm font-medium text-danger">
                You owe
              </Text>
            </View>

            {loadingBalance ? (
              <BalanceSkeleton />
            ) : (
              <Text className="text-xl font-bold text-ink">
                ₹{formatAmount(due)}
              </Text>
            )}

            <Text className="mt-1 text-xs text-danger/70">
              To friends
            </Text>
          </View>

          <View className="flex-1 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
            <View className="mb-3 flex-row items-center">
              <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-emerald-400/15">
                <Feather
                  name="arrow-down-left"
                  size={18}
                  color={c.accent}
                />
              </View>

              <Text className="text-sm font-medium text-accent">
                You're owed
              </Text>
            </View>

            {loadingBalance ? (
              <BalanceSkeleton />
            ) : (
              <Text className="text-xl font-bold text-ink">
                ₹{formatAmount(owed)}
              </Text>
            )}

            <Text className="mt-1 text-xs text-accent/70">
              By friends
            </Text>
          </View>
        </View>
      </View>

      {/* Profile dropdown */}
      <Modal
        visible={profileMenuVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setProfileMenuVisible(false)}
      >
        <Pressable
          className="flex-1"
          onPress={() => setProfileMenuVisible(false)}
        >
          <Pressable
            onPress={() => {}}
            className="absolute right-5 top-24 w-60 overflow-hidden rounded-2xl border border-line-strong bg-card shadow-lg"
          >
            <View className="border-b border-line px-4 py-3">
              <Text
                className="text-sm font-semibold text-ink"
                numberOfLines={1}
              >
                {displayName}
              </Text>

              {user?.email ? (
                <Text
                  className="mt-0.5 text-xs text-muted"
                  numberOfLines={1}
                >
                  {user.email}
                </Text>
              ) : null}
            </View>

            <View className="border-b border-line px-4 py-3">
              <Text className="mb-2 text-xs font-semibold text-muted">
                Appearance
              </Text>

              <View className="flex-row rounded-xl bg-raised p-1">
                {THEME_OPTIONS.map((option) => {
                  const selected = mode === option.mode;

                  return (
                    <Pressable
                      key={option.mode}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setMode(option.mode)}
                      className={`flex-1 items-center rounded-lg py-2 ${
                        selected ? "bg-emerald-400" : ""
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selected ? "text-slate-950" : "text-ink-soft"
                        }`}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                setProfileMenuVisible(false);
                await logout();
              }}
              className="flex-row items-center px-4 py-3.5 active:bg-raised"
            >
              <Ionicons
                name="log-out-outline"
                size={18}
                color={c.danger}
              />
              <Text className="ml-2.5 text-sm font-semibold text-danger">
                Log out
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Notifications list modal */}
      <Modal
        visible={notificationModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() =>
          setNotificationModalVisible(false)
        }
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/70 px-5"
          onPress={() => setNotificationModalVisible(false)}
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-line-strong bg-card"
          >
            <View className="flex-row items-center justify-between border-b border-line px-5 py-4">
              <View className="flex-row items-center">
                <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-emerald-400/10">
                  <Ionicons
                    name="notifications-outline"
                    size={22}
                    color={c.accent}
                  />
                </View>

                <View>
                  <Text className="text-lg font-bold text-ink">
                    Notifications
                  </Text>

                  <Text className="text-xs text-muted">
                    {notificationCount > 0
                      ? `${notificationCount} unread`
                      : "You're all caught up"}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close notifications"
                onPress={() =>
                  setNotificationModalVisible(false)
                }
                className="h-9 w-9 items-center justify-center rounded-full bg-raised"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={c.inkSoft}
                />
              </Pressable>
            </View>

            {notificationCount > 0 && (
              <View className="items-end px-4 pt-3">
                <Pressable
                  disabled={markingAllRead}
                  onPress={markAllAsRead}
                >
                  <Text className="text-sm font-semibold text-accent">
                    {markingAllRead
                      ? "Marking..."
                      : "Mark all as read"}
                  </Text>
                </Pressable>
              </View>
            )}

            <ScrollView className="max-h-96">
              {loadingNotifications ? (
                <View className="px-5 py-5">
                  {[1, 2, 3].map((item) => (
                    <View
                      key={item}
                      className="mb-4 flex-row items-start"
                    >
                      <View className="mr-3 h-9 w-9 rounded-full bg-raised" />

                      <View className="flex-1">
                        <View className="h-4 w-32 rounded bg-raised" />
                        <View className="mt-2 h-3 w-full rounded bg-raised" />
                        <View className="mt-2 h-3 w-20 rounded bg-raised" />
                      </View>
                    </View>
                  ))}
                </View>
              ) : notificationError ? (
                <View className="items-center px-6 py-8">
                  <Text className="text-center text-sm text-danger">
                    {notificationError}
                  </Text>

                  <Pressable
                    onPress={loadNotifications}
                    className="mt-4 rounded-xl bg-raised px-4 py-2"
                  >
                    <Text className="font-semibold text-ink">
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ) : notifications.length === 0 ? (
                <View className="items-center px-6 py-10">
                  <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-raised">
                    <Ionicons
                      name="notifications-off-outline"
                      size={30}
                      color={c.muted}
                    />
                  </View>

                  <Text className="text-base font-semibold text-ink">
                    You're all caught up
                  </Text>

                  <Text className="mt-2 text-center text-sm leading-5 text-muted">
                    Expense updates and friend activity will appear here.
                  </Text>
                </View>
              ) : (
                notifications.map((notification) => (
                  <Pressable
                    key={notification.id}
                    onPress={() =>
                      markOneAsRead(notification.id)
                    }
                    className={`border-b border-line px-5 py-4 ${
                      notification.isRead
                        ? "bg-card"
                        : "bg-raised/60"
                    }`}
                  >
                    <View className="flex-row items-start">
                      <View className="mr-3 mt-1 h-9 w-9 items-center justify-center rounded-full bg-raised">
                        <Ionicons
                          name="notifications-outline"
                          size={18}
                          color={c.accent}
                        />
                      </View>

                      <View className="flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="mr-2 flex-1 text-sm font-semibold text-ink">
                            {getNotificationTitle(notification)}
                          </Text>

                          {!notification.isRead && (
                            <View className="h-2 w-2 rounded-full bg-emerald-400" />
                          )}
                        </View>

                        <Text className="mt-1 text-sm leading-5 text-ink-soft">
                          {notification.message ||
                            "You have a new update."}
                        </Text>

                        <Text className="mt-2 text-xs text-faint">
                          {formatNotificationDate(
                            notification.createdAt
                          )}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>

            <View className="border-t border-line p-4">
              <Pressable
                onPress={() =>
                  setNotificationModalVisible(false)
                }
                className="items-center rounded-xl bg-emerald-500 py-3 active:bg-emerald-600"
              >
                <Text className="font-semibold text-slate-950">
                  Close
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Automatic new-notification popup */}
      <Modal
        visible={!!newNotification}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setNewNotification(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-sm rounded-3xl border border-line-strong bg-card p-6">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-emerald-400/10">
              <Ionicons
                name="notifications"
                size={28}
                color={c.accent}
              />
            </View>

            <Text className="text-xl font-bold text-ink">
              {newNotification
                ? getNotificationTitle(newNotification)
                : "New notification"}
            </Text>

            <Text className="mt-3 text-sm leading-6 text-ink-soft">
              {newNotification?.message ||
                "You have a new update."}
            </Text>

            <Text className="mt-3 text-xs text-faint">
              {formatNotificationDate(
                newNotification?.createdAt
              )}
            </Text>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                onPress={() => setNewNotification(null)}
                className="flex-1 items-center rounded-xl bg-raised py-3"
              >
                <Text className="font-semibold text-ink">
                  Dismiss
                </Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  const notification = newNotification;

                  if (notification) {
                    await markOneAsRead(notification.id);
                  }

                  setNewNotification(null);
                  setNotificationModalVisible(true);
                  await loadNotifications();
                }}
                className="flex-1 items-center rounded-xl bg-emerald-500 py-3"
              >
                <Text className="font-semibold text-slate-950">
                  View
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default Header;