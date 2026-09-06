/**
 * Festival calendar for a gentle seasonal reskin. Dates are approximate
 * (Durga Puja moves with the lunar calendar) — this only tints a chip and a
 * greeting, so being a few days generous is fine.
 */
export type Season = "bihu" | "durga-puja" | "hornbill" | "none";

type Window = { season: Season; from: [number, number]; to: [number, number] };

// [month (1-12), day] inclusive ranges, all within a single calendar year.
const WINDOWS: Window[] = [
  { season: "bihu", from: [1, 13], to: [1, 16] }, // Magh Bihu
  { season: "bihu", from: [4, 13], to: [4, 20] }, // Rongali Bihu
  { season: "durga-puja", from: [9, 25], to: [10, 15] },
  { season: "bihu", from: [10, 17], to: [10, 19] }, // Kati Bihu
  { season: "hornbill", from: [12, 1], to: [12, 10] },
];

function dayKey(month: number, day: number): number {
  return month * 100 + day;
}

export function seasonForDate(date: Date = new Date()): Season {
  const key = dayKey(date.getMonth() + 1, date.getDate());
  for (const window of WINDOWS) {
    if (key >= dayKey(...window.from) && key <= dayKey(...window.to)) {
      return window.season;
    }
  }
  return "none";
}

/** Accent colour for the festival chip; the default is the usual amber. */
export function seasonAccent(season: Season): string {
  switch (season) {
    case "bihu":
      return "#C0442E"; // gamosa red
    case "durga-puja":
      return "#B5462F"; // sindoor
    case "hornbill":
      return "#2F6B41"; // Naga shawl green
    default:
      return "#D4913A";
  }
}

export type SeasonGreetingKey = "seasonBihu" | "seasonDurgaPuja" | "seasonHornbill";

export function seasonGreetingKey(season: Season): SeasonGreetingKey | null {
  switch (season) {
    case "bihu":
      return "seasonBihu";
    case "durga-puja":
      return "seasonDurgaPuja";
    case "hornbill":
      return "seasonHornbill";
    default:
      return null;
  }
}
