import { SkeletonRow } from "@/components/skeleton";
import { useThemeColors } from "@/context/ThemeContext";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/services/api";

type Friend = {
  id: string;
  name: string;
  email?: string;
};

type IncomingRequest = {
  id: string;
  sender: Friend;
};

type UserSearchResult = Friend & {
  isFriend: boolean;
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getArrayFromResponse<T>(data: unknown, key?: string): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === "object") {
    const response = data as Record<string, unknown>;

    if (key && Array.isArray(response[key])) {
      return response[key] as T[];
    }

    if (Array.isArray(response.data)) {
      return response.data as T[];
    }
  }

  return [];
}

function getErrorMessage(error: any, fallback: string) {
  return error?.response?.data?.message || error?.message || fallback;
}

export default function FriendsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingRequest[]>(
    []
  );
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [sendingRequestId, setSendingRequestId] = useState("");
  const [processingRequestId, setProcessingRequestId] = useState("");
  const [unfriendingId, setUnfriendingId] = useState("");

  const [friendToUnfriend, setFriendToUnfriend] = useState<Friend | null>(
    null
  );

  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    type: "success" | "error";
  } | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  const loadFriends = useCallback(async () => {
    try {
      setErrorMessage("");

      const [friendsResponse, requestsResponse] = await Promise.all([
        api.get("/friends"),
        api.get("/friends/requests/incoming"),
      ]);

      const friendRows = getArrayFromResponse<Friend>(
        friendsResponse.data,
        "friends"
      );

      const requestRows = getArrayFromResponse<any>(
        requestsResponse.data,
        "requests"
      );

      const normalizedFriends = friendRows
        .map((row) => ({
          id: String(row.id ?? ""),
          name: String(row.name ?? ""),
          email: typeof row.email === "string" ? row.email : undefined,
        }))
        .filter((friend) => friend.id && friend.name);

      setFriends(normalizedFriends);

      setIncomingRequests(
        requestRows
          .map((row) => ({
            id: String(row.id ?? row.requestId ?? ""),
            sender: {
              id: String(row.sender?.id ?? ""),
              name: String(row.sender?.name ?? "Unknown user"),
              email:
                typeof row.sender?.email === "string"
                  ? row.sender.email
                  : undefined,
            },
          }))
          .filter((request) => request.id && request.sender.id)
      );
    } catch (error: any) {
      setErrorMessage(getErrorMessage(error, "Unable to load friends."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadFriends();
  }, [loadFriends]);

  const filteredFriends = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return friends;
    }

    return friends.filter((friend) =>
      friend.name.toLowerCase().includes(value)
    );
  }, [friends, search]);

  // Search for people automatically, shortly after the user stops typing.
  useEffect(() => {
    const searchText = search.trim();

    setSearchResults([]);
    setSearchMessage("");
    setRequestError("");

    if (searchText.length < 2) {
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/friends/search", {
          params: { q: searchText },
        });

        if (cancelled) return;

        const users = getArrayFromResponse<Friend>(response.data);
        const friendIds = new Set(friends.map((friend) => friend.id));

        // Existing friends already show in the list below.
        const people: UserSearchResult[] = users
          .map((user) => ({
            id: String(user.id ?? ""),
            name: String(user.name ?? ""),
            email: typeof user.email === "string" ? user.email : undefined,
            isFriend: false,
          }))
          .filter(
            (user) => user.id && user.name && !friendIds.has(user.id)
          );

        setSearchResults(people);
      } catch (error: any) {
        if (!cancelled) {
          setSearchMessage(
            getErrorMessage(error, "Unable to search for users.")
          );
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, friends]);

  const sendFriendRequest = async (user: UserSearchResult) => {
    if (user.isFriend) {
      return;
    }

    setSendingRequestId(user.id);
    setRequestError("");

    try {
      await api.post("/friends/requests", {
        receiverId: user.id,
      });

      setNotice({
        title: "Request sent",
        message: `Your friend request has been sent to ${user.name}.`,
        type: "success",
      });

      setSearchResults((current) =>
        current.filter((result) => result.id !== user.id)
      );
    } catch (error: any) {
      setRequestError(
        getErrorMessage(error, "Unable to send friend request.")
      );
    } finally {
      setSendingRequestId("");
    }
  };

  const unfriendUser = async () => {
    if (!friendToUnfriend) {
      return;
    }

    const friend = friendToUnfriend;
    setUnfriendingId(friend.id);

    try {
      await api.delete(`/friends/${friend.id}`);

      setFriends((current) =>
        current.filter((item) => item.id !== friend.id)
      );

      setSearchResults((current) =>
        current.map((user) =>
          user.id === friend.id ? { ...user, isFriend: false } : user
        )
      );

      setFriendToUnfriend(null);

      setNotice({
        title: "Friend removed",
        message: `${friend.name} has been removed from your friends list.`,
        type: "success",
      });
    } catch (error: any) {
      setFriendToUnfriend(null);

      setNotice({
        title: "Unable to unfriend",
        message: getErrorMessage(
          error,
          "Could not remove this friend. Please try again."
        ),
        type: "error",
      });
    } finally {
      setUnfriendingId("");
    }
  };

  const respondToRequest = async (
    request: IncomingRequest,
    action: "accept" | "decline"
  ) => {
    setProcessingRequestId(request.id);

    try {
      await api.patch(`/friends/requests/${request.id}`, {
        action,
      });

      setIncomingRequests((current) =>
        current.filter((item) => item.id !== request.id)
      );

      if (action === "accept") {
        await loadFriends();

        setNotice({
          title: "Friend added!",
          message: `${request.sender.name} is now in your friends list.`,
          type: "success",
        });
      } else {
        setNotice({
          title: "Request declined",
          message: "The friend request has been declined.",
          type: "success",
        });
      }
    } catch (error: any) {
      setNotice({
        title: "Something went wrong",
        message: getErrorMessage(error, "Please try again."),
        type: "error",
      });
    } finally {
      setProcessingRequestId("");
    }
  };

  return (
    <View className="flex-1 bg-app">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
        <View className="mb-6 flex-row items-center justify-between">
          <View>
            <Text className="text-3xl font-bold text-ink">Friends</Text>
            <Text className="mt-1 text-sm text-muted">
              Your people, your shared expenses
            </Text>
          </View>

          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15">
            <Ionicons name="people" size={22} color={c.accent} />
          </View>
        </View>

        {!loading && incomingRequests.length > 0 && (
          <View className="mb-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-xs font-bold tracking-widest text-muted">
                FRIEND REQUESTS
              </Text>

              <View className="rounded-full bg-emerald-400 px-2.5 py-1">
                <Text className="text-xs font-bold text-slate-950">
                  {incomingRequests.length}
                </Text>
              </View>
            </View>

            <View className="overflow-hidden rounded-2xl border border-line bg-card">
              {incomingRequests.map((request, index) => {
                const processing = processingRequestId === request.id;

                return (
                  <View
                    key={request.id}
                    className={`px-4 py-4 ${
                      index !== incomingRequests.length - 1
                        ? "border-b border-line"
                        : ""
                    }`}
                  >
                    <View className="flex-row items-center">
                      <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-emerald-400/15">
                        <Text className="text-sm font-bold text-accent">
                          {getInitials(request.sender.name)}
                        </Text>
                      </View>

                      <View className="flex-1">
                        <Text className="text-base font-semibold text-ink">
                          {request.sender.name}
                        </Text>
                        <Text className="mt-1 text-xs text-muted">
                          {request.sender.email ?? "Wants to be your friend"}
                        </Text>
                      </View>
                    </View>

                    <View className="mt-3 flex-row gap-3">
                      <Pressable
                        disabled={processing}
                        onPress={() => respondToRequest(request, "accept")}
                        className="flex-1 items-center rounded-xl bg-emerald-400 py-3"
                      >
                        {processing ? (
                          <ActivityIndicator color="#07111F" />
                        ) : (
                          <Text className="font-bold text-slate-950">
                            Accept
                          </Text>
                        )}
                      </Pressable>

                      <Pressable
                        disabled={processing}
                        onPress={() => respondToRequest(request, "decline")}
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
          </View>
        )}

        <View className="mb-6">
          <View className="flex-row items-center rounded-2xl border border-line bg-card px-4">
            <Ionicons name="search-outline" size={18} color={c.muted} />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search friends or find people"
              placeholderTextColor={c.muted}
              accessibilityLabel="Search friends or find people"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              className="ml-2 flex-1 py-3.5 text-ink"
            />

            {searching ? (
              <ActivityIndicator size="small" color={c.accent} />
            ) : search ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch("")}
                hitSlop={10}
              >
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </Pressable>
            ) : null}
          </View>

          {!!searchMessage && (
            <Text className="mt-3 text-sm text-danger">{searchMessage}</Text>
          )}

          {!!requestError && (
            <Text className="mt-3 text-sm text-danger">{requestError}</Text>
          )}

          {searchResults.length > 0 && (
            <View className="mt-4">
              <Text className="mb-3 text-xs font-bold tracking-widest text-muted">
                PEOPLE YOU CAN ADD
              </Text>

              <View className="overflow-hidden rounded-2xl border border-line bg-card">
                {searchResults.map((user, index) => (
                  <View
                    key={user.id}
                    className={`flex-row items-center px-4 py-3 ${
                      index !== searchResults.length - 1
                        ? "border-b border-line"
                        : ""
                    }`}
                  >
                    <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15">
                      <Text className="text-sm font-bold text-accent">
                        {getInitials(user.name)}
                      </Text>
                    </View>

                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-semibold text-ink"
                      >
                        {user.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="mt-1 text-xs text-muted"
                      >
                        {user.email ?? ""}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => sendFriendRequest(user)}
                      disabled={sendingRequestId === user.id}
                      className="ml-3 rounded-xl bg-emerald-400 px-4 py-2"
                    >
                      {sendingRequestId === user.id ? (
                        <ActivityIndicator color="#07111F" />
                      ) : (
                        <Text className="text-xs font-bold text-slate-950">
                          Add
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xs font-bold tracking-widest text-muted">
            YOUR FRIENDS
          </Text>

          <Text className="text-xs text-faint">{friends.length}</Text>
        </View>

        {loading ? (
          <View
            accessibilityLabel="Loading friends"
            className="rounded-2xl border border-line bg-card px-4 py-1"
          >
            {[1, 2, 3, 4].map((item) => (
              <SkeletonRow key={item} />
            ))}
          </View>
        ) : errorMessage ? (
          <View className="items-center rounded-2xl border border-line bg-card px-5 py-8">
            <Ionicons
              name="cloud-offline-outline"
              size={30}
              color={c.muted}
            />

            <Text className="mt-3 text-center text-base font-semibold text-ink">
              Could not load friends
            </Text>

            <Text className="mt-2 text-center text-sm text-muted">
              {errorMessage}
            </Text>

            <Pressable
              onPress={loadFriends}
              className="mt-5 rounded-xl bg-emerald-400 px-5 py-3"
            >
              <Text className="font-semibold text-slate-950">Try again</Text>
            </Pressable>
          </View>
        ) : filteredFriends.length === 0 ? (
          <View className="items-center py-12">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-raised">
              <Ionicons
                name="people-outline"
                size={28}
                color={c.muted}
              />
            </View>

            <Text className="mt-4 text-base font-semibold text-ink">
              {search
                ? "No friends found"
                : "No friends yet"}
            </Text>

            <Text className="mt-1 text-center text-sm text-muted">
              {search
                ? "Try another name"
                : "Add friends to start sharing expenses"}
            </Text>
          </View>
        ) : (
          <View className="overflow-hidden rounded-2xl border border-line bg-card">
            {filteredFriends.map((friend, index) => (
              <View
                key={friend.id}
                className={`flex-row items-center px-4 py-4 ${
                  index !== filteredFriends.length - 1
                    ? "border-b border-line"
                    : ""
                }`}
              >
                <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-emerald-400/15">
                  <Text className="text-sm font-bold text-accent">
                    {getInitials(friend.name)}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-base font-semibold text-ink"
                  >
                    {friend.name}
                  </Text>

                  <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-muted"
                  >
                    {friend.email ?? "Friend"}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setFriendToUnfriend(friend)}
                  disabled={unfriendingId === friend.id}
                  className="ml-3 flex-row items-center rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2"
                >
                  {unfriendingId === friend.id ? (
                    <ActivityIndicator color={c.danger} />
                  ) : (
                    <>
                      <Ionicons
                        name="person-remove-outline"
                        size={15}
                        color={c.danger}
                      />
                      <Text className="ml-1.5 text-xs font-semibold text-danger">
                        Unfriend
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Unfriend confirmation modal */}
      <Modal
        visible={!!friendToUnfriend}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFriendToUnfriend(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-sm rounded-3xl border border-line-strong bg-card p-6">
            <View className="mb-5 items-center">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-red-400/15">
                <Ionicons
                  name="person-remove-outline"
                  size={32}
                  color={c.danger}
                />
              </View>

              <Text className="mt-4 text-center text-xl font-bold text-ink">
                Unfriend {friendToUnfriend?.name}?
              </Text>

              <Text className="mt-2 text-center text-sm leading-6 text-muted">
                This person will be removed from your friends list. You can send
                them a friend request again later.
              </Text>
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setFriendToUnfriend(null)}
                disabled={!!unfriendingId}
                className="flex-1 items-center rounded-2xl border border-line-strong bg-raised py-3.5"
              >
                <Text className="font-semibold text-ink-soft">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={unfriendUser}
                disabled={
                  !!unfriendingId ||
                  !friendToUnfriend
                }
                className="flex-1 items-center rounded-2xl bg-red-500 py-3.5"
              >
                {unfriendingId ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-bold text-white">Unfriend</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success and error notice modal */}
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
              <View
                className={`h-16 w-16 items-center justify-center rounded-2xl ${
                  notice?.type === "error"
                    ? "bg-red-400/15"
                    : "bg-emerald-400/15"
                }`}
              >
                <Ionicons
                  name={
                    notice?.type === "error"
                      ? "alert-circle"
                      : "checkmark-circle"
                  }
                  size={34}
                  color={
                    notice?.type === "error" ? c.danger : c.accent
                  }
                />
              </View>

              <Text className="mt-4 text-center text-xl font-bold text-ink">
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
    </View>
  );
}