import { View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { variant } from "../../theme/palettes";

type Glyph = ComponentProps<typeof MaterialCommunityIcons>["name"];

type IconSpec = {
  glyph: Glyph;
  /** Tile colour, and the glyph colour when drawn without a tile. */
  hue: string;
  /** Always a bare glyph: small controls like chevrons and checkboxes. */
  plain?: boolean;
};

// One icon system for the whole app: a white glyph on a vivid rounded tile.
// Each meaning keeps one colour everywhere it appears.
const icons = {
  home: { glyph: "home-variant", hue: "#2B4BFF" },
  people: { glyph: "account-group", hue: "#8B5CF6" },
  "people-outline": { glyph: "account-group", hue: "#8B5CF6" },
  "person-outline": { glyph: "account", hue: "#6366F1" },
  "account-circle": { glyph: "account", hue: "#6366F1" },
  "person-remove": { glyph: "account-remove", hue: "#F43F5E" },
  add: { glyph: "plus-thick", hue: "#2B4BFF" },
  "add-circle": { glyph: "plus-thick", hue: "#2B4BFF" },
  receipt: { glyph: "receipt-text", hue: "#F59E0B" },
  "receipt-long": { glyph: "receipt-text", hue: "#F59E0B" },
  "account-balance-wallet": { glyph: "wallet", hue: "#F59E0B" },
  balance: { glyph: "cash-multiple", hue: "#10B981" },
  notifications: { glyph: "bell", hue: "#F59E0B" },
  "notifications-none": { glyph: "bell", hue: "#F59E0B" },
  "notifications-off": { glyph: "bell-off", hue: "#94A3B8" },
  "cloud-off": { glyph: "cloud-off-outline", hue: "#64748B" },
  "check-circle": { glyph: "check-bold", hue: "#10B981" },
  error: { glyph: "alert", hue: "#F43F5E" },
  "error-outline": { glyph: "alert", hue: "#F43F5E" },
  info: { glyph: "information-variant", hue: "#3B82F6" },
  "delete-outline": { glyph: "close-thick", hue: "#F43F5E" },
  "north-east": { glyph: "arrow-top-right", hue: "#F43F5E" },
  "south-west": { glyph: "arrow-bottom-left", hue: "#10B981" },
  "arrow-circle-down": { glyph: "arrow-down", hue: "#F43F5E" },
  "arrow-circle-up": { glyph: "arrow-up", hue: "#10B981" },
  logout: { glyph: "logout", hue: "#F43F5E" },
  "pie-chart-outline": { glyph: "chart-pie", hue: "#8B5CF6" },
  search: { glyph: "magnify", hue: "#6366F1", plain: true },
  cancel: { glyph: "close-circle", hue: "#64748B", plain: true },
  close: { glyph: "close", hue: "#64748B", plain: true },
  "chevron-right": { glyph: "chevron-right", hue: "#64748B", plain: true },
  "arrow-forward": { glyph: "arrow-right", hue: "#64748B", plain: true },
  "check-box": { glyph: "checkbox-marked", hue: "#2B4BFF", plain: true },
  "check-box-outline-blank": { glyph: "checkbox-blank-outline", hue: "#94A3B8", plain: true },
} satisfies Record<string, IconSpec>;

export type AppIconName = keyof typeof icons;

// In the MoonRow look every tile is a navy disc, with orange kept for "Add".
const MOONROW = variant === "moonrow";
const MOONROW_TILE = "#1B2647";
const MOONROW_ADD = "#F26522";

// Below this size a tile would be a smudge, so the bare glyph is drawn.
const TILE_MIN_SIZE = 24;

type AppIconProps = {
  name: AppIconName;
  size?: number;
  /** Colour for a bare glyph. Tiles always use the icon's own colour. */
  color?: string;
  /** Fade the icon, e.g. for an unselected tab. */
  dim?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function AppIcon({
  name,
  size = 24,
  color,
  dim,
  style,
}: AppIconProps) {
  const spec: IconSpec = icons[name];
  const opacity = dim ? 0.5 : 1;
  const tileColor = !MOONROW
    ? spec.hue
    : name === "add" || name === "add-circle"
      ? MOONROW_ADD
      : MOONROW_TILE;

  if (spec.plain || size < TILE_MIN_SIZE) {
    return (
      <MaterialCommunityIcons
        name={spec.glyph}
        size={size}
        color={color ?? spec.hue}
        style={{ opacity }}
      />
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: MOONROW ? size / 2 : size * 0.32,
          backgroundColor: tileColor,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          opacity,
        },
        style,
      ]}
    >
      {/* Soft highlight in the top-left corner for a little depth. */}
      <View
        style={{
          position: "absolute",
          top: -size * 0.45,
          left: -size * 0.25,
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: "#FFFFFF",
          opacity: MOONROW ? 0 : 0.18,
        }}
      />
      <MaterialCommunityIcons
        name={spec.glyph}
        size={Math.round(size * (MOONROW ? 0.54 : 0.6))}
        color="#FFFFFF"
      />
    </View>
  );
}
