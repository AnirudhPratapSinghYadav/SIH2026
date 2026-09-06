export const ATTENTION_ROUNDS = 5;
export const ATTENTION_SLOTS = 4;

/** What grows in a bush slot during a Tea Leaf Picking round. */
export type BushItem = "freshLeaf" | "twig" | "yellowLeaf";

export function pickGardenSlot(slotCount = ATTENTION_SLOTS, rand: () => number = Math.random): number {
  return Math.floor(rand() * slotCount);
}

export function flowerDelayMs(): number {
  return 1100 + Math.random() * 700;
}

/**
 * Chooses `count` distinct distractor slots that are never the target slot.
 * Returns fewer when the bush has no room. `rand` is injectable for tests.
 */
export function pickDistractorSlots(
  slotCount: number,
  targetSlot: number,
  count: number,
  rand: () => number = Math.random,
): number[] {
  const free: number[] = [];
  for (let i = 0; i < slotCount; i += 1) {
    if (i !== targetSlot) {
      free.push(i);
    }
  }
  const picked: number[] = [];
  while (picked.length < count && free.length > 0) {
    const index = Math.floor(rand() * free.length);
    const [slot] = free.splice(index, 1);
    if (slot !== undefined) {
      picked.push(slot);
    }
  }
  return picked;
}

/** Alternates twig / yellowed leaf so two distractors never look the same. */
export function distractorKind(position: number): Exclude<BushItem, "freshLeaf"> {
  return position % 2 === 0 ? "twig" : "yellowLeaf";
}
