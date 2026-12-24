import { Suspense } from "react";
import { PlayClient } from "./play-client";

export default function PlayPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<main className="p-8">Loading player screen…</main>}>
      <PlayClient params={params} />
    </Suspense>
  );
}
