"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";

export function NumberRowActions({ raffleId, number }: { raffleId: string; number: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"confirm" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: "confirm" | "reject") {
    setLoading(action);
    setError(null);
    try {
      await api.post(`/api/raffles/${raffleId}/numbers/${number}/${action}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Ocurrió un error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {error && <span className="text-xs text-rose-600">{error}</span>}
      <Button size="sm" variant="outline" disabled={loading !== null} onClick={() => run("reject")}>
        {loading === "reject" ? "..." : "Liberar"}
      </Button>
      <Button size="sm" disabled={loading !== null} onClick={() => run("confirm")}>
        {loading === "confirm" ? "..." : "Confirmar pago"}
      </Button>
    </div>
  );
}
