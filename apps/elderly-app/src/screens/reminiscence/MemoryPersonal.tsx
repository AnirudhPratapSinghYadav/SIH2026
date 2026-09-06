import { resolveMediaUrl } from "../../api/memories";
import { Chrome } from "../../components/Chrome";
import { EmptyState } from "../../components/EmptyState";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { usePersonalMemories } from "../../hooks/usePersonalMemories";

export const MEMORY_IMAGE_FALLBACK_URL = "/assets/memories/family-tea-garden.jpg";

export function applyMemoryImageFallback(image: HTMLImageElement): void {
  if (image.dataset.memoryFallbackApplied === "true") {
    return;
  }
  console.error("Personal memory image could not be displayed", image.currentSrc || image.src);
  image.dataset.memoryFallbackApplied = "true";
  image.src = MEMORY_IMAGE_FALLBACK_URL;
}

export function MemoryPersonal() {
  const { tx } = useI18n();
  const { rows, loading, offline, pickTitle, pickPrompt } = usePersonalMemories();

  return (
    <main>
      <Chrome backTo="/memories" />
      {offline && rows.length > 0 ? (
        <p className="mb-4 text-body text-warm-muted">{tx("memoriesOffline")}</p>
      ) : null}
      {loading ? (
        <LoadingPulse message={tx("memoriesLoading")} />
      ) : rows.length === 0 ? (
        <EmptyState message={tx("memoriesEmpty")} />
      ) : (
        <div className="space-y-8">
          {rows.map((item) => {
            const prompt = pickPrompt(item);
            return (
              <article key={item.id} className="page-enter">
                {/* Full-bleed photo — the photo IS the content */}
                <div className="overflow-hidden rounded-2xl shadow-card">
                  <img
                    src={resolveMediaUrl(item.media_url)}
                    alt={pickTitle(item)}
                    className="block w-full object-cover"
                    style={{ minHeight: "12rem", maxHeight: "20rem" }}
                    onError={(event) => applyMemoryImageFallback(event.currentTarget)}
                  />
                </div>
                <h2 className="mt-4 font-display text-h2">{pickTitle(item)}</h2>
                {item.location ? (
                  <p className="mt-2 text-body text-warm-muted">{item.location}</p>
                ) : null}
                {item.year ? (
                  <p className="mt-1 text-caption text-warm-muted">{item.year}</p>
                ) : null}
                {prompt ? (
                  <p className="mt-3 text-body-lg italic text-warm-charcoal/80">{prompt}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
