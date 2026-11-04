"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RichTextEditor } from "@/components/rich-text-editor";

type EntryDraft = { title: string; notes: string; resourceUrl: string };
type LearningEntry = { id: string; learningDate: string; title: string; notes: string; resourceUrl: string | null };

const EMPTY_DRAFT: EntryDraft = { title: "", notes: "", resourceUrl: "" };
const inputClass = "w-full border border-slate-300 bg-white px-3 py-2 text-sm";

function getLocalDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function getErrorMessage(body: unknown, fallback: string) {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "object" &&
    body.error !== null &&
    "message" in body.error &&
    typeof body.error.message === "string"
  ) {
    return body.error.message;
  }
  return fallback;
}

export function LearningEntryForm({ entryId, initialDate }: { entryId?: string; initialDate?: string }) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(initialDate || getLocalDate);
  const [draft, setDraft] = useState<EntryDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(!!entryId);
  const [saving, setSaving] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!entryId) return;
    const controller = new AbortController();

    fetch(`/api/learning-entries/${encodeURIComponent(entryId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw new Error(getErrorMessage(body, "Could not load this learning entry."));
        if (typeof body !== "object" || body === null || !("data" in body)) {
          throw new Error("The server returned an invalid response.");
        }
        const entry = body.data as LearningEntry;
        setDraft({ title: entry.title, notes: entry.notes, resourceUrl: entry.resourceUrl ?? "" });
        setSelectedDate(entry.learningDate.slice(0, 10));
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof DOMException && cause.name === "AbortError")) return;
        setError(cause instanceof Error ? cause.message : "Could not load this learning entry.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [entryId]);

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(
        entryId ? `/api/learning-entries/${encodeURIComponent(entryId)}` : "/api/learning-entries",
        {
          method: entryId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...draft, learningDate: selectedDate }),
        }
      );
      const body: unknown = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(getErrorMessage(body, "Could not save this learning entry."));
      router.push(`/journal?date=${encodeURIComponent(selectedDate)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this learning entry.");
    } finally {
      setSaving(false);
    }
  }

  async function enhanceNotes() {
    setEnhancing(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/learning-entries/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: draft.title, notes: draft.notes }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(getErrorMessage(body, "Could not enhance these notes."));
      if (
        typeof body !== "object" ||
        body === null ||
        !("data" in body) ||
        typeof body.data !== "object" ||
        body.data === null ||
        !("notes" in body.data) ||
        typeof body.data.notes !== "string"
      ) {
        throw new Error("The server returned an invalid response.");
      }

      const enhancedNotes = body.data.notes;
      setDraft((current) => ({ ...current, notes: enhancedNotes }));
      setNotice("Notes enhanced. Review them before saving.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not enhance these notes.");
    } finally {
      setEnhancing(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10">
      <Link
        href={`/journal?date=${encodeURIComponent(selectedDate)}`}
        className="text-sm font-semibold text-amber-700 hover:underline"
      >
        &larr; Back to journal
      </Link>
      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Your journal</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
        {entryId ? "Edit learning" : "Add learning"}
      </h1>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading entry…</p>
      ) : (
        <form onSubmit={saveEntry} className="mt-8 space-y-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Date</span>
            <input
              required
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Title</span>
            <input
              required
              maxLength={200}
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              className={inputClass}
              placeholder="What did you learn?"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Resource link (optional)</span>
            <input
              type="url"
              maxLength={2048}
              value={draft.resourceUrl}
              onChange={(event) =>
                setDraft((current) => ({ ...current, resourceUrl: event.target.value }))
              }
              className={inputClass}
              placeholder="https://example.com/reference"
            />
            <span className="block text-xs text-slate-400">
              Add a URL to the source or reference for these notes.
            </span>
          </label>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-slate-700">Notes</legend>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void enhanceNotes()}
                disabled={enhancing || saving || !draft.notes.trim()}
                className="text-sm font-semibold text-amber-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {enhancing ? "Enhancing…" : "Enhance with AI"}
              </button>
            </div>
            <RichTextEditor
              value={draft.notes}
              onChange={(notes) => setDraft((current) => ({ ...current, notes }))}
              placeholder="Write down the key ideas, examples, or questions to revisit."
            />
            <span className="block text-xs text-slate-400">
              AI organizes your source material into comprehensive, revision-ready study notes. Review them before saving.
            </span>
          </fieldset>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="text-sm text-teal-700">{notice}</p>}
          <button
            type="submit"
            disabled={saving}
            className="bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? "Saving…" : entryId ? "Save changes" : "Save learning"}
          </button>
        </form>
      )}
    </main>
  );
}
