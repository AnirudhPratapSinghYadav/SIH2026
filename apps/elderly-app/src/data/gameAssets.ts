export const GAME_ASSETS = {
  hillLandscape: "/assets/games/hill_landscape_bg.png",
  grandmother: "/assets/games/dadi_v2.png",
  grandfather: "/assets/games/dadu_v2.png",
  demoFace1: "/assets/games/face_demo_1.jpg",
  demoFace2: "/assets/games/face_demo_2.jpg",
  demoFace3: "/assets/games/face_demo_3.jpg",
  bihuFestival: "/assets/games/reminiscence_bihu_festival.png",
  memorySheet: "/assets/games/memory_match_icons_v2.png",
  attentionSheet: "/assets/games/attention_targets_v2.png",
  sequencingSheet: "/assets/games/sequencing_icons_v2.png",
  namingSheet: "/assets/games/naming_game_objects.png",
  arithmeticSheet: "/assets/games/arithmetic_icons_v2.png",
  uiKit: "/assets/games/game_ui_kit.png",
} as const;

export const MEMORY_ICONS = ["pot", "calendar", "tree", "elephant", "hills", "bowl"] as const;
export type MemoryIconId = (typeof MEMORY_ICONS)[number];

export const ATTENTION_ICONS = ["target", "star", "bell", "leaf", "butterfly"] as const;
export type AttentionIconId = (typeof ATTENTION_ICONS)[number];

export const DAILY_STEPS = ["stepWake", "stepMedicine", "stepMeal", "stepCall", "stepBed"] as const;
export type DailyStepId = (typeof DAILY_STEPS)[number];

export const NAMING_ICONS = ["mug", "flower", "cow", "umbrella", "fish", "book"] as const;
export type NamingIconId = (typeof NAMING_ICONS)[number];

export function spriteIndex<T extends readonly string[]>(items: T, id: T[number]): number {
  return items.indexOf(id);
}
