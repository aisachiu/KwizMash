"use client";

import { use, useEffect, useState } from "react";
import QRCode from "qrcode";
import { AnswerPad } from "@/components/AnswerPad";
import { TimerBar } from "@/components/TimerBar";
import { api, hostHeaders, remainingMs } from "@/lib/client";
import { QUESTION_MS, REVEAL_MS } from "@/lib/questions";
import type { RoomView } from "@/lib/types";

export function HostClient({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = use(params);
  const code = raw.toUpperCase();
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [skew, setSkew] = useState(0);

  useEffect(() => {
    const token = sessionStorage.getItem(`kwizmash-host-${code}`);
    queueMicrotask(() => setHostToken(token));
  }, [code]);

  useEffect(() => {
    const joinUrl = `${window.location.origin}/join?code=${code}`;
    QRCode.toDataURL(joinUrl, { margin: 1, width: 280 }).then(setQr).catch(() => undefined);
  }, [code]);

  useEffect(() => {
    if (!hostToken) return;
    let cancelled = false;
    async function poll() {
      try {
        const next = await api<RoomView>(`/api/rooms/${code}`, {
          headers: hostHeaders(hostToken!),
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
  }, [code, hostToken]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);

  const left = view ? remainingMs(view, skew, now || view.serverNow) : 0;

  async function start() {
    if (!hostToken) return;
    const next = await api<RoomView>(`/api/rooms/${code}/start`, {
      method: "POST",
      headers: hostHeaders(hostToken),
    });
    setView(next);
  }

  async function rematch() {
    if (!hostToken) return;
    const next = await api<RoomView>(`/api/rooms/${code}/rematch`, {
      method: "POST",
      headers: hostHeaders(hostToken),
    });
    setView(next);
  }

  if (!hostToken) {
    return (
      <main className="mx-auto max-w-xl px-5 py-12">
        <h1 className="text-3xl">Host screen missing</h1>
        <p className="mt-3">Open Host Tap Quiz from the home page on this browser.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col gap-6 px-5 py-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f4c430]">
            Room code
          </p>
          <h1 className="text-7xl tracking-[0.2em]">{code}</h1>
          <p className="mt-2 text-[#f4efe4]/75">Scan the QR or type the code, then pick a nickname.</p>
        </div>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR code to join room ${code}`} className="rounded-2xl bg-white p-2" />
        ) : null}
      </div>

      {error ? <p className="text-[#ffb4b4]">{error}</p> : null}

      {view?.phase === "lobby" ? (
        <section className="rounded-3xl bg-black/20 p-5">
          <h2 className="text-2xl">Players</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {view.players.length === 0 ? <li>Waiting for phones…</li> : null}
            {view.players.map((player) => (
              <li key={player.id} className="rounded-full bg-[#f4c430] px-3 py-1 font-bold text-[#12352c]">
                {player.nickname}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={start}
            disabled={!view.players.length}
            className="mt-5 rounded-2xl bg-[#f4c430] px-5 py-3 font-bold text-[#12352c] disabled:opacity-50"
          >
            Start Tap Quiz
          </button>
        </section>
      ) : null}

      {view && (view.phase === "question" || view.phase === "reveal") ? (
        <section className="rounded-3xl bg-black/20 p-5">
          <p className="text-sm uppercase tracking-wide text-[#f4efe4]/70">
            Question {view.questionIndex + 1} of {view.questionCount}
          </p>
          <h2 className="mt-2 text-4xl">{view.prompt}</h2>
          <div className="mt-4">
            <TimerBar
              remainingMs={left}
              totalMs={view.phase === "question" ? QUESTION_MS : REVEAL_MS}
            />
          </div>
          {view.choices ? (
            <div className="mt-5">
              <AnswerPad
                choices={view.choices}
                lockedChoice={null}
                correctChoice={view.correctChoice}
                disabled
                onPick={() => undefined}
              />
            </div>
          ) : null}
          <p className="mt-4">
            {view.players.filter((player) => player.answered).length} of {view.players.length} locked
            in
          </p>
        </section>
      ) : null}

      {view?.phase === "finished" ? (
        <section className="rounded-3xl bg-black/20 p-5">
          <h2 className="text-3xl">Scores</h2>
          <ol className="mt-4 space-y-2">
            {view.players.map((player, index) => (
              <li key={player.id} className="flex justify-between text-xl">
                <span>
                  {index + 1}. {player.nickname}
                </span>
                <span>{player.score}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={rematch}
            className="mt-5 rounded-2xl bg-[#f4c430] px-5 py-3 font-bold text-[#12352c]"
          >
            Rematch in this room
          </button>
        </section>
      ) : null}

      {view && view.phase !== "lobby" && view.phase !== "finished" ? (
        <ol className="grid gap-2 sm:grid-cols-2">
          {view.players.map((player) => (
            <li key={player.id} className="flex justify-between rounded-2xl bg-black/20 px-4 py-3">
              <span>
                {player.nickname}
                {player.answered ? " · locked" : ""}
              </span>
              <span>{player.score}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </main>
  );
}
