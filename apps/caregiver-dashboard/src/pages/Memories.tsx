import { useEffect, useState } from "react";

import { loadMemories, uploadMemory } from "../api/memories";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { LiveSyncBadge } from "../components/LiveSyncBadge";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

export function Memories() {
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof loadMemories>> | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [personName, setPersonName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setBundle(await loadMemories());
    setLastSync(Date.now());
  }

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    const interval = window.setInterval(() => void refresh(), 30_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  async function onUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file || !title.trim() || !personName.trim() || !consent) {
      setError("Title, person name, photo, and consent are all required.");
      return;
    }
    setError(null);
    setBusy(true);
    const ok = await uploadMemory({
      file,
      titleEn: title.trim(),
      peopleTagged: personName.trim(),
    });
    setBusy(false);
    if (ok) {
      setTitle("");
      setPersonName("");
      setFile(null);
      setConsent(false);
      const fileInput = document.getElementById("file-upload") as HTMLInputElement | null;
      if (fileInput) {
        fileInput.value = "";
      }
      await refresh();
    } else {
      setError("Upload failed. Check you are signed in and the API is running.");
    }
  }

  if (!bundle) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const family = bundle.rows.filter((item) => item.kind === "family");
  const cultural = bundle.rows.filter((item) => item.kind === "cultural");

  return (
    <>
      <PageHeader
        title="Memories"
        hint="Name the person in the photo — this powers the face recall game on their phone."
      />

      <LiveSyncBadge
        isLive={bundle.source === "live"}
        lastSync={lastSync}
        onRefresh={() => void refresh()}
      />

      {bundle.source === "demo" ? (
        <div className="mb-5">
          <Notice>{bundle.label}</Notice>
        </div>
      ) : null}

      <form
        onSubmit={onUpload}
        className="mb-8 space-y-4 rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm"
      >
        <h2 className="font-semibold text-deep-hill">Upload Family Photo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-deep-hill">
            Photo title
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 transition-colors focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Family wedding"
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            Who is in this photo? (required for face recall)
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 transition-colors focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
              value={personName}
              onChange={(event) => setPersonName(event.target.value)}
              placeholder="Priya"
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill sm:col-span-2">
            Photo file
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              className="mt-1.5 block w-full text-sm text-mist-blue file:mr-4 file:rounded-lg file:border-0 file:bg-mist-blue/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-deep-hill transition-colors hover:file:bg-mist-blue/20"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        <label className="flex items-start gap-3 rounded-lg bg-mist-blue/5 p-3 text-sm text-deep-hill">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-mist-blue/30 text-tea-garden focus:ring-tea-garden"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          <span className="leading-snug">
            I confirm proxy consent under DPDP Act 2023 to store this family photo for cognitive
            reminiscence on the linked elderly account.
          </span>
        </label>
        {error ? <p className="text-sm text-gamosa-red">{error}</p> : null}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || !consent || !file || !title.trim() || !personName.trim()}
            className="rounded-lg bg-gamosa-red px-5 py-2.5 font-medium text-rice-white transition-opacity disabled:opacity-50"
          >
            {busy ? "Uploading..." : "Upload Photo"}
          </button>
        </div>
      </form>

      <div className="mb-8">
        <h3 className="mb-3 font-semibold text-deep-hill">Family Memories</h3>
        {family.length === 0 ? (
          <div className="rounded-xl border border-dashed border-mist-blue/30 bg-mist-blue/5 p-8 text-center">
            <p className="text-mist-blue">No family photos uploaded yet.</p>
            <p className="mt-1 text-sm text-mist-blue/70">
              Upload a photo above to help with reminiscence and face recall.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {family.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-mist-blue/10 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="truncate font-semibold text-deep-hill">{item.title}</p>
                  {item.peopleTagged && item.peopleTagged.length > 0 ? (
                    <p className="mt-1 text-sm text-tea-garden">
                      Tagged: {item.peopleTagged.join(", ")}
                    </p>
                  ) : null}
                  {item.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-deep-hill/80">{item.description}</p>
                  ) : null}
                </div>
                <div className="mt-3 flex justify-between border-t border-mist-blue/10 pt-2 text-xs text-mist-blue">
                  <span>Family · {item.region}</span>
                  {item.createdAt ? (
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-3 font-semibold text-deep-hill">Cultural Memories</h3>
        {cultural.length === 0 ? (
          <p className="text-sm text-mist-blue">No cultural pack items found.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {cultural.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-mist-blue/10 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="truncate font-medium text-deep-hill">{item.title}</p>
                  {item.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-deep-hill/80">{item.description}</p>
                  ) : null}
                </div>
                <div className="mt-3 flex justify-between border-t border-mist-blue/10 pt-2 text-xs text-mist-blue">
                  <span>Cultural Pack · {item.region}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
