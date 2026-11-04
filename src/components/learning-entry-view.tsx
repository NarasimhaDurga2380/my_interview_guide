"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RichTextContent } from "@/components/rich-text-content";

type LearningEntry = {
  id: string;
  learningDate: string;
  title: string;
  notes: string;
  resourceUrl: string | null;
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

export function LearningEntryView({
  entryId,
  initialDate,
}: {
  entryId: string;
  initialDate?: string;
}) {
  const [entry, setEntry] = useState<LearningEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/learning-entries/${encodeURIComponent(entryId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok)
          throw new Error(
            getErrorMessage(body, "Could not load this learning entry."),
          );
        if (typeof body !== "object" || body === null || !("data" in body)) {
          throw new Error("The server returned an invalid response.");
        }
        setEntry(body.data as LearningEntry);
      })
      .catch((cause: unknown) => {
        if (
          controller.signal.aborted ||
          (cause instanceof DOMException && cause.name === "AbortError")
        )
          return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load this learning entry.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [entryId]);

  const journalDate = initialDate || entry?.learningDate.slice(0, 10);
  const journalHref = journalDate
    ? `/journal?date=${encodeURIComponent(journalDate)}`
    : "/journal";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10">
      <Link
        href={journalHref}
        className="text-sm font-semibold text-amber-700 hover:underline"
      >
        &larr; Back to journal
      </Link>
      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Loading entry…</p>
      ) : error ? (
        <p role="alert" className="mt-8 text-sm text-red-700">
          {error}
        </p>
      ) : entry ? (
        <article className="mt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">
                Your journal
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
                {entry.title}
              </h1>
              <p className="mt-3 text-sm text-slate-500">
                {entry.learningDate.slice(0, 10)}
              </p>
            </div>
            <Link
              href={`/journal/${encodeURIComponent(entry.id)}/edit${journalDate ? `?date=${encodeURIComponent(journalDate)}` : ""}`}
              className="text-sm font-semibold text-amber-700 hover:underline"
            >
              Edit
            </Link>
          </div>
          <RichTextContent
            html={entry.notes}
            className="prose prose-sm mt-8 max-w-none text-slate-600"
          />
          {entry.resourceUrl && (
            <p className="mt-6 text-sm">
              <span className="font-semibold text-slate-700">Reference: </span>
              <a
                href={entry.resourceUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all font-medium text-amber-700 underline"
              >
                {entry.resourceUrl}
              </a>
            </p>
          )}
        </article>
      ) : null}
    </main>
  );
}
