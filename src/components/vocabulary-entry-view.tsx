"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type VocabularyEntry = {
  id: string;
  learningDate: string;
  word: string;
  field: string | null;
  meaningEnglish: string;
  meaningTelugu: string;
  examples: string[];
  ownExample: string | null;
};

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

export function VocabularyEntryView({ entryId, initialDate }: { entryId: string; initialDate?: string }) {
  const [entry, setEntry] = useState<VocabularyEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
        setEntry(body.data as VocabularyEntry);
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

  const vocabularyDate = initialDate || entry?.learningDate.slice(0, 10);
  const listHref = vocabularyDate ? `/vocabulary?date=${encodeURIComponent(vocabularyDate)}` : "/vocabulary";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10">
      <Link href={listHref} className="text-sm font-semibold text-amber-700 hover:underline">
        &larr; Back to vocabulary
      </Link>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading word…</p>
      ) : error ? (
        <p role="alert" className="mt-8 text-sm text-red-700">{error}</p>
      ) : entry ? (
        <article className="mt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Word bank</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{entry.word}</h1>
              {entry.field && <p className="mt-2 font-medium text-amber-700">{entry.field}</p>}
              <p className="mt-3 text-sm text-slate-500">{entry.learningDate.slice(0, 10)}</p>
            </div>
            <Link
              href={`/vocabulary/${encodeURIComponent(entry.id)}/edit${vocabularyDate ? `?date=${encodeURIComponent(vocabularyDate)}` : ""}`}
              className="text-sm font-semibold text-amber-700 hover:underline"
            >
              Edit
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <section className="border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-700">Meaning in English</h2>
              <p className="mt-3 leading-7 text-slate-700">{entry.meaningEnglish}</p>
            </section>
            <section className="border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-700">Meaning in Telugu</h2>
              <p className="mt-3 leading-7 text-slate-700">{entry.meaningTelugu}</p>
            </section>
          </div>

          {entry.examples.length > 0 && (
            <section className="mt-6 border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-950">Examples</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
                {entry.examples.map((example, index) => <li key={index}>{example}</li>)}
              </ul>
            </section>
          )}

          {entry.ownExample && (
            <section className="mt-6 border-l-4 border-amber-500 bg-white p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-700">Own example</h2>
              <p className="mt-2 leading-7 text-slate-700">{entry.ownExample}</p>
            </section>
          )}
        </article>
      ) : null}
    </main>
  );
}
