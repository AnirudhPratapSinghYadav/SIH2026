import { Chrome } from "../components/Chrome";
import { CulturalIcon } from "../components/CulturalIcon";
import { GameSprite } from "../components/GameSprite";
import { Instruction } from "../components/game/Instruction";
import { SeasonChip } from "../components/SeasonChip";
import { Tile } from "../components/Tile";
import { useI18n } from "../context/LanguageContext";
import { GAME_CATALOG, type GameMeta } from "../data/gameCatalog";
import { useDoneToday } from "../hooks/useDoneToday";

const GAME_TYPES = GAME_CATALOG.map((game) => game.type);

function Art({ game }: { game: GameMeta }) {
  if (game.art.kind === "image") {
    return <img src={game.art.src} alt="" className="h-16 w-16 rounded-control object-cover" loading="lazy" />;
  }
  if (game.art.kind === "svg") {
    return (
      <span className="flex h-16 w-16 items-center justify-center rounded-control bg-olive-surface">
        <CulturalIcon id={game.art.id} className="h-12 w-12" />
      </span>
    );
  }
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-control bg-olive-surface">
      <GameSprite src={game.art.src} index={game.art.index} count={game.art.count} className="h-12 w-12" />
    </span>
  );
}

function DoneTick({ label }: { label: string }) {
  return (
    <span
      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-olive-primary text-white"
      role="img"
      aria-label={label}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 6L9 17l-5-5" />
      </svg>
    </span>
  );
}

/**
 * 2-column grid of icon+label tiles — elders scan grids faster than lists when
 * icons are large. Framed as helping Dadu/Dadi through the day; a tile shows a
 * quiet tick once that activity is done today (never a score).
 */
export function GameSelect() {
  const { tx } = useI18n();
  const done = useDoneToday(GAME_TYPES);

  return (
    <main>
      <Chrome backTo="/" />
      <Instruction>{tx("gamesNarrative")}</Instruction>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-warm-muted">{tx("chooseActivity")}</p>
        <SeasonChip />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {GAME_CATALOG.map((game) => {
          const isDone = done.has(game.type);
          return (
            <Tile
              key={game.path}
              to={game.path}
              className={`relative min-h-[136px] min-w-0 overflow-hidden flex-col !items-start justify-between gap-3 py-4 ${
                isDone ? "tile-done pr-10" : ""
              }`}
              ariaLabel={`${tx(game.nameKey)}. ${tx(game.hintKey)}${isDone ? ` ${tx("doneToday")}` : ""}`}
            >
              <Art game={game} />
              <span className="block min-w-0 max-w-full break-words text-button-label leading-tight">
                {tx(game.nameKey)}
              </span>
              {isDone ? <DoneTick label={tx("doneToday")} /> : null}
            </Tile>
          );
        })}
      </div>
    </main>
  );
}
