"use client";

const STYLES = [
  { bg: "bg-[#e21b3c]", shape: "▲", label: "A" },
  { bg: "bg-[#1368ce]", shape: "◆", label: "B" },
  { bg: "bg-[#d89e00]", shape: "●", label: "C" },
  { bg: "bg-[#26890c]", shape: "■", label: "D" },
];

export function AnswerPad({
  choices,
  lockedChoice,
  correctChoice,
  disabled,
  onPick,
}: {
  choices: [string, string, string, string];
  lockedChoice: 0 | 1 | 2 | 3 | null;
  correctChoice: 0 | 1 | 2 | 3 | null;
  disabled?: boolean;
  onPick: (choice: 0 | 1 | 2 | 3) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {choices.map((choice, index) => {
        const style = STYLES[index];
        const picked = lockedChoice === index;
        const reveal = correctChoice !== null;
        const correct = correctChoice === index;
        return (
          <button
            key={choice}
            type="button"
            disabled={disabled || lockedChoice !== null}
            onClick={() => onPick(index as 0 | 1 | 2 | 3)}
            className={`${style.bg} min-h-24 rounded-2xl px-4 py-5 text-left text-xl font-bold text-white shadow-md transition enabled:active:scale-[0.99] disabled:opacity-90 ${
              reveal && !correct ? "opacity-40" : ""
            } ${picked ? "ring-4 ring-white" : ""}`}
          >
            <span className="mr-3 text-2xl" aria-hidden>
              {style.shape}
            </span>
            {choice}
          </button>
        );
      })}
    </div>
  );
}
