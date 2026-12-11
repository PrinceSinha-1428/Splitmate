// The app ships in two looks, chosen when the bundle is built:
//   EXPO_PUBLIC_UI_VARIANT=lavender (default)  lavender + electric blue
//   EXPO_PUBLIC_UI_VARIANT=moonrow             soft grey + orange + navy
// Colours are "R G B" triplets so Tailwind opacity modifiers keep working.
// tailwind.config.js turns them into CSS variables; ThemeContext reads the
// same values for props that need a raw colour.
const palettes = {
  lavender: {
    light: {
      app: "243 239 255",
      card: "255 255 255",
      raised: "236 230 255",
      "raised-strong": "221 212 255",
      field: "250 248 255",
      line: "228 220 250",
      "line-strong": "205 194 245",
      ink: "20 18 40",
      "ink-soft": "55 50 85",
      muted: "112 106 140",
      faint: "160 155 185",
      accent: "43 75 255",
      danger: "225 29 72",
      good: "5 150 105",
      warn: "180 83 9",
    },
    dark: {
      app: "13 12 28",
      card: "23 21 46",
      raised: "36 33 70",
      "raised-strong": "52 48 98",
      field: "8 7 20",
      line: "36 33 70",
      "line-strong": "52 48 98",
      ink: "255 255 255",
      "ink-soft": "220 215 245",
      muted: "160 155 195",
      faint: "110 105 145",
      accent: "92 120 255",
      danger: "251 113 133",
      good: "52 211 153",
      warn: "252 211 77",
    },
  },
  moonrow: {
    light: {
      app: "241 242 245",
      card: "255 255 255",
      raised: "244 245 248",
      "raised-strong": "228 231 237",
      field: "250 250 252",
      line: "229 231 236",
      "line-strong": "209 213 222",
      ink: "20 28 54",
      "ink-soft": "55 65 92",
      muted: "122 130 150",
      faint: "165 172 188",
      accent: "242 101 34",
      danger: "225 29 72",
      good: "16 163 127",
      warn: "180 83 9",
    },
    dark: {
      app: "12 15 26",
      card: "21 26 42",
      raised: "31 38 58",
      "raised-strong": "45 54 80",
      field: "8 10 18",
      line: "34 41 62",
      "line-strong": "50 60 88",
      ink: "255 255 255",
      "ink-soft": "214 220 235",
      muted: "150 160 185",
      faint: "105 115 140",
      accent: "255 122 60",
      danger: "251 113 133",
      good: "52 211 153",
      warn: "252 211 77",
    },
  },
};

const variant =
  process.env.EXPO_PUBLIC_UI_VARIANT === "moonrow" ? "moonrow" : "lavender";

module.exports = { palettes, variant };
