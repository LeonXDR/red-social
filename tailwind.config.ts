import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    bg: "var(--bg)", surface: "var(--surface)", line: "var(--line)", ink: "var(--ink)", mute: "var(--mute)", brand: "var(--brand)", brandfg: "var(--brandfg)"
  }, fontFamily: { sans: ["var(--font)", "system-ui", "sans-serif"] } } },
} satisfies Config;
