import { normalizeRoomCode } from "@/lib/codes";
import { mutateRoom, rematchRoom, requireHost, toRoomView } from "@/lib/game";
import { jsonError, readToken } from "@/lib/http";

export async function POST(request: Request, ctx: RouteContext<"/api/rooms/[code]/rematch">) {
  try {
    const { code: raw } = await ctx.params;
    const code = normalizeRoomCode(raw);
    const hostToken = readToken(request, "x-kwizmash-host");
    const room = await mutateRoom(code, (current) => {
      requireHost(current, hostToken);
      rematchRoom(current);
    });
    return Response.json(toRoomView(room, { host: true }));
  } catch (error) {
    return jsonError(error);
  }
}
