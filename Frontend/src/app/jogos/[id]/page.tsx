import { Suspense } from "react";
import { GamePage } from "./game-page";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-border" />}>
      <GamePage />
    </Suspense>
  );
}
