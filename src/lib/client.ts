import type { RoomView } from "@/lib/types";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export function hostHeaders(token: string) {
  return { "x-kwizmash-host": token };
}

export function playerHeaders(token: string) {
  return { "x-kwizmash-player": token };
}

export function remainingMs(view: RoomView, skewMs: number, nowMs: number) {
  return Math.max(0, view.phaseEndsAt - (nowMs + skewMs));
}
