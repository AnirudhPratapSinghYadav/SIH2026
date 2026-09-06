import type { CulturalSvgId } from "../components/CulturalIcon";
import type { MessageKey } from "../i18n";
import { GAME_ASSETS } from "./gameAssets";

export type GameArt =
  | { kind: "sprite"; src: string; index: number; count: number }
  | { kind: "image"; src: string }
  | { kind: "svg"; id: CulturalSvgId };

export type GameMeta = {
  /** Backend `game_type` string. */
  type: string;
  path: string;
  nameKey: MessageKey;
  hintKey: MessageKey;
  art: GameArt;
  /** Which cognitive domain the game trains (for the result screen note + dashboard mapping). */
  domain: "memory" | "attention" | "executive" | "language" | "numeric" | "visuospatial" | "recognition";
};

export const GAME_CATALOG: GameMeta[] = [
  {
    type: "memory_match",
    path: "/games/memory-match",
    nameKey: "memoryMatch",
    hintKey: "memoryHint",
    art: { kind: "svg", id: "gamosa" },
    domain: "memory",
  },
  {
    type: "attention_reaction",
    path: "/games/attention-reaction",
    nameKey: "attention",
    hintKey: "attentionHint",
    art: { kind: "svg", id: "teaLeaf" },
    domain: "attention",
  },
  {
    type: "sequencing",
    path: "/games/sequencing",
    nameKey: "sequencing",
    hintKey: "sequenceHint",
    art: { kind: "svg", id: "boilWater" },
    domain: "executive",
  },
  {
    type: "picture_naming",
    path: "/games/picture-naming",
    nameKey: "pictureNaming",
    hintKey: "namingHint",
    art: { kind: "svg", id: "jaapi" },
    domain: "language",
  },
  {
    type: "simple_arithmetic",
    path: "/games/arithmetic",
    nameKey: "simpleArithmetic",
    hintKey: "arithmeticHint",
    art: { kind: "sprite", src: GAME_ASSETS.arithmeticSheet, index: 0, count: 5 },
    domain: "numeric",
  },
  {
    type: "path_maze",
    path: "/games/path-maze",
    nameKey: "pathMaze",
    hintKey: "pathMazeHint",
    art: { kind: "svg", id: "house" },
    domain: "visuospatial",
  },
  {
    type: "face_recall",
    path: "/games/face-recall",
    nameKey: "faceRecall",
    hintKey: "faceRecallHint",
    art: { kind: "image", src: GAME_ASSETS.demoFace1 },
    domain: "recognition",
  },
];

export function gameByType(type: string | null | undefined): GameMeta | null {
  return GAME_CATALOG.find((game) => game.type === type) ?? null;
}

export function gameByPath(path: string | null | undefined): GameMeta | null {
  return GAME_CATALOG.find((game) => game.path === path) ?? null;
}
