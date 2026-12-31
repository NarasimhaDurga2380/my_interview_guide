"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type VocabularyDraft = {
  word: string;
  field: string;
  meaningEnglish: string;
  meaningTelugu: string;
  examples: string[];
  ownExample: string;
};

const EMPTY_DRAFT: VocabularyDraft = {
  word: "",
  field: "",
  meaningEnglish: "",
  meaningTelugu: "",
  examples: ["", "", ""],
  ownExample: "",
};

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

const inputClass = "w-full border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-700";

export function VocabularyEntryForm({ entryId, initialDate }: { entryId?: string; initialDate?: string }) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(initialDate || getLocalDate);
  const [draft, setDraft] = useState<VocabularyDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(!!entryId);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!entryId) return;
    const controller = new AbortController();

    fetch(`/api/vocabulary/${encodeURIComponent(entryId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw new Error(getErrorMessage(body, "Could not load this vocabulary entry."));
        if (typeof body !== "object" || body === null || !("data" in body)) {
          throw new Error("The server returned an invalid response.");
        }
        const entry = body.data as {
          learningDate: string;
          word: string;
          field: string | null;
          meaningEnglish: string;
          meaningTelugu: string;
          examples: string[];
          ownExample: string | null;
        };
        setDraft({
          word: entry.word,
          field: entry.field ?? "",
          meaningEnglish: entry.meaningEnglish,
          meaningTelugu: entry.meaningTelugu,
          examples: entry.examples.length ? entry.examples : ["", "", ""],
          ownExample: entry.ownExample ?? "",
        });
        setSelectedDate(entry.learningDate.slice(0, 10));
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof DOMException && cause.name === "AbortError")) return;
        setError(cause instanceof Error ? cause.message : "Could not load this vocabulary entry.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [entryId]);

  async function generateMeaning() {
    if (!draft.word.trim()) return;
    setGenerating(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/vocabulary/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: draft.word, field: draft.field }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(getErrorMessage(body, "Could not generate the meaning."));
      if (typeof body !== "object" || body === null || !("data" in body) || typeof body.data !== "object" || body.data === null) {
        throw new Error("The server returned an invalid response.");
      }

      const data = body.data as { meaningEnglish: string; meaningTelugu: string; examples: string[] };
      setDraft((current) => ({
        ...current,
        meaningEnglish: data.meaningEnglish,
        meaningTelugu: data.meaningTelugu,
        examples: data.examples,
      }));
      setNotice("Meaning and examples generated. Edit them before saving.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not generate the meaning.");
    } finally {
      setGenerating(false);
    }
  }

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const examples = draft.examples.map((example) => example.trim()).filter(Boolean);
      const response = await fetch(entryId ? `/api/vocabulary/${encodeURIComponent(entryId)}` : "/api/vocabulary", {
        method: entryId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          learningDate: selectedDate,
          word: draft.word,
          field: draft.field,
          meaningEnglish: draft.meaningEnglish,
          meaningTelugu: draft.meaningTelugu,
          examples,
          ownExample: draft.ownExample,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(getErrorMessage(body, "Could not save this vocabulary entry."));
      router.push(`/vocabulary?date=${encodeURIComponent(selectedDate)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this vocabulary entry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10">
      <Link href={`/vocabulary?date=${encodeURIComponent(selectedDate)}`} className="text-sm font-semibold text-amber-700 hover:underline">
        &larr; Back to vocabulary
      </Link>
      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Word bank</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
        {entryId ? "Edit vocabulary" : "Add vocabulary"}
      </h1>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading word…</p>
      ) : (
        <form onSubmit={saveEntry} className="mt-8 space-y-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Date</span>
            <input required type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className={inputClass} />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Field or context <span className="font-normal text-slate-500">(optional)</span></span>
            <input
              maxLength={100}
              value={draft.field}
              onChange={(event) => setDraft((current) => ({ ...current, field: event.target.value }))}
              className={inputClass}
              placeholder="e.g. Biology, Computing, everyday use"
            />
            <span className="block text-xs text-slate-500">Add the subject to get the meaning and examples that fit it.</span>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Word</span>
            <div className="flex gap-2">
              <input
                required
                maxLength={100}
                value={draft.word}
                onChange={(event) => setDraft((current) => ({ ...current, word: event.target.value }))}
                className={inputClass}
                placeholder="e.g. resilient"
              />
              <button
                type="button"
                onClick={() => void generateMeaning()}
                disabled={generating || saving || !draft.word.trim()}
                className="shrink-0 border border-amber-700 px-4 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating ? "Generating…" : "Generate with AI"}
              </button>
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Meaning in English</span>
            <textarea required rows={2} maxLength={2000} value={draft.meaningEnglish} onChange={(event) => setDraft((current) => ({ ...current, meaningEnglish: event.target.value }))} className={inputClass} />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Meaning in Telugu</span>
            <textarea required rows={2} maxLength={2000} value={draft.meaningTelugu} onChange={(event) => setDraft((current) => ({ ...current, meaningTelugu: event.target.value }))} className={inputClass} />
          </label>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">Example sentences</legend>
            {draft.examples.map((example, index) => (
              <input
                key={index}
                maxLength={1000}
                value={example}
                onChange={(event) => setDraft((current) => ({
                  ...current,
                  examples: current.examples.map((item, itemIndex) => itemIndex === index ? event.target.value : item),
                }))}
                className={inputClass}
                placeholder={`Example ${index + 1}`}
              />
            ))}
          </fieldset>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Own example</span>
            <textarea rows={3} maxLength={2000} value={draft.ownExample} onChange={(event) => setDraft((current) => ({ ...current, ownExample: event.target.value }))} className={inputClass} placeholder="Write a sentence using this word in your own words" />
          </label>

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="text-sm text-teal-700">{notice}</p>}

          <button type="submit" disabled={saving} className="bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
            {saving ? "Saving…" : entryId ? "Save changes" : "Save word"}
          </button>
        </form>
      )}
    </main>
  );
}
