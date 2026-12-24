import { connection } from "next/server";
import { storageMode } from "@/lib/store";

export async function GET() {
  await connection();
  return Response.json({ ok: true, storageMode: storageMode() });
}
