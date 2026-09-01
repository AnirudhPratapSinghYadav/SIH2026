import { useEffect, useState } from "react";

import { loadMemories, uploadMemory } from "../api/memories";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

export function Memories() {
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof loadMemories>> | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    return () => window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
  }, []);

  async function refresh() {
    setBundle(await loadMemories());
  }

  async function onUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file || !title.trim() || !consent) {
      return;
    }
    setBusy(true);
    // Since we didn't add description to uploadMemory backend in api/memories.ts, we won't send it yet, 
    // but we can prepare the UI. We can still upload the memory.
    const ok = await uploadMemory({ file, titleEn: title.trim() });
    setBusy(false);
    if (ok) {
      setTitle("");
      setDescription("");
      setFile(null);
      setConsent(false);
      // reset file input
      const fileInput = document.getElementById("file-upload") as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      await refresh();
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
        hint="Cultural pack is shared. Family photos wait for a caregiver upload."
      />
      {bundle.source === "demo" ? <div className="mb-5"><Notice>{bundle.label}</Notice></div> : null}
      
      <form onSubmit={onUpload} className="mb-8 space-y-4 rounded-xl bg-white p-5 shadow-sm border border-mist-blue/10">
        <h2 className="font-semibold text-deep-hill">Upload Family Photo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-deep-hill">
            Photo title
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden transition-colors"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Family wedding"
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            Photo file
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              className="mt-1.5 block w-full text-sm text-mist-blue file:mr-4 file:rounded-lg file:border-0 file:bg-mist-blue/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-deep-hill hover:file:bg-mist-blue/20 transition-colors"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill sm:col-span-2">
            Description (Optional)
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden transition-colors"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="A beautiful day at the park..."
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
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || !consent || !file || !title.trim()}
            className="rounded-lg bg-gamosa-red px-5 py-2.5 font-medium text-rice-white disabled:opacity-50 transition-opacity"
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
            <p className="text-sm text-mist-blue/70 mt-1">Upload a photo above to help with reminiscence.</p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {family.map((item) => (
              <li key={item.id} className="rounded-xl bg-white p-4 shadow-sm border border-mist-blue/10 flex flex-col justify-between">
                <div>
                  <p className="font-semibold text-deep-hill truncate">{item.title}</p>
                  {item.description && <p className="text-sm text-deep-hill/80 mt-1 line-clamp-2">{item.description}</p>}
                </div>
                <div className="mt-3 text-xs text-mist-blue border-t border-mist-blue/10 pt-2 flex justify-between">
                  <span>Family · {item.region}</span>
                  {item.createdAt && <span>{new Date(item.createdAt).toLocaleDateString()}</span>}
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
              <li key={item.id} className="rounded-xl bg-white p-4 shadow-sm border border-mist-blue/10 flex flex-col justify-between">
                <div>
                  <p className="font-medium text-deep-hill truncate">{item.title}</p>
                  {item.description && <p className="text-sm text-deep-hill/80 mt-1 line-clamp-2">{item.description}</p>}
                </div>
                <div className="mt-3 text-xs text-mist-blue border-t border-mist-blue/10 pt-2 flex justify-between">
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
