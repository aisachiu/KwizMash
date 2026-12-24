import type { Question } from "@/lib/types";

export const TAP_QUIZ_QUESTIONS: Question[] = [
  {
    prompt: "How many legs does a spider have?",
    choices: ["6", "8", "10", "4"],
    answer: 1,
  },
  {
    prompt: "Which planet is known as the Red Planet?",
    choices: ["Venus", "Mars", "Jupiter", "Mercury"],
    answer: 1,
  },
  {
    prompt: "What do honey bees make?",
    choices: ["Milk", "Honey", "Bread", "Silk"],
    answer: 1,
  },
  {
    prompt: "How many sides does a triangle have?",
    choices: ["2", "3", "4", "5"],
    answer: 1,
  },
  {
    prompt: "Which animal says “moo”?",
    choices: ["Dog", "Cat", "Cow", "Duck"],
    answer: 2,
  },
];

export const QUESTION_MS = 12_000;
export const REVEAL_MS = 4_000;
