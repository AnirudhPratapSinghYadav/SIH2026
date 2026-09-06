import type { CulturalSvgId } from "../components/CulturalIcon";
import type { MessageKey } from "../i18n";
import { GAME_ASSETS, MEMORY_ICONS, NAMING_ICONS } from "./gameAssets";

/** One picture, drawn either from an existing sprite strip or as an inline SVG motif. */
export type ItemArt =
  | { kind: "sprite"; src: string; index: number; count: number }
  | { kind: "svg"; id: CulturalSvgId };

/**
 * Everyday objects an elder from Assam knows by hand — festival, kitchen and
 * market. Shared by Gamosa Pairs, Picture Naming, Market Bargain and the
 * sequencing steps so one label + one picture is used everywhere.
 */
export type CulturalItemId =
  | "jaapi"
  | "dhol"
  | "gamosa"
  | "xorai"
  | "pepa"
  | "bota"
  | "kahi"
  | "pitha"
  | "lamp"
  | "bananaLeaf"
  | "teaCup"
  | "pot"
  | "elephant"
  | "hills"
  | "fish"
  | "kol"
  | "ouTenga"
  | "bhutJolokia"
  | "koldil"
  | "tamulPaan"
  | "gogona";

export type CulturalItem = { id: CulturalItemId; label: MessageKey; art: ItemArt };

function memorySprite(id: (typeof MEMORY_ICONS)[number]): ItemArt {
  return { kind: "sprite", src: GAME_ASSETS.memorySheet, index: MEMORY_ICONS.indexOf(id), count: MEMORY_ICONS.length };
}

function namingSprite(id: (typeof NAMING_ICONS)[number]): ItemArt {
  return { kind: "sprite", src: GAME_ASSETS.namingSheet, index: NAMING_ICONS.indexOf(id), count: NAMING_ICONS.length };
}

function svg(id: CulturalSvgId): ItemArt {
  return { kind: "svg", id };
}

export const CULTURAL_ITEMS: Record<CulturalItemId, CulturalItem> = {
  jaapi: { id: "jaapi", label: "itemJaapi", art: svg("jaapi") },
  dhol: { id: "dhol", label: "itemDhol", art: svg("dhol") },
  gamosa: { id: "gamosa", label: "itemGamosa", art: svg("gamosa") },
  xorai: { id: "xorai", label: "itemXorai", art: svg("xorai") },
  pepa: { id: "pepa", label: "itemPepa", art: svg("pepa") },
  bota: { id: "bota", label: "itemBota", art: svg("bota") },
  kahi: { id: "kahi", label: "itemKahi", art: svg("kahi") },
  pitha: { id: "pitha", label: "itemPitha", art: svg("pitha") },
  lamp: { id: "lamp", label: "itemLamp", art: svg("lamp") },
  bananaLeaf: { id: "bananaLeaf", label: "itemBananaLeaf", art: svg("bananaLeaf") },
  teaCup: { id: "teaCup", label: "itemTeaCup", art: namingSprite("mug") },
  pot: { id: "pot", label: "pot", art: memorySprite("pot") },
  elephant: { id: "elephant", label: "elephant", art: memorySprite("elephant") },
  hills: { id: "hills", label: "hills", art: memorySprite("hills") },
  fish: { id: "fish", label: "nameFish", art: namingSprite("fish") },
  kol: { id: "kol", label: "itemKol", art: svg("kol") },
  ouTenga: { id: "ouTenga", label: "itemOuTenga", art: svg("ouTenga") },
  bhutJolokia: { id: "bhutJolokia", label: "itemBhutJolokia", art: svg("bhutJolokia") },
  koldil: { id: "koldil", label: "itemKoldil", art: svg("koldil") },
  tamulPaan: { id: "tamulPaan", label: "itemTamulPaan", art: svg("tamulPaan") },
  gogona: { id: "gogona", label: "itemGogona", art: svg("gogona") },
};

export const CULTURAL_ITEM_IDS = Object.keys(CULTURAL_ITEMS) as CulturalItemId[];

export function itemArt(id: CulturalItemId): ItemArt {
  return CULTURAL_ITEMS[id].art;
}

export function itemLabelKey(id: CulturalItemId): MessageKey {
  return CULTURAL_ITEMS[id].label;
}

export function isCulturalItemId(value: string): value is CulturalItemId {
  return value in CULTURAL_ITEMS;
}
