"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type VocabularyEntry = {
  id: string;
  learningDate: string;
  word: string;
  meaningEnglish: string;
  meaningTelugu: string;
  examples: string[];
  ownExample: string | null;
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

export function VocabularyList({ initialDate }: { initialDate?: string }) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(initialDate || getLocalDate);
  const [entries, setEntries] = useState<VocabularyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/vocabulary?date=${encodeURIComponent(selectedDate)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw new Error(getErrorMessage(body, "Could not load vocabulary."));
        if (typeof body !== "object" || body === null || !("data" in body) || !Array.isArray(body.data)) {
          throw new Error("The server returned an invalid response.");
        }
        setEntries(body.data as VocabularyEntry[]);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof DOMException && cause.name === "AbortError")) return;
        setError(cause instanceof Error ? cause.message : "Could not load vocabulary.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [selectedDate]);

  function changeDate(date: string) {
    setLoading(true);
    setError(null);
    setEntries([]);
    setSelectedDate(date);
    router.replace(`/vocabulary?date=${encodeURIComponent(date)}`);
  }

  async function deleteEntry(entry: VocabularyEntry) {
    if (!window.confirm(`Delete "${entry.word}"?`)) return;
    setError(null);

    try {
      const response = await fetch(`/api/vocabulary/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
      if (!response.ok) {
        const body: unknown = await response.json();
        throw new Error(getErrorMessage(body, "Could not delete this vocabulary entry."));
      }
      setEntries((current) => current.filter((item) => item.id !== entry.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this vocabulary entry.");
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Word bank</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Vocabulary</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Review your words, meanings, Telugu translations, and examples.
          </p>
        </div>
        <Link
          href={`/vocabulary/new?date=${encodeURIComponent(selectedDate)}`}
          className="bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
        >
          + Add word
        </Link>
      </div>

      <section className="mt-8 border border-slate-200 bg-white p-5">
        <label htmlFor="vocabulary-date" className="block text-sm font-semibold text-slate-700">
          Choose a date
        </label>
        <input
          id="vocabulary-date"
          type="date"
          value={selectedDate}
          onChange={(event) => changeDate(event.target.value)}
          className="mt-2 w-full max-w-xs border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Words for {selectedDate}</h2>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading words…</p>
        ) : entries.length === 0 ? (
          <p className="mt-4 border border-dashed border-slate-300 p-6 text-slate-500">
            No vocabulary saved for this date.
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {entries.map((entry) => (
              <li key={entry.id} className="border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950">{entry.word}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{entry.meaningEnglish}</p>
                    <Link
                      href={`/vocabulary/${encodeURIComponent(entry.id)}?date=${encodeURIComponent(selectedDate)}`}
                      className="mt-2 inline-block text-sm font-semibold text-amber-700 hover:underline"
                    >
                      View word
                    </Link>
                  </div>
                  <div className="flex shrink-0 gap-3 text-sm">
                    <Link
                      href={`/vocabulary/${encodeURIComponent(entry.id)}/edit?date=${encodeURIComponent(selectedDate)}`}
                      className="font-semibold text-amber-700 hover:underline"
                    >
                      Edit
                    </Link>
                    <button type="button" onClick={() => void deleteEntry(entry)} className="font-semibold text-red-700 hover:underline">
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
