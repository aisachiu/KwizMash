import { Suspense } from "react";
import { HostClient } from "./host-client";

export default function HostPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<main className="p-8">Loading host screen…</main>}>
      <HostClient params={params} />
    </Suspense>
  );
}
