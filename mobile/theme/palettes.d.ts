export type UiVariant = "lavender" | "moonrow";
type Tokens = Record<string, string>;
export const palettes: Record<UiVariant, { light: Tokens; dark: Tokens }>;
export const variant: UiVariant;
