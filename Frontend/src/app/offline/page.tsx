import { WifiOff } from "lucide-react";

export default function Offline() {
  return (
    <div className="flex flex-col items-center gap-3 pt-20 text-muted">
      <WifiOff className="size-12" />
      <p>Sem conexão</p>
    </div>
  );
}
