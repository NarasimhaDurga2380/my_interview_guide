"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function NavControls() {
  const router = useRouter();

  return (
    <div className="flex items-center gap-3 text-xs text-slate-500 sm:gap-4 sm:text-sm">
      <button type="button" onClick={() => router.back()} className="whitespace-nowrap font-medium hover:underline">
        &larr; Back
      </button>
      <Link href="/" className="whitespace-nowrap font-medium hover:underline">
        Home
      </Link>
      <Link href="/journal" className="whitespace-nowrap font-medium hover:underline">
        Learning journal
      </Link>
      <Link href="/vocabulary" className="whitespace-nowrap font-medium hover:underline">
        Vocabulary
      </Link>
    </div>
  );
}
