import { connection } from "next/server";
import { authCapabilities } from "@/auth";
import { getAdminSettings } from "@/lib/store";

export async function GET() {
  await connection();
  const settings = await getAdminSettings();
  const capabilities = authCapabilities();
  return Response.json({
    googleConfigured: capabilities.googleConfigured,
    googleEnabled: settings.googleEnabled,
    phoneEnabled: settings.phoneEnabled,
    demoAuthEnabled: settings.demoAuthEnabled,
  });
}
