import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* ── Elderly-optimised palette ── WCAG AAA (7:1) ── */
        "warm-ivory": "#FBF6EC",
        "warm-charcoal": "#2B2620",
        "olive-primary": "#2F6B41",
        "olive-light": "#4A8C5C",
        "olive-surface": "rgba(47, 107, 65, 0.08)",
        "amber-gentle": "#D4913A",
        "terracotta": "#C0442E",
        "warm-muted": "#7A7062",
        "warm-border": "#E3D9C4",
        "card-white": "#FFFFFF",

        /* ── Legacy aliases (for gradual migration) ── */
        "rice-white": "#FBF6EC",
        "deep-hill": "#2B2620",
        "gamosa-red": "#C0442E",
        "tea-garden": "#2F6B41",
        "mist-blue": "#7A7062",
        marigold: "#D4913A",
      },
      fontFamily: {
        display: ["Mukta", "Noto Sans Bengali", "sans-serif"],
        body: ["Mukta", "Noto Sans", "Noto Sans Bengali", "sans-serif"],
      },
      fontSize: {
        display: ["36px", { lineHeight: "1.2", fontWeight: "700" }],
        h1: ["28px", { lineHeight: "1.25", fontWeight: "700" }],
        h2: ["24px", { lineHeight: "1.3", fontWeight: "600" }],
        "body-lg": ["24px", { lineHeight: "1.5", fontWeight: "400" }],
        body: ["20px", { lineHeight: "1.5", fontWeight: "400" }],
        "button-label": ["22px", { lineHeight: "1.2", fontWeight: "600" }],
        caption: ["18px", { lineHeight: "1.4", fontWeight: "400" }],
      },
      minHeight: {
        tap: "56px",
        "tap-lg": "64px",
      },
      spacing: {
        tap: "16px",
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        "card": "0 6px 20px rgba(43, 38, 32, 0.06)",
        "card-hover": "0 8px 28px rgba(43, 38, 32, 0.10)",
        "tile": "0 8px 0 rgba(43, 38, 32, 0.04)",
        "button": "0 4px 16px rgba(47, 107, 65, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
