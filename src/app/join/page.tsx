"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { normalizeRoomCode } from "@/lib/codes";

function JoinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialCode = useMemo(() => normalizeRoomCode(params.get("code") ?? ""), [params]);
  const [code, setCode] = useState(initialCode);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const roomCode = normalizeRoomCode(code);
    try {
      const result = await api<{ playerToken: string }>(`/api/rooms/${roomCode}/join`, {
        method: "POST",
        body: JSON.stringify({ nickname }),
      });
      sessionStorage.setItem(`kwizmash-player-${roomCode}`, result.playerToken);
      router.push(`/play/${roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-6 px-5 py-12">
      <h1 className="text-4xl">Join a room</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm font-semibold uppercase tracking-wide">
          Room code
          <input
            value={code}
            onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
            maxLength={4}
            autoCapitalize="characters"
            className="rounded-2xl border border-white/20 bg-black/20 px-4 py-3 text-3xl tracking-[0.4em] text-[#f4efe4]"
            placeholder="ABCD"
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold uppercase tracking-wide">
          Nickname
          <input
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={16}
            className="rounded-2xl border border-white/20 bg-black/20 px-4 py-3 text-xl text-[#f4efe4]"
            placeholder="Your name"
            required
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-2xl bg-[#f4c430] px-5 py-4 text-lg font-bold text-[#12352c] disabled:opacity-60"
        >
          {busy ? "Joining…" : "Join"}
        </button>
      </form>
      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}
    </main>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading join…</main>}>
      <JoinForm />
    </Suspense>
  );
}
