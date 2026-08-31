import { notFound } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { getRaffleDetailForOrganizer } from "@/server/modules/raffles/raffle.service";
import { AppError } from "@/server/lib/errors";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { CopyLinkButton } from "@/components/raffle/copy-link-button";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { RAFFLE_STATUS_BADGE_CLASS, RAFFLE_STATUS_LABEL } from "@/components/raffle/raffle-status";
import { NUMBER_STATUS_LABEL } from "@/components/raffle/number-status";
import { RaffleActions } from "./raffle-actions";

export default async function RaffleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();

  let detail;
  try {
    detail = await getRaffleDetailForOrganizer(id, session!.userId);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 403)) {
      notFound();
    }
    throw error;
  }

  const { raffle, prizes, stats } = detail;
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/r/${raffle.slug}`;
  const sold = stats.confirmed + stats.winner;
  const pending = stats.reserved + stats.payment_reported;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{raffle.title}</h1>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${RAFFLE_STATUS_BADGE_CLASS[raffle.status]}`}
            >
              {RAFFLE_STATUS_LABEL[raffle.status]}
            </span>
          </div>
          <p className="mt-1 text-sm text-zinc-500">Sorteo: {formatDateTime(raffle.drawDate)}</p>
        </div>
        <RaffleActions raffleId={raffle.id} status={raffle.status} drawDate={raffle.drawDate.toISOString()} />
      </div>

      {raffle.status !== "draft" && (
        <Card className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase text-zinc-500">Enlace público</p>
            <p className="truncate text-sm">{publicUrl}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <CopyLinkButton url={publicUrl} />
            <LinkButton href={`/r/${raffle.slug}`} variant="ghost" size="sm">
              Ver página
            </LinkButton>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Total" value={raffle.totalNumbers} />
        <Stat label="Vendidos" value={sold} />
        <Stat label="Disponibles" value={stats.available} />
        <Stat label="Por confirmar" value={pending} />
      </div>

      <div className="flex justify-end">
        <LinkButton href={`/dashboard/raffles/${raffle.id}/numbers`} variant="outline" size="sm">
          Gestionar números y pagos →
        </LinkButton>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold">Premios</h2>
        <ul className="mt-3 space-y-2">
          {prizes.map((prize) => (
            <li key={prize.id} className="flex items-center justify-between text-sm">
              <span>{prize.title}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-6">
        <h2 className="font-semibold">Configuración</h2>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <Info
            label="Precio por número"
            value={formatCurrency(raffle.numberPrice.toString(), raffle.currency)}
          />
          <Info label="Cantidad de números" value={String(raffle.totalNumbers)} />
          <Info label="Vencimiento de reserva" value={`${raffle.reservationTtlMinutes} minutos`} />
          <Info label="Instrucciones de pago" value={raffle.paymentInstructions} />
        </dl>
      </Card>

      <p className="text-xs text-zinc-400">
        Estados de número: {Object.values(NUMBER_STATUS_LABEL).join(" · ")}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-zinc-500">{label}</p>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-zinc-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
