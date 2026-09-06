import type { ItemArt as ItemArtSpec } from "../data/culturalItems";
import { CulturalIcon } from "./CulturalIcon";
import { GameSprite } from "./GameSprite";

/** Renders a cultural item picture from either a sprite strip frame or an inline SVG. */
export function ItemArt({ art, className = "h-16 w-16" }: { art: ItemArtSpec; className?: string }) {
  if (art.kind === "sprite") {
    return <GameSprite src={art.src} index={art.index} count={art.count} className={className} />;
  }
  return <CulturalIcon id={art.id} className={className} />;
}
