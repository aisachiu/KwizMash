import { createRoom } from "@/lib/game";
import { jsonError } from "@/lib/http";
import { getAdminSettings } from "@/lib/store";

export async function POST() {
  try {
    const settings = await getAdminSettings();
    if (!settings.tapQuizEnabled) {
      return Response.json({ error: "Tap Quiz is turned off" }, { status: 403 });
    }
    const room = await createRoom();
    return Response.json({ code: room.code, hostToken: room.hostToken });
  } catch (error) {
    return jsonError(error);
  }
}
