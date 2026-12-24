"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export default function HomePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function hostGame() {
    setBusy(true);
    setError("");
    try {
      const room = await api<{ code: string; hostToken: string }>("/api/rooms", {
        method: "POST",
      });
      sessionStorage.setItem(`kwizmash-host-${room.code}`, room.hostToken);
      router.push(`/host/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a room");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-8 px-5 py-12">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f4c430]">
          Family night
        </p>
        <h1 className="mt-2 text-5xl font-display">KwizMash</h1>
        <p className="mt-3 text-lg text-[#f4efe4]/80">
          Host a Tap Quiz, share a 4-letter code or QR, and everyone answers on their own phone.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={hostGame}
          disabled={busy}
          className="rounded-2xl bg-[#f4c430] px-5 py-4 text-lg font-bold text-[#12352c] disabled:opacity-60"
        >
          {busy ? "Opening a room…" : "Host Tap Quiz"}
        </button>
        <Link
          href="/join"
          className="rounded-2xl border border-[#f4efe4]/30 px-5 py-4 text-center text-lg font-bold"
        >
          Join with a code
        </Link>
      </div>
      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}
      <div className="flex gap-4 text-sm text-[#f4efe4]/70">
        <Link href="/sign-in">Sign in</Link>
        <Link href="/admin">Admin</Link>
      </div>
    </main>
  );
}
