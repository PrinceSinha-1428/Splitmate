import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import AppIcon from "@/components/app-icon";
import type { AppIconName } from "@/components/app-icon";
import { Skeleton } from "@/components/skeleton";

// Home pieces for the MoonRow look: a white analytics-style balance card
// with a split bar, and the shortcuts as one divided card.

type BalanceProps = {
  loading: boolean;
  net: number;
  due: number;
  owed: number;
  format: (amount: number) => string;
};

export function MoonrowBalanceCard({
  loading,
  net,
  due,
  owed,
  format,
}: BalanceProps) {
  const total = due + owed;
  // Each side keeps a sliver so a tiny amount is still visible.
  const dueShare = total > 0 ? Math.max(0.06, due / total) : 0;
  const owedShare = total > 0 ? Math.max(0.06, owed / total) : 0;

  return (
    <View className="rounded-3xl border border-line bg-card p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <AppIcon name="account-balance-wallet" size={28} />
          <Text className="ml-2.5 text-sm font-semibold text-ink">
            Total balance
          </Text>
        </View>

        <View
          className={`rounded-full px-2.5 py-1 ${
            net < 0 ? "bg-danger/10" : "bg-good/10"
          }`}
        >
          <Text
            className={`text-[11px] font-bold ${
              net < 0 ? "text-danger" : "text-good"
            }`}
          >
            {loading
              ? "Updating"
              : net > 0
                ? "You're owed"
                : net < 0
                  ? "You owe"
                  : "Settled"}
          </Text>
        </View>
      </View>

      {loading ? (
        <Skeleton className="mt-4 h-10 w-44" />
      ) : (
        <Text
          className="mt-3 text-[42px] font-extrabold leading-[48px] text-ink"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {net < 0 ? "- " : ""}₹{format(Math.abs(net))}
        </Text>
      )}

      {/* Split bar: orange is what you owe, navy is what you're owed. */}
      <View className="mt-5 h-3 flex-row overflow-hidden rounded-full bg-raised-strong">
        {total > 0 ? (
          <>
            <View className="bg-accent" style={{ flex: dueShare }} />
            <View className="w-1 bg-card" />
            <View className="bg-ink" style={{ flex: owedShare }} />
          </>
        ) : null}
      </View>

      <View className="mt-4 flex-row">
        <View className="flex-1 border-l-2 border-accent pl-3">
          <Text className="text-xs text-muted">You owe</Text>
          {loading ? (
            <Skeleton className="mt-1.5 h-5 w-20" />
          ) : (
            <Text className="mt-0.5 text-lg font-bold text-ink">
              ₹{format(due)}
            </Text>
          )}
        </View>

        <View className="flex-1 border-l-2 border-ink pl-3">
          <Text className="text-xs text-muted">You're owed</Text>
          {loading ? (
            <Skeleton className="mt-1.5 h-5 w-20" />
          ) : (
            <Text className="mt-0.5 text-lg font-bold text-ink">
              ₹{format(owed)}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const ACTIONS: { label: string; icon: AppIconName; href: string }[] = [
  { label: "Add\nexpense", icon: "add", href: "/add-expense" },
  { label: "Your\nfriends", icon: "people", href: "/friends" },
  { label: "All\nbalances", icon: "balance", href: "/balances" },
  { label: "Recent\nactivity", icon: "receipt-long", href: "/activity" },
];

export function MoonrowActions() {
  const router = useRouter();

  return (
    <View className="mt-3 flex-row overflow-hidden rounded-3xl border border-line bg-card">
      {ACTIONS.map((action, index) => (
        <Pressable
          key={action.href}
          accessibilityRole="button"
          accessibilityLabel={action.label.replace("\n", " ")}
          onPress={() => router.push(action.href as never)}
          className={`flex-1 items-center px-1 py-4 active:bg-raised ${
            index > 0 ? "border-l border-line" : ""
          }`}
        >
          <AppIcon name={action.icon} size={30} />
          <Text className="mt-2 text-center text-[11px] font-medium leading-4 text-ink-soft">
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
