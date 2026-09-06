import type { MessageKey } from "../../i18n";
import { fillTemplate } from "../../lib/template";

/** What a cached family memory tells us about the person in the photo. */
export type FaceMemoryMeta = {
  name: string;
  location?: string | null;
  year?: number | null;
};

function has(value: string | number | null | undefined): boolean {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

/**
 * The question before the answer. The name is deliberately withheld — this is
 * a quiz — but the place and year set the scene: "A photo from Jorhat, 1985.
 * Who is this?"
 */
export function facePrompt(meta: FaceMemoryMeta, tx: (key: MessageKey) => string): string {
  const place = has(meta.location);
  const year = has(meta.year);
  if (place && year) {
    return fillTemplate(tx("faceFromPlaceYear"), { location: meta.location as string, year: meta.year as number });
  }
  if (place) {
    return fillTemplate(tx("faceFromPlace"), { location: meta.location as string });
  }
  if (year) {
    return fillTemplate(tx("faceFromYear"), { year: meta.year as number });
  }
  return tx("whoIsThis");
}

/** The one warm line after a correct answer: "Yes — Bikash. That was Jorhat, 1985." */
export function faceFollowUp(meta: FaceMemoryMeta, tx: (key: MessageKey) => string): string {
  const place = has(meta.location);
  const year = has(meta.year);
  if (place && year) {
    return fillTemplate(tx("faceYesPlaceYear"), {
      name: meta.name,
      location: meta.location as string,
      year: meta.year as number,
    });
  }
  if (place) {
    return fillTemplate(tx("faceYesPlace"), { name: meta.name, location: meta.location as string });
  }
  if (year) {
    return fillTemplate(tx("faceYesYear"), { name: meta.name, year: meta.year as number });
  }
  return fillTemplate(tx("faceYes"), { name: meta.name });
}
