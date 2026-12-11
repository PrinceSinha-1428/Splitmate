/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // "class" lets the app switch between light and dark itself (see
  // ThemeContext) instead of only following the system setting.
  darkMode: "class",
  theme: {
    extend: {
      // Values live in global.css, one set for light and one for dark.
      colors: {
        app: token("app"),
        card: token("card"),
        raised: token("raised"),
        "raised-strong": token("raised-strong"),
        field: token("field"),
        line: token("line"),
        "line-strong": token("line-strong"),
        ink: token("ink"),
        "ink-soft": token("ink-soft"),
        muted: token("muted"),
        faint: token("faint"),
        accent: token("accent"),
        danger: token("danger"),
        good: token("good"),
        warn: token("warn"),
      },
    },
  },
  plugins: [],
}
