import { GAME_ASSETS } from "../../data/gameAssets";

type CompanionSitProps = {
  variant?: "grandmother" | "grandfather";
  speaking?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizeClass = {
  sm: "h-14 w-14",
  md: "h-28 w-28",
  lg: "h-36 w-36",
} as const;

export function CompanionSit({
  variant = "grandfather",
  speaking = false,
  size = "md",
}: CompanionSitProps) {
  const src = variant === "grandfather" ? GAME_ASSETS.grandfather : GAME_ASSETS.grandmother;
  const speakClass = speaking ? "companion-speaking" : "";

  return (
    <div className={`companion-enter companion-sit-breathe shrink-0 ${speakClass}`} aria-hidden="true">
      <img
        src={src}
        alt=""
        className={`mx-auto rounded-full border-2 border-warm-border bg-surface-2 object-cover object-top shadow-card ${sizeClass[size]}`}
        loading="eager"
        decoding="async"
      />
    </div>
  );
}
