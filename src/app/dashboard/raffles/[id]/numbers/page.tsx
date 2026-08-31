import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { getOwnedRaffle } from "@/server/modules/raffles/raffle.service";
import { listNumbers } from "@/server/modules/numbers/number.service";
import { AppError } from "@/server/lib/errors";
import { Card } from "@/components/ui/card";
import { cn, formatDateTime } from "@/lib/utils";
import { NUMBER_STATUS_BADGE_CLASS, NUMBER_STATUS_LABEL } from "@/components/raffle/number-status";
import type { NumberStatus } from "@/generated/prisma/client";
import { NumberRowActions } from "./number-row-actions";

const TABS: { value: NumberStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "payment_reported", label: "Pago informado" },
  { value: "reserved", label: "Reservados" },
  { value: "confirmed", label: "Vendidos" },
  { value: "available", label: "Disponibles" },
  { value: "winner", label: "Ganadores" },
];

export default async function RaffleNumbersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { id } = await params;
  const { status } = await searchParams;
  const session = await getSession();

  let raffle;
  try {
    raffle = await getOwnedRaffle(id, session!.userId);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 403)) {
      notFound();
    }
    throw error;
  }

  const activeTab = (TABS.find((t) => t.value === status)?.value ?? "all") as
    | NumberStatus
    | "all";
  const numbers = await listNumbers(id, activeTab === "all" ? undefined : activeTab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Números — {raffle.title}</h1>
        <p className="text-sm text-zinc-500">Confirmá los pagos informados por los participantes.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/dashboard/raffles/${id}/numbers${tab.value === "all" ? "" : `?status=${tab.value}`}`}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium",
              activeTab === tab.value
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {numbers.length === 0 ? (
        <Card className="p-10 text-center text-zinc-500">No hay números en este estado.</Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-800/50">
              <tr>
                <th className="px-4 py-2">Número</th>
                <th className="px-4 py-2">Estado</th>
                <th className="px-4 py-2">Participante</th>
                <th className="px-4 py-2">Teléfono</th>
                <th className="px-4 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {numbers.map((n) => (
                <tr key={n.id}>
                  <td className="px-4 py-2 font-mono">{n.number}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${NUMBER_STATUS_BADGE_CLASS[n.status]}`}
                    >
                      {NUMBER_STATUS_LABEL[n.status]}
                    </span>
                  </td>
                  <td className="px-4 py-2">{n.participant?.name ?? "—"}</td>
                  <td className="px-4 py-2">{n.participant?.phone ?? "—"}</td>
                  <td className="px-4 py-2 text-right">
                    {(n.status === "reserved" || n.status === "payment_reported") && (
                      <NumberRowActions raffleId={id} number={n.number} />
                    )}
                    {n.status === "reserved" && n.reservationExpiresAt && (
                      <p className="mt-1 text-right text-xs text-zinc-400">
                        Vence {formatDateTime(n.reservationExpiresAt)}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
