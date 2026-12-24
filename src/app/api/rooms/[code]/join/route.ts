import { normalizeRoomCode } from "@/lib/codes";
import { addPlayer, mutateRoom, toRoomView } from "@/lib/game";
import { jsonError } from "@/lib/http";

export async function POST(request: Request, ctx: RouteContext<"/api/rooms/[code]/join">) {
  try {
    const { code: raw } = await ctx.params;
    const code = normalizeRoomCode(raw);
    const body = (await request.json()) as { nickname?: string };
    let playerToken = "";
    const room = await mutateRoom(code, (current) => {
      const player = addPlayer(current, body.nickname ?? "");
      playerToken = player.token;
    });
    return Response.json({
      playerToken,
      view: toRoomView(room, { playerToken }),
    });
  } catch (error) {
    return jsonError(error);
  }
}
