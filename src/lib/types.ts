export type Phase = "lobby" | "question" | "reveal" | "finished";

export type Question = {
  prompt: string;
  choices: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
};

export type PlayerAnswer = {
  choice: 0 | 1 | 2 | 3;
  at: number;
};

export type Player = {
  id: string;
  token: string;
  nickname: string;
  score: number;
  answers: Record<string, PlayerAnswer>;
  scored: Record<string, boolean>;
};

export type Room = {
  code: string;
  hostToken: string;
  version: number;
  phase: Phase;
  questionIndex: number;
  phaseStartedAt: number;
  phaseEndsAt: number;
  players: Player[];
  createdAt: number;
};

export type PublicPlayer = {
  id: string;
  nickname: string;
  score: number;
  answered: boolean;
  lastChoice: 0 | 1 | 2 | 3 | null;
  lastCorrect: boolean | null;
};

export type RoomView = {
  code: string;
  phase: Phase;
  questionIndex: number;
  questionCount: number;
  phaseStartedAt: number;
  phaseEndsAt: number;
  serverNow: number;
  prompt: string | null;
  choices: [string, string, string, string] | null;
  correctChoice: 0 | 1 | 2 | 3 | null;
  players: PublicPlayer[];
  you: {
    id: string;
    nickname: string;
    score: number;
    lockedChoice: 0 | 1 | 2 | 3 | null;
  } | null;
};

export type AccountRecord = {
  email: string;
  name: string;
  role: "admin" | "host" | "player";
  authMethods: Array<"google" | "phone" | "demo">;
};

export type GroupRecord = {
  id: string;
  name: string;
  memberEmails: string[];
};

export type AdminSettings = {
  googleEnabled: boolean;
  phoneEnabled: boolean;
  demoAuthEnabled: boolean;
  tapQuizEnabled: boolean;
  accounts: AccountRecord[];
  groups: GroupRecord[];
};
