import { PhotoIcon } from "../../components/icons";
import { Tile } from "../../components/Tile";
import { useI18n } from "../../context/LanguageContext";
import { GAME_ASSETS } from "../../data/gameAssets";

export function ReminiscenceHub() {
  const { tx } = useI18n();
  return (
    <>
      <h1 className="font-display text-h1">{tx("memoriesTitle")}</h1>
      <p className="mt-2 text-body text-warm-muted">{tx("memoriesSubtitle")}</p>
      <div className="mt-6 grid gap-4">
        <Tile to="/memories/personal" primary className="min-h-[120px]">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-control bg-white/15" aria-hidden="true">
            <PhotoIcon size={40} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-button-label">{tx("memoriesPersonal")}</span>
          </span>
        </Tile>
        <Tile to="/memories/cultural" className="relative min-h-[120px] overflow-hidden">
          <img
            src={GAME_ASSETS.bihuFestival}
            alt=""
            aria-hidden="true"
            className="h-20 w-20 shrink-0 rounded-control object-cover"
            loading="lazy"
            decoding="async"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-button-label">{tx("memoriesCultural")}</span>
            <span className="block text-caption text-warm-muted">{tx("culturalNote")}</span>
          </span>
        </Tile>
      </div>
    </>
  );
}
