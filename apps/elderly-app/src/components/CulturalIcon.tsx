/**
 * Lightweight inline SVG motifs for objects an Assamese elder knows by hand:
 * festival, kitchen and market items. Flat shapes in the app palette so they
 * sit next to the existing sprite sheets without new binary assets.
 */
export type CulturalSvgId =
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
  | "kol"
  | "ouTenga"
  | "bhutJolokia"
  | "koldil"
  | "tamulPaan"
  | "gogona"
  | "teaLeaf"
  | "twig"
  | "yellowLeaf"
  | "house"
  | "person"
  | "boilWater"
  | "milk"
  | "sugar"
  | "washFace"
  | "dance";

type Props = { id: CulturalSvgId; className?: string };

const INK = "#2B2620";
const IVORY = "#FBF6EC";
const OLIVE = "#2F6B41";
const AMBER = "#D4913A";
const GAMOSA = "#C0442E";
const BRASS = "#C8962E";
const BRASS_LIGHT = "#E0B24A";
const BAMBOO = "#C9A66B";
const LEAF = "#4A8C5C";

export function CulturalIcon({ id, className = "h-16 w-16" }: Props) {
  return (
    <svg viewBox="0 0 80 80" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      {shape(id)}
    </svg>
  );
}

function shape(id: CulturalSvgId) {
  switch (id) {
    case "jaapi":
      return (
        <>
          <ellipse cx="40" cy="56" rx="34" ry="8" fill="#B8924F" />
          <path d="M40 12C52 28 64 44 74 56H6C16 44 28 28 40 12z" fill="#D9B46B" />
          <path d="M18 46q22 8 44 0" stroke={GAMOSA} strokeWidth="3.5" fill="none" />
          <path d="M26 34q14 6 28 0" stroke={OLIVE} strokeWidth="3.5" fill="none" />
          <circle cx="40" cy="12" r="3.5" fill={INK} />
        </>
      );
    case "dhol":
      return (
        <>
          <rect x="12" y="26" width="56" height="30" rx="13" fill="#A5642B" />
          <path d="M24 28l8 26M38 28l8 26M52 28l8 26" stroke={IVORY} strokeWidth="2.2" opacity="0.8" />
          <ellipse cx="14" cy="41" rx="6" ry="15" fill={IVORY} stroke={INK} strokeWidth="2.5" />
          <ellipse cx="66" cy="41" rx="6" ry="15" fill={IVORY} stroke={INK} strokeWidth="2.5" />
          <path d="M20 22q20-10 40 0" stroke={GAMOSA} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
    case "gamosa":
      return (
        <>
          <rect x="10" y="14" width="60" height="52" rx="4" fill={IVORY} stroke={GAMOSA} strokeWidth="3.5" />
          <path d="M10 25h60M10 55h60" stroke={GAMOSA} strokeWidth="6" />
          <path d="M26 40l6-6 6 6-6 6zM42 40l6-6 6 6-6 6z" fill={GAMOSA} />
        </>
      );
    case "xorai":
      return (
        <>
          <ellipse cx="40" cy="68" rx="17" ry="4.5" fill={BRASS} />
          <rect x="36" y="54" width="8" height="14" fill={BRASS} />
          <path d="M16 46h48q-4 12-24 12T16 46z" fill={BRASS} />
          <path d="M20 44Q40 4 60 44z" fill={BRASS_LIGHT} />
          <circle cx="40" cy="20" r="3.5" fill={BRASS} />
          <path d="M22 44h36" stroke="#9A7020" strokeWidth="2" />
        </>
      );
    case "pepa":
      return (
        <>
          <path
            d="M14 60C18 32 40 18 68 20C52 26 36 40 30 62z"
            fill={IVORY}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="62" y="14" width="14" height="10" rx="3" fill={BAMBOO} stroke={INK} strokeWidth="2" />
          <path d="M28 44l8 4M22 54l8 4" stroke={GAMOSA} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "bota":
      return (
        <>
          <path d="M12 40h56l-6 10H18z" fill={BRASS} />
          <rect x="36" y="50" width="8" height="10" fill={BRASS} />
          <ellipse cx="40" cy="63" rx="18" ry="5" fill="#B8862A" />
          <circle cx="32" cy="35" r="5.5" fill="#8B5A2B" />
          <path d="M40 38q8-14 18-3q-9 9-18 3z" fill={LEAF} />
        </>
      );
    case "kahi":
      return (
        <>
          <ellipse cx="40" cy="46" rx="32" ry="12" fill={BRASS} />
          <ellipse cx="40" cy="43" rx="24" ry="8" fill={BRASS_LIGHT} />
          <ellipse cx="40" cy="46" rx="32" ry="12" fill="none" stroke="#9A7020" strokeWidth="2.5" />
        </>
      );
    case "pitha":
      return (
        <>
          <rect x="12" y="26" width="56" height="15" rx="7.5" fill="#F1E6C8" stroke="#D9C39A" strokeWidth="2" />
          <rect x="16" y="44" width="52" height="15" rx="7.5" fill="#EDDDB8" stroke="#D9C39A" strokeWidth="2" />
          <g fill={INK}>
            <circle cx="24" cy="33" r="1.6" />
            <circle cx="36" cy="31" r="1.6" />
            <circle cx="48" cy="34" r="1.6" />
            <circle cx="58" cy="31" r="1.6" />
            <circle cx="30" cy="52" r="1.6" />
            <circle cx="44" cy="50" r="1.6" />
            <circle cx="56" cy="53" r="1.6" />
          </g>
        </>
      );
    case "lamp":
      return (
        <>
          <circle cx="40" cy="34" r="18" fill={AMBER} opacity="0.18" />
          <path d="M40 18c9 10 8 22 0 26c-8-4-9-16 0-26z" fill={AMBER} />
          <path d="M40 28c4 5 3 10 0 12c-3-2-4-7 0-12z" fill="#FBE3A0" />
          <path d="M12 48q28 16 56 0q-6 12-28 12T12 48z" fill="#B8622F" />
          <path d="M12 48q28 12 56 0" stroke="#8B4A22" strokeWidth="2" fill="none" />
        </>
      );
    case "bananaLeaf":
      return (
        <>
          <path d="M12 62C18 32 46 12 70 18C66 44 42 64 12 62z" fill="#3D8A4E" />
          <path d="M14 60L66 20" stroke="#C4E0A0" strokeWidth="2.5" />
          <path d="M24 52l12-22M34 56l14-22M46 52l12-18" stroke="#2F6B41" strokeWidth="1.5" opacity="0.6" />
        </>
      );
    case "kol":
      return (
        <>
          <path d="M14 26c4 26 26 40 48 30c-20 2-34-10-40-30z" fill="#E6B422" />
          <path d="M22 20c6 24 28 34 48 26c-20 0-34-10-40-26z" fill="#F2C94C" />
          <path d="M32 16c8 20 28 28 46 22c-18-2-30-10-38-22z" fill="#E6B422" />
          <path d="M14 26l-4-4M22 20l-3-5M32 16l-2-6" stroke="#6B5A1A" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "ouTenga":
      return (
        <>
          <circle cx="40" cy="46" r="24" fill="#8DAA4B" />
          <path d="M40 22c-4 10-4 22 0 34M40 22c4 10 4 22 0 34" stroke="#6E8A34" strokeWidth="2" fill="none" />
          <path d="M18 40q22 10 44 0" stroke="#6E8A34" strokeWidth="2" fill="none" />
          <path d="M36 20l4-10 4 10z" fill="#5B7A2E" />
        </>
      );
    case "bhutJolokia":
      return (
        <>
          <path d="M28 20C18 40 26 62 46 64C60 66 66 50 58 40C52 34 40 32 28 20z" fill={GAMOSA} />
          <path d="M34 30c-4 12 2 24 12 28" stroke="#E07A66" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M28 20c-2-6 4-10 8-6" stroke={OLIVE} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      );
    case "koldil":
      return (
        <>
          <path d="M40 10C60 28 60 56 40 70C20 56 20 28 40 10z" fill="#7B3F61" />
          <path d="M40 18c10 14 10 32 0 46" stroke="#A85C86" strokeWidth="3" fill="none" />
          <path d="M40 18c-10 14-10 32 0 46" stroke="#A85C86" strokeWidth="3" fill="none" />
          <path d="M40 70v6" stroke={OLIVE} strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case "tamulPaan":
      return (
        <>
          <path d="M12 30C28 10 60 16 66 40C56 60 24 62 12 30z" fill={LEAF} />
          <path d="M16 32l44 6" stroke="#C4E0A0" strokeWidth="2" />
          <circle cx="56" cy="54" r="11" fill="#8B5A2B" />
          <circle cx="56" cy="54" r="5" fill="#D9B48A" />
        </>
      );
    case "gogona":
      return (
        <>
          <rect x="8" y="34" width="60" height="12" rx="4" fill={BAMBOO} />
          <path d="M18 40h40" stroke="#8B6B3A" strokeWidth="3" />
          <rect x="58" y="28" width="14" height="24" rx="3" fill="#B8924F" stroke="#8B6B3A" strokeWidth="1.5" />
          <path d="M12 34v12M24 34v12" stroke="#A88A50" strokeWidth="1.5" />
        </>
      );
    case "teaLeaf":
      return (
        <>
          <path d="M40 42C28 22 14 28 12 46C26 52 38 48 40 42z" fill="#3D8A4E" />
          <path d="M40 42C52 22 66 28 68 46C54 52 42 48 40 42z" fill="#4A9E5C" />
          <path d="M40 42C34 32 36 18 40 10C44 18 46 32 40 42z" fill="#8FCB7A" />
          <path d="M40 42v26" stroke={OLIVE} strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case "twig":
      return (
        <>
          <path
            d="M14 64L62 16M34 44l10 4M46 32l-6-10M26 52l-8 2"
            stroke="#8B5A2B"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
        </>
      );
    case "yellowLeaf":
      return (
        <>
          <path d="M40 12C62 26 64 54 40 68C16 54 18 26 40 12z" fill="#D9B24A" />
          <path d="M40 16v50" stroke="#A67C1A" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="3" fill="#8B5A2B" opacity="0.7" />
          <circle cx="48" cy="48" r="2.5" fill="#8B5A2B" opacity="0.7" />
        </>
      );
    case "house":
      return (
        <>
          <path d="M10 40L40 12l30 28" fill="none" stroke={GAMOSA} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
          <rect x="20" y="38" width="40" height="30" fill={IVORY} stroke={INK} strokeWidth="3" />
          <rect x="34" y="48" width="12" height="20" fill={AMBER} />
          <rect x="24" y="44" width="7" height="7" fill="#9BC1E6" />
        </>
      );
    case "person":
      return (
        <>
          <circle cx="40" cy="22" r="10" fill={INK} />
          <path d="M22 68c0-22 36-22 36 0z" fill={OLIVE} />
          <path d="M30 50l10 6 10-6" stroke={IVORY} strokeWidth="2.5" fill="none" />
        </>
      );
    case "boilWater":
      return (
        <>
          <path d="M16 36h48v22q0 8-8 8H24q-8 0-8-8z" fill="#6B6156" />
          <path d="M12 36h56" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path className="steam" d="M30 14c2 6 8 6 8 12" fill="none" stroke="#7A7062" strokeWidth="2.5" strokeLinecap="round" />
          <path className="steam steam-late" d="M44 10c3 7 8 6 7 13" fill="none" stroke="#7A7062" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case "milk":
      return (
        <>
          <path d="M26 24h26l6 8v32H26z" fill={IVORY} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M26 24v-6h10v6" fill="none" stroke={INK} strokeWidth="3" />
          <path d="M58 36h8q6 0 6 6v8q0 6-6 6h-8" fill="none" stroke={INK} strokeWidth="3" />
          <path d="M28 44h28v18H28z" fill="#FFFFFF" />
        </>
      );
    case "sugar":
      return (
        <>
          <path d="M14 44h52q-4 18-26 18T14 44z" fill="#C8962E" />
          <rect x="24" y="30" width="12" height="12" fill="#FFFFFF" stroke="#D9C39A" strokeWidth="1.5" />
          <rect x="38" y="26" width="12" height="12" fill="#FFFFFF" stroke="#D9C39A" strokeWidth="1.5" />
          <rect x="34" y="36" width="12" height="10" fill="#FFFFFF" stroke="#D9C39A" strokeWidth="1.5" />
        </>
      );
    case "washFace":
      return (
        <>
          <path d="M40 10C52 28 58 38 58 48A18 18 0 0 1 22 48C22 38 28 28 40 10z" fill="#4C86C6" />
          <path d="M32 46c0 6 4 10 8 10" stroke="#BFDBF5" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M8 66q16-8 32 0t32 0" stroke="#4C86C6" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
    case "dance":
      return (
        <>
          <circle cx="40" cy="14" r="7" fill={INK} />
          <path
            d="M40 22v26M40 30L24 18M40 30l16-12M40 48L28 68M40 48l12 20"
            stroke={GAMOSA}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M30 40h20" stroke={IVORY} strokeWidth="2" />
        </>
      );
    default:
      return null;
  }
}
