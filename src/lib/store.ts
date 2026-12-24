import { Redis } from "@upstash/redis";
import { getCache } from "@vercel/functions";
import { DEFAULT_ADMIN_SETTINGS } from "@/lib/admin-defaults";
import type { AdminSettings, Room } from "@/lib/types";

const ROOM_TTL_SECONDS = 6 * 60 * 60;
const ADMIN_KEY = "admin:settings";

type MemoryEntry = { value: unknown; expiresAt: number };

const memory = new Map<string, MemoryEntry>();
const locks = new Map<string, Promise<void>>();

function redisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function memoryGet<T>(key: string): T | undefined {
  const entry = memory.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    memory.delete(key);
    return undefined;
  }
  return entry.value as T;
}

function memorySet(key: string, value: unknown, ttlSeconds: number) {
  memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

async function cacheGet<T>(key: string): Promise<T | undefined> {
  try {
    const value = await getCache().get(key);
    return (value as T | undefined) ?? undefined;
  } catch {
    return undefined;
  }
}

async function cacheSet(key: string, value: unknown, ttlSeconds: number) {
  try {
    await getCache().set(key, value, { ttl: ttlSeconds, name: "kwizmash" });
    return true;
  } catch {
    return false;
  }
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  const redis = redisClient();
  if (redis) {
    const value = await redis.get<T>(key);
    return value ?? undefined;
  }
  if (process.env.VERCEL) {
    const cached = await cacheGet<T>(key);
    if (cached !== undefined) return cached;
  }
  return memoryGet<T>(key);
}

export async function kvSet(key: string, value: unknown, ttlSeconds = ROOM_TTL_SECONDS) {
  const redis = redisClient();
  if (redis) {
    await redis.set(key, value, { ex: ttlSeconds });
    return;
  }
  if (process.env.VERCEL) {
    const stored = await cacheSet(key, value, ttlSeconds);
    if (stored) {
      memorySet(key, value, ttlSeconds);
      return;
    }
  }
  memorySet(key, value, ttlSeconds);
}

export function roomKey(code: string) {
  return `room:${code}`;
}

export async function getRoom(code: string): Promise<Room | undefined> {
  return kvGet<Room>(roomKey(code));
}

export async function saveRoom(room: Room) {
  await kvSet(roomKey(room.code), room);
}

export async function withRoomLock<T>(code: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(code) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = previous.then(() => current);
  locks.set(code, queued);
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(code) === queued) locks.delete(code);
  }
}

export async function getAdminSettings(): Promise<AdminSettings> {
  const stored = await kvGet<AdminSettings>(ADMIN_KEY);
  return stored ?? structuredClone(DEFAULT_ADMIN_SETTINGS);
}

export async function saveAdminSettings(settings: AdminSettings) {
  await kvSet(ADMIN_KEY, settings, 30 * 24 * 60 * 60);
}

export function storageMode(): "redis" | "runtime-cache" | "memory" {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return "redis";
  }
  if (process.env.VERCEL) return "runtime-cache";
  return "memory";
}
