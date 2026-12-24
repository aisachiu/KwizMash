import { makeRoomCode, makeToken } from "@/lib/codes";
import { QUESTION_MS, REVEAL_MS, TAP_QUIZ_QUESTIONS } from "@/lib/questions";
import { getRoom, saveRoom, withRoomLock } from "@/lib/store";
import type { Player, PublicPlayer, Room, RoomView } from "@/lib/types";

function currentQuestion(room: Room) {
  return TAP_QUIZ_QUESTIONS[room.questionIndex] ?? null;
}

function scoreForAnswer(correct: boolean, answeredAt: number, startedAt: number) {
  if (!correct) return 0;
  const elapsed = Math.max(0, answeredAt - startedAt);
  const remainingRatio = Math.max(0, 1 - elapsed / QUESTION_MS);
  return 1000 + Math.round(500 * remainingRatio);
}

function allPlayersAnswered(room: Room) {
  if (room.players.length === 0) return false;
  const key = String(room.questionIndex);
  return room.players.every((player) => Boolean(player.answers[key]));
}

function applyRevealScores(room: Room) {
  const question = currentQuestion(room);
  if (!question) return;
  const key = String(room.questionIndex);
  for (const player of room.players) {
    const answer = player.answers[key];
    if (!answer) continue;
    if (player.scored[key]) continue;
    player.score += scoreForAnswer(answer.choice === question.answer, answer.at, room.phaseStartedAt);
    player.scored[key] = true;
  }
}

function startQuestion(room: Room, now: number) {
  room.phase = "question";
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + QUESTION_MS;
}

function startReveal(room: Room, now: number) {
  applyRevealScores(room);
  room.phase = "reveal";
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + REVEAL_MS;
}

export function tickRoom(room: Room, now = Date.now()): Room {
  for (let step = 0; step < 8; step += 1) {
    const before = `${room.phase}:${room.questionIndex}:${room.phaseEndsAt}`;
    if (room.phase === "question") {
      if (now >= room.phaseEndsAt || allPlayersAnswered(room)) {
        startReveal(room, now);
      }
    } else if (room.phase === "reveal" && now >= room.phaseEndsAt) {
      if (room.questionIndex + 1 >= TAP_QUIZ_QUESTIONS.length) {
        room.phase = "finished";
        room.phaseStartedAt = now;
        room.phaseEndsAt = now;
      } else {
        room.questionIndex += 1;
        startQuestion(room, now);
      }
    }
    const after = `${room.phase}:${room.questionIndex}:${room.phaseEndsAt}`;
    if (before === after) break;
  }
  return room;
}

export async function createRoom(): Promise<Room> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = makeRoomCode();
    const existing = await getRoom(code);
    if (existing) continue;
    const room: Room = {
      code,
      hostToken: makeToken(),
      version: 1,
      phase: "lobby",
      questionIndex: 0,
      phaseStartedAt: Date.now(),
      phaseEndsAt: Date.now(),
      players: [],
      createdAt: Date.now(),
    };
    await saveRoom(room);
    return room;
  }
  throw new Error("Could not allocate a room code");
}

export async function mutateRoom(
  code: string,
  mutator: (room: Room) => void | Promise<void>,
): Promise<Room> {
  return withRoomLock(code, async () => {
    const room = await getRoom(code);
    if (!room) {
      throw Object.assign(new Error("Room not found"), { status: 404 });
    }
    tickRoom(room);
    await mutator(room);
    tickRoom(room);
    room.version += 1;
    await saveRoom(room);
    return room;
  });
}

export async function loadTickedRoom(code: string): Promise<Room> {
  return mutateRoom(code, () => undefined);
}

export function addPlayer(room: Room, nickname: string): Player {
  const trimmed = nickname.trim().slice(0, 16);
  if (!trimmed) {
    throw Object.assign(new Error("Nickname is required"), { status: 400 });
  }
  if (room.phase !== "lobby" && room.phase !== "finished") {
    throw Object.assign(new Error("This round already started"), { status: 409 });
  }
  if (room.players.length >= 12) {
    throw Object.assign(new Error("This room is full"), { status: 409 });
  }
  const taken = room.players.some(
    (player) => player.nickname.toLowerCase() === trimmed.toLowerCase(),
  );
  if (taken) {
    throw Object.assign(new Error("That nickname is taken"), { status: 409 });
  }
  const player: Player = {
    id: makeToken(),
    token: makeToken(),
    nickname: trimmed,
    score: 0,
    answers: {},
    scored: {},
  };
  room.players.push(player);
  return player;
}

export function startRound(room: Room) {
  if (room.players.length === 0) {
    throw Object.assign(new Error("Need at least one player"), { status: 400 });
  }
  if (room.phase !== "lobby" && room.phase !== "finished") {
    throw Object.assign(new Error("Round already in progress"), { status: 409 });
  }
  room.questionIndex = 0;
  for (const player of room.players) {
    player.answers = {};
    player.score = 0;
    player.scored = {};
  }
  startQuestion(room, Date.now());
}

export function rematchRoom(room: Room) {
  room.phase = "lobby";
  room.questionIndex = 0;
  room.phaseStartedAt = Date.now();
  room.phaseEndsAt = Date.now();
  for (const player of room.players) {
    player.answers = {};
    player.score = 0;
    player.scored = {};
  }
}

export function lockAnswer(room: Room, playerToken: string, choice: number) {
  if (room.phase !== "question") {
    throw Object.assign(new Error("Answers are locked"), { status: 409 });
  }
  if (choice < 0 || choice > 3 || !Number.isInteger(choice)) {
    throw Object.assign(new Error("Pick one of the four answers"), { status: 400 });
  }
  const player = room.players.find((entry) => entry.token === playerToken);
  if (!player) {
    throw Object.assign(new Error("Player not in this room"), { status: 403 });
  }
  const key = String(room.questionIndex);
  if (player.answers[key]) {
    return player;
  }
  player.answers[key] = { choice: choice as 0 | 1 | 2 | 3, at: Date.now() };
  return player;
}

function publicPlayers(room: Room, revealAnswers: boolean): PublicPlayer[] {
  const question = currentQuestion(room);
  const key = String(room.questionIndex);
  return room.players
    .map((player) => {
      const answer = player.answers[key];
      return {
        id: player.id,
        nickname: player.nickname,
        score: player.score,
        answered: Boolean(answer),
        lastChoice: revealAnswers && answer ? answer.choice : null,
        lastCorrect:
          revealAnswers && answer && question ? answer.choice === question.answer : null,
      };
    })
    .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
}

export function toRoomView(
  room: Room,
  options: { playerToken?: string | null; host?: boolean } = {},
): RoomView {
  const question = currentQuestion(room);
  const showQuestion = room.phase === "question" || room.phase === "reveal" || room.phase === "finished";
  const reveal = room.phase === "reveal" || room.phase === "finished";
  const player = options.playerToken
    ? room.players.find((entry) => entry.token === options.playerToken)
    : undefined;
  const locked = player?.answers[String(room.questionIndex)]?.choice ?? null;

  return {
    code: room.code,
    phase: room.phase,
    questionIndex: room.questionIndex,
    questionCount: TAP_QUIZ_QUESTIONS.length,
    phaseStartedAt: room.phaseStartedAt,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
    prompt: showQuestion && question ? question.prompt : null,
    choices:
      room.phase === "question" || reveal
        ? question?.choices ?? null
        : null,
    correctChoice: reveal && question ? question.answer : null,
    players: publicPlayers(room, reveal),
    you: player
      ? {
          id: player.id,
          nickname: player.nickname,
          score: player.score,
          lockedChoice: locked,
        }
      : null,
  };
}

export function requireHost(room: Room, hostToken: string | null) {
  if (!hostToken || hostToken !== room.hostToken) {
    throw Object.assign(new Error("Host token required"), { status: 403 });
  }
}
