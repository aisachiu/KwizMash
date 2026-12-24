import { auth, authCapabilities } from "@/auth";
import { jsonError } from "@/lib/http";
import { getAdminSettings, saveAdminSettings, storageMode } from "@/lib/store";
import type { AdminSettings } from "@/lib/types";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.email) {
    throw Object.assign(new Error("Sign in required"), { status: 401 });
  }
  if (session.user.role !== "admin") {
    throw Object.assign(new Error("Super admin only"), { status: 403 });
  }
  return session;
}

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getAdminSettings();
    return Response.json({
      settings,
      capabilities: authCapabilities(),
      storageMode: storageMode(),
      unfinished: [
        "Super admin role rules are still open; this stub treats SUPER_ADMIN_EMAILS as the only admin list.",
        "Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
        "Phone sign-in needs an SMS provider; the toggle is stored but no messages are sent.",
        "Account allowlisting is a thin list, not a full identity directory.",
        "Groups are named buckets only; they do not yet gate rooms.",
      ],
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
    const body = (await request.json()) as Partial<AdminSettings>;
    const current = await getAdminSettings();
    const next: AdminSettings = {
      googleEnabled: body.googleEnabled ?? current.googleEnabled,
      phoneEnabled: body.phoneEnabled ?? current.phoneEnabled,
      demoAuthEnabled: body.demoAuthEnabled ?? current.demoAuthEnabled,
      tapQuizEnabled: body.tapQuizEnabled ?? current.tapQuizEnabled,
      accounts: Array.isArray(body.accounts) ? body.accounts : current.accounts,
      groups: Array.isArray(body.groups) ? body.groups : current.groups,
    };
    await saveAdminSettings(next);
    return Response.json({ settings: next });
  } catch (error) {
    return jsonError(error);
  }
}
