import { GAME_ASSETS } from "../../data/gameAssets";

type CompanionSitProps = {
  variant?: "grandmother" | "grandfather";
  speaking?: boolean;
  size?: "sm" | "md" | "lg";
  /** Still portrait, no enter/breathe motion — splash and first paint. */
  calm?: boolean;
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
  calm = false,
}: CompanionSitProps) {
  const src = variant === "grandfather" ? GAME_ASSETS.grandfather : GAME_ASSETS.grandmother;
  const speakClass = speaking ? "companion-speaking" : "";
  const motionClass = calm ? "" : "companion-enter companion-sit-breathe";

  return (
    <div className={`${motionClass} shrink-0 ${speakClass}`} aria-hidden="true">
      <img
        src={src}
        alt=""
        className={`mx-auto max-w-full rounded-full border-2 border-warm-border bg-surface-2 object-cover object-top shadow-card ${sizeClass[size]}`}
        loading={calm ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={calm ? "high" : "low"}
      />
    </div>
  );
}
