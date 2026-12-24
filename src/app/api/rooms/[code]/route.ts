import { normalizeRoomCode } from "@/lib/codes";
import { loadTickedRoom, toRoomView } from "@/lib/game";
import { jsonError, readToken } from "@/lib/http";

export async function GET(request: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  try {
    const { code: raw } = await ctx.params;
    const code = normalizeRoomCode(raw);
    const room = await loadTickedRoom(code);
    const hostToken = readToken(request, "x-kwizmash-host");
    const playerToken = readToken(request, "x-kwizmash-player");
    const host = Boolean(hostToken && hostToken === room.hostToken);
    return Response.json(toRoomView(room, { playerToken, host }));
  } catch (error) {
    return jsonError(error);
  }
}
