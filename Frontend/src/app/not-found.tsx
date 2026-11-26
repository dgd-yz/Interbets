import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 pt-16 text-center">
      <SearchX className="size-12 text-muted" />
      <p className="text-muted">Página não encontrada</p>
      <Link href="/" className="font-semibold text-primary">
        Voltar ao início
      </Link>
    </div>
  );
}
