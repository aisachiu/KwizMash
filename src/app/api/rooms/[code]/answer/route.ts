import { normalizeRoomCode } from "@/lib/codes";
import { lockAnswer, mutateRoom, toRoomView } from "@/lib/game";
import { jsonError, readToken } from "@/lib/http";

export async function POST(request: Request, ctx: RouteContext<"/api/rooms/[code]/answer">) {
  try {
    const { code: raw } = await ctx.params;
    const code = normalizeRoomCode(raw);
    const playerToken = readToken(request, "x-kwizmash-player");
    if (!playerToken) {
      return Response.json({ error: "Player token required" }, { status: 403 });
    }
    const body = (await request.json()) as { choice?: number };
    const room = await mutateRoom(code, (current) => {
      lockAnswer(current, playerToken, Number(body.choice));
    });
    return Response.json(toRoomView(room, { playerToken }));
  } catch (error) {
    return jsonError(error);
  }
}
