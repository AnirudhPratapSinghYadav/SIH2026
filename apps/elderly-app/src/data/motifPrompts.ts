import type { MessageKey } from "../i18n";
import type { MotifId } from "../games/memory";

/** Links each Gamosa Pairs motif to a reminiscence prompt spoken when the pair is found. */
export const MOTIF_MEMORY_PROMPTS: Record<MotifId, MessageKey> = {
  gamosa: "promptGamosa",
  jaapi: "promptJaapi",
  dhol: "promptBihu",
  xorai: "promptXorai",
  pepa: "promptBihu",
  bota: "promptBota",
  teaCup: "promptTea",
  bananaLeaf: "promptBananaLeaf",
  lamp: "promptLamp",
  pot: "promptPot",
  elephant: "promptKaziranga",
  hills: "promptTea",
  kahi: "promptBota",
  pitha: "promptPitha",
  fish: "promptRiver",
  kol: "promptMarket",
  ouTenga: "promptMarket",
  bhutJolokia: "promptMarket",
  koldil: "promptMarket",
  tamulPaan: "promptBota",
  gogona: "promptBihu",
};
