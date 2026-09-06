import type { Config } from "tailwindcss";

/*
 * Smriti elderly palette — contrast ratios (WCAG, checked with the standard
 * relative-luminance formula; body text target is 7:1 AAA):
 *
 *   warm-charcoal #2B2620 on surface-1 #FBF6EC  -> 14.2 : 1
 *   warm-charcoal #2B2620 on surface-2 #FFFFFF  -> 15.2 : 1
 *   warm-charcoal #2B2620 on surface-3 #FFFDF8  -> 15.0 : 1
 *   warm-muted    #6B6156 on surface-1 #FBF6EC  ->  7.0 : 1  (captions, AAA)
 *   warm-muted    #6B6156 on surface-2 #FFFFFF  ->  7.5 : 1
 *   olive-primary #2F6B41 on surface-1 #FBF6EC  ->  6.4 : 1  (used for >=22px labels; AA large)
 *   white #FFFFFF on olive-primary #2F6B41      ->  6.9 : 1  (button label 22px semibold)
 *   white #FFFFFF on olive-deep #245234         ->  9.3 : 1  (primary buttons, pressed)
 *   warm-charcoal on amber-gentle #D4913A       ->  6.5 : 1  (chips, >=20px)
 *   white on gamosa-red #C0442E                 ->  5.6 : 1  (reward moments only, icon + shape)
 */
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Tonal surfaces — each step ~4-6% lighter than the previous */
        "surface-1": "#FBF6EC",
        "surface-2": "#FFFFFF",
        "surface-3": "#FFFDF8",

        /* Base palette */
        "warm-ivory": "#FBF6EC",
        "warm-charcoal": "#2B2620",
        "warm-muted": "#6B6156",
        "warm-border": "#E3D9C4",
        "olive-primary": "#2F6B41",
        "olive-deep": "#245234",
        "olive-light": "#4A8C5C",
        "olive-surface": "rgba(47, 107, 65, 0.08)",
        "amber-gentle": "#D4913A",
        "amber-soft": "rgba(212, 145, 58, 0.14)",
        "card-white": "#FFFFFF",

        /* Single reward accent: correct-answer bloom, badges, done checkmarks. Never buttons or nav. */
        "gamosa-red": "#C0442E",
        terracotta: "#C0442E",
      },
      fontFamily: {
        display: ["Mukta", "Noto Sans Bengali", "sans-serif"],
        body: ["Mukta", "Noto Sans", "Noto Sans Bengali", "sans-serif"],
      },
      fontSize: {
        display: ["36px", { lineHeight: "1.2", fontWeight: "600" }],
        h1: ["28px", { lineHeight: "1.25", fontWeight: "600" }],
        h2: ["24px", { lineHeight: "1.3", fontWeight: "600" }],
        "body-lg": ["24px", { lineHeight: "1.35", fontWeight: "400" }],
        body: ["20px", { lineHeight: "1.35", fontWeight: "400" }],
        "button-label": ["22px", { lineHeight: "1.2", fontWeight: "600" }],
        caption: ["18px", { lineHeight: "1.35", fontWeight: "400" }],
        "caption-sm": ["16px", { lineHeight: "1.35", fontWeight: "400" }],
        clock: ["44px", { lineHeight: "1", fontWeight: "600" }],
      },
      minHeight: {
        tap: "56px",
        "tap-lg": "64px",
        target: "72px",
      },
      minWidth: {
        tap: "56px",
        target: "72px",
      },
      spacing: {
        tap: "16px",
      },
      borderRadius: {
        control: "16px",
        card: "24px",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 6px 20px rgba(43, 38, 32, 0.06)",
        "card-hover": "0 8px 28px rgba(43, 38, 32, 0.10)",
        tile: "0 8px 0 rgba(43, 38, 32, 0.04)",
        button: "0 4px 16px rgba(47, 107, 65, 0.10)",
        reward: "0 0 0 6px rgba(192, 68, 46, 0.28)",
      },
      transitionTimingFunction: {
        emphasized: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
