"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 pt-16 text-center">
      <TriangleAlert className="size-12 text-muted" />
      <p className="text-muted">Algo deu errado</p>
      <Button onClick={reset}>
        <RotateCcw className="size-5" /> Tentar de novo
      </Button>
    </div>
  );
}
