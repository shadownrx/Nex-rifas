"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";

export function RaffleActions({
  raffleId,
  status,
  drawDate,
}: {
  raffleId: string;
  status: string;
  drawDate: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drawDue, setDrawDue] = useState(false);

  useEffect(() => {
    const target = new Date(drawDate).getTime();
    const check = () => setDrawDue(Date.now() >= target);
    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, [drawDate]);

  async function run(action: string, url: string) {
    setLoading(action);
    setError(null);
    try {
      await api.post(url);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Ocurrió un error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "draft" && (
          <Button
            size="sm"
            disabled={loading !== null}
            onClick={() => run("publish", `/api/raffles/${raffleId}/publish`)}
          >
            {loading === "publish" ? "Publicando..." : "Publicar rifa"}
          </Button>
        )}
        {status === "published" && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading !== null}
            onClick={() => run("close", `/api/raffles/${raffleId}/close`)}
          >
            {loading === "close" ? "Cerrando..." : "Cerrar ventas"}
          </Button>
        )}
        {(status === "published" || status === "closed") && (
          <Button
            size="sm"
            variant="danger"
            disabled={loading !== null || !drawDue}
            title={!drawDue ? "Todavía no llegó la fecha del sorteo" : undefined}
            onClick={() => run("draw", `/api/raffles/${raffleId}/draw`)}
          >
            {loading === "draw" ? "Sorteando..." : "Realizar sorteo"}
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
