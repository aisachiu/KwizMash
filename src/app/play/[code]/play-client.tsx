"use client";

import { use, useEffect, useState } from "react";
import { AnswerPad } from "@/components/AnswerPad";
import { TimerBar } from "@/components/TimerBar";
import { api, playerHeaders, remainingMs } from "@/lib/client";
import { QUESTION_MS, REVEAL_MS } from "@/lib/questions";
import type { RoomView } from "@/lib/types";

export function PlayClient({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = use(params);
  const code = raw.toUpperCase();
  const [playerToken, setPlayerToken] = useState<string | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [skew, setSkew] = useState(0);

  useEffect(() => {
    const token = sessionStorage.getItem(`kwizmash-player-${code}`);
    queueMicrotask(() => setPlayerToken(token));
  }, [code]);

  useEffect(() => {
    if (!playerToken) return;
    let cancelled = false;
    async function poll() {
      try {
        const next = await api<RoomView>(`/api/rooms/${code}`, {
          headers: playerHeaders(playerToken!),
        });
        if (cancelled) return;
        setView(next);
        setSkew(next.serverNow - Date.now());
        setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Lost the room");
      }
    }
    poll();
    const id = window.setInterval(poll, 400);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [code, playerToken]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);

  const left = view ? remainingMs(view, skew, now || view.serverNow) : 0;

  async function pick(choice: 0 | 1 | 2 | 3) {
    if (!playerToken) return;
    const next = await api<RoomView>(`/api/rooms/${code}/answer`, {
      method: "POST",
      headers: playerHeaders(playerToken),
      body: JSON.stringify({ choice }),
    });
    setView(next);
  }

  if (!playerToken) {
    return (
      <main className="mx-auto max-w-lg px-5 py-12">
        <h1 className="text-3xl">Join first</h1>
        <p className="mt-3">Use the room code and a nickname to sit down.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-5 px-5 py-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm uppercase tracking-wide text-[#f4c430]">{code}</p>
          <h1 className="text-3xl">{view?.you?.nickname ?? "Player"}</h1>
        </div>
        <p className="text-2xl font-bold">{view?.you?.score ?? 0}</p>
      </div>
      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}

      {view?.phase === "lobby" ? (
        <p className="rounded-3xl bg-black/20 p-5 text-lg">You’re in. Wait for the host to start.</p>
      ) : null}

      {view && (view.phase === "question" || view.phase === "reveal") ? (
        <>
          <p className="text-sm uppercase tracking-wide text-[#f4efe4]/70">
            Question {view.questionIndex + 1} of {view.questionCount}
          </p>
          <h2 className="text-3xl">{view.prompt}</h2>
          <TimerBar
            remainingMs={left}
            totalMs={view.phase === "question" ? QUESTION_MS : REVEAL_MS}
          />
          {view.choices ? (
            <AnswerPad
              choices={view.choices}
              lockedChoice={view.you?.lockedChoice ?? null}
              correctChoice={view.correctChoice}
              disabled={view.phase !== "question"}
              onPick={pick}
            />
          ) : null}
          {view.you?.lockedChoice !== null && view.phase === "question" ? (
            <p className="text-center text-lg">Locked in. Waiting for the others…</p>
          ) : null}
          {view.phase === "reveal" ? (
            <p className="text-center text-lg">
              {view.players.find((player) => player.id === view.you?.id)?.lastCorrect
                ? "Correct!"
                : "Not this time."}
            </p>
          ) : null}
        </>
      ) : null}

      {view?.phase === "finished" ? (
        <section className="rounded-3xl bg-black/20 p-5">
          <h2 className="text-3xl">Round over</h2>
          <ol className="mt-4 space-y-2">
            {view.players.map((player, index) => (
              <li key={player.id} className="flex justify-between text-lg">
                <span>
                  {index + 1}. {player.nickname}
                </span>
                <span>{player.score}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[#f4efe4]/75">Stay here. The host can start a rematch.</p>
        </section>
      ) : null}
    </main>
  );
}
