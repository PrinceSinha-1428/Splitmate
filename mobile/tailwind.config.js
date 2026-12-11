/** @type {import('tailwindcss').Config} */
const plugin = require("tailwindcss/plugin");
const { palettes, variant } = require("./theme/palettes");

const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const cssVars = (tokens) =>
  Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [`--${name}`, value])
  );

const palette = palettes[variant];

module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // "class" lets the app switch between light and dark itself (see
  // ThemeContext) instead of only following the system setting.
  darkMode: "class",
  theme: {
    extend: {
      // Values come from theme/palettes.js, one set per look and mode.
      colors: Object.fromEntries(
        Object.keys(palette.light).map((name) => [name, token(name)])
      ),
      // The MoonRow look uses tighter corners on cards and controls.
      ...(variant === "moonrow"
        ? { borderRadius: { "2xl": "12px", "3xl": "16px" } }
        : {}),
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": cssVars(palette.light),
        ".dark:root": cssVars(palette.dark),
      });
    }),
  ],
};
