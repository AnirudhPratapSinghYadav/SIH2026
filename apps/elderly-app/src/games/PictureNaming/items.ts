import { CULTURAL_ITEMS, type CulturalItemId } from "../../data/culturalItems";
import type { MessageKey } from "../../i18n";

/** The word the elder taps — the item's label key. */
export type NameKey = MessageKey;

export type NamingItem = {
  show: CulturalItemId;
  yes: NameKey;
  /** Kept for the 2-choice (level 1) layout and legacy tests. */
  no: NameKey;
};

/**
 * Themed rounds so the same six words are not drilled every day:
 * kitchen (Mon/Thu), market (Tue/Fri), festival (Wed/Sat/Sun).
 */
export type NamingTheme = "kitchen" | "market" | "festival";

const THEME_ITEMS: Record<NamingTheme, CulturalItemId[]> = {
  kitchen: ["bota", "xorai", "kahi", "pitha", "teaCup", "jaapi"],
  market: ["kol", "ouTenga", "bhutJolokia", "koldil", "tamulPaan", "fish"],
  festival: ["dhol", "pepa", "gogona", "gamosa", "jaapi", "lamp"],
};

export const NAMING_THEME_LABEL: Record<NamingTheme, MessageKey> = {
  kitchen: "namingThemeKitchen",
  market: "namingThemeMarket",
  festival: "namingThemeFestival",
};

/** Sunday = 0 … Saturday = 6. */
export function namingThemeForDate(date: Date = new Date()): NamingTheme {
  switch (date.getDay()) {
    case 1:
    case 4:
      return "kitchen";
    case 2:
    case 5:
      return "market";
    default:
      return "festival";
  }
}

function toItem(id: CulturalItemId, pool: CulturalItemId[]): NamingItem {
  const yes = CULTURAL_ITEMS[id].label;
  const other = pool.find((candidate) => candidate !== id) ?? id;
  return { show: id, yes, no: CULTURAL_ITEMS[other].label };
}

export function namingItemsForTheme(theme: NamingTheme): NamingItem[] {
  const pool = THEME_ITEMS[theme];
  return pool.map((id) => toItem(id, pool));
}

/** Every themed item, deduplicated — the default pool for choices and legacy callers. */
export const NAMING_ITEMS: NamingItem[] = (() => {
  const seen = new Set<CulturalItemId>();
  const all: NamingItem[] = [];
  for (const theme of Object.keys(THEME_ITEMS) as NamingTheme[]) {
    for (const item of namingItemsForTheme(theme)) {
      if (!seen.has(item.show)) {
        seen.add(item.show);
        all.push(item);
      }
    }
  }
  return all;
})();

export const ALL_NAME_KEYS: NameKey[] = Array.from(new Set(NAMING_ITEMS.map((item) => item.yes)));

/**
 * Builds a shuffled answer set of `count` options that always includes the
 * right answer and never repeats a word. Distractors come from `pool`
 * (default: every item) so a themed round offers themed wrong answers.
 * `rand` is injectable for tests.
 */
export function buildNamingChoices(
  item: NamingItem,
  count: number,
  rand: () => number = Math.random,
  pool: NameKey[] = ALL_NAME_KEYS,
): NameKey[] {
  const poolKeys = Array.from(new Set(pool));
  const wanted = Math.max(2, Math.min(count, poolKeys.length));
  const others = poolKeys.filter((key) => key !== item.yes);
  // Level-1 distractor first so the classic pair stays meaningful, then random extras.
  const first = others.includes(item.no) ? item.no : others[0];
  const distractors: NameKey[] = [];
  if (first) {
    distractors.push(first);
  }
  const bag = others.filter((key) => key !== first);
  while (distractors.length < wanted - 1 && bag.length > 0) {
    const index = Math.floor(rand() * bag.length);
    const [picked] = bag.splice(index, 1);
    if (picked) {
      distractors.push(picked);
    }
  }
  const choices = [item.yes, ...distractors];
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = choices[i];
    const b = choices[j];
    if (a !== undefined && b !== undefined) {
      choices[i] = b;
      choices[j] = a;
    }
  }
  return choices;
}
