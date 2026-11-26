import { Suspense } from "react";
import { TeamEditor } from "./team-editor";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-border" />}>
      <TeamEditor />
    </Suspense>
  );
}
