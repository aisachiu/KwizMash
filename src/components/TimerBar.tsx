"use client";

export function TimerBar({
  remainingMs,
  totalMs,
}: {
  remainingMs: number;
  totalMs: number;
}) {
  const seconds = Math.ceil(remainingMs / 1000);
  const width = totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between text-sm font-semibold uppercase tracking-wide text-[#f4efe4]/80">
        <span>Time</span>
        <span>{seconds}s</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-black/30">
        <div
          className="h-full rounded-full bg-[#f4c430] transition-[width] duration-200"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
