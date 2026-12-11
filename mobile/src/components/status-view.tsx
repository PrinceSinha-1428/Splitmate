import { Pressable, Text, View } from "react-native";
import AppIcon from "@/components/app-icon";
import type { AppIconName } from "@/components/app-icon";
import { useThemeColors } from "@/context/ThemeContext";

type Tone = "neutral" | "error" | "success";

type StatusViewProps = {
  icon: AppIconName;
  title: string;
  message?: string;
  tone?: Tone;
  actionLabel?: string;
  onAction?: () => void;
  /** Draw it as its own white tile. Leave off inside a card or modal. */
  card?: boolean;
  /** Smaller art and padding, for use inside a card or list. */
  compact?: boolean;
};

/**
 * One look for every "nothing here", "couldn't load" and "done" state:
 * an outlined blob with an icon and two small accents, a centred title,
 * a muted line of detail and an optional pill button.
 */
export default function StatusView({
  icon,
  title,
  message,
  tone = "neutral",
  actionLabel,
  onAction,
  card = false,
  compact = false,
}: StatusViewProps) {
  const c = useThemeColors();
  const color =
    tone === "error" ? c.danger : tone === "success" ? c.good : c.accent;
  const tint =
    tone === "error"
      ? "bg-danger/10"
      : tone === "success"
        ? "bg-good/10"
        : "bg-accent/10";
  const size = compact ? "h-20 w-20" : "h-28 w-28";

  return (
    <View
      className={`items-center ${compact ? "px-5 py-7" : "px-6 py-10"} ${
        card ? "rounded-3xl border border-line bg-card" : ""
      }`}
    >
      <View className={`${size} items-center justify-center`}>
        <View
          className={`absolute inset-0 rounded-[36px] border border-ink/70 ${tint}`}
          style={{ transform: [{ rotate: "-8deg" }] }}
        />
        <View
          className="absolute -right-1 top-1 h-3 w-3 rounded-full border border-ink/70 bg-card"
        />
        <View
          className="absolute -left-1 bottom-2 h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
        />
        <AppIcon name={icon} size={compact ? 44 : 60} color={color} />
      </View>

      <Text
        className={`text-center font-bold text-ink ${
          compact ? "mt-4 text-base" : "mt-6 text-xl"
        }`}
      >
        {title}
      </Text>

      {message ? (
        <Text className="mt-2 max-w-xs text-center text-sm leading-5 text-muted">
          {message}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          className="mt-5 rounded-full bg-accent px-7 py-3 active:opacity-80"
        >
          <Text className="text-sm font-bold text-white">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
