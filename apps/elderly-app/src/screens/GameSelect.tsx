import { useState } from "react";
import { Link } from "react-router-dom";

import { Chrome } from "../components/Chrome";
import { GameSprite } from "../components/GameSprite";
import { Instruction } from "../components/game/Instruction";
import { useI18n } from "../context/LanguageContext";
import type { MessageKey } from "../i18n";
import { GAME_ASSETS, MEMORY_ICONS } from "../data/gameAssets";

const games: {
  to: string;
  key: MessageKey;
  hint: MessageKey;
  sheet: string;
  index: number;
  count: number;
}[] = [
  { to: "/games/memory-match", key: "memoryMatch", hint: "memoryHint", sheet: GAME_ASSETS.memorySheet, index: 3, count: MEMORY_ICONS.length },
  { to: "/games/attention-reaction", key: "attention", hint: "attentionHint", sheet: GAME_ASSETS.attentionSheet, index: 1, count: 5 },
  { to: "/games/sequencing", key: "sequencing", hint: "sequenceHint", sheet: GAME_ASSETS.sequencingSheet, index: 0, count: 5 },
  { to: "/games/picture-naming", key: "pictureNaming", hint: "namingHint", sheet: GAME_ASSETS.namingSheet, index: 2, count: 6 },
  { to: "/games/arithmetic", key: "simpleArithmetic", hint: "arithmeticHint", sheet: GAME_ASSETS.attentionSheet, index: 2, count: 5 },
  { to: "/games/path-maze", key: "pathMaze", hint: "pathMazeHint", sheet: GAME_ASSETS.grandfather, index: 0, count: 1 },
  { to: "/games/face-recall", key: "faceRecall", hint: "faceRecallHint", sheet: GAME_ASSETS.grandmother, index: 0, count: 1 },
];

export function GameSelect() {
  const { tx } = useI18n();
  const [showAll, setShowAll] = useState(false);

  /* First game = recommended (could be driven by adaptive engine later) */
  const recommended = games[0];
  const rest = games.slice(1);

  return (
    <main>
      <Chrome backTo="/" />
      <Instruction>{tx("chooseActivity")}</Instruction>

      {/* Recommended game — prominent card */}
      <div className="mb-6">
        <p className="mb-3 text-caption text-warm-muted">Recommended for you</p>
        <Link
          to={recommended.to}
          className="pressable table-tile flex min-h-[140px] items-center gap-5 border-l-[6px] border-olive-primary px-5"
        >
          {recommended.count === 1 ? (
            <img src={recommended.sheet} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
          ) : (
            <GameSprite src={recommended.sheet} index={recommended.index} count={recommended.count} className="h-20 w-20 shrink-0" />
          )}
          <span>
            <span className="block text-button-label">{tx(recommended.key)}</span>
            <span className="mt-1 block text-body text-warm-muted">{tx(recommended.hint)}</span>
          </span>
        </Link>
      </div>

      {/* "Or choose another" — collapsed by default */}
      {!showAll ? (
        <button
          type="button"
          className="pressable w-full rounded-3xl border-2 border-warm-border bg-white px-5 py-4 text-button-label text-warm-muted"
          onClick={() => setShowAll(true)}
        >
          {tx("moreActivities")} ↓
        </button>
      ) : (
        <div className="space-y-3">
          <p className="mb-2 text-caption text-warm-muted">{tx("moreActivities")}</p>
          {rest.map((game) => (
            <Link key={game.to} to={game.to} className="pressable table-tile flex min-h-[112px] items-center gap-4 px-5">
              {game.count === 1 ? (
                <img src={game.sheet} alt="" className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl object-cover" />
              ) : (
                <GameSprite src={game.sheet} index={game.index} count={game.count} className="h-[4.5rem] w-[4.5rem] shrink-0" />
              )}
              <span>
                <span className="block text-button-label">{tx(game.key)}</span>
                <span className="mt-1 block text-body text-warm-muted">{tx(game.hint)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
