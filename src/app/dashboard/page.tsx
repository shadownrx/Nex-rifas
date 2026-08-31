import { getSession } from "@/server/auth/session";
import { listOrganizerRaffles } from "@/server/modules/raffles/raffle.service";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { RAFFLE_STATUS_BADGE_CLASS, RAFFLE_STATUS_LABEL } from "@/components/raffle/raffle-status";

export default async function DashboardPage() {
  const session = await getSession();
  const raffles = await listOrganizerRaffles(session!.userId);

  const active = raffles.filter((r) => r.status === "published").length;
  const finished = raffles.filter((r) => r.status === "drawn").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Mis rifas</h1>
          <p className="text-sm text-zinc-500">Gestioná tus rifas, números y sorteos.</p>
        </div>
        <LinkButton href="/dashboard/raffles/new">+ Nueva rifa</LinkButton>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Rifas creadas" value={raffles.length} />
        <StatCard label="Activas" value={active} />
        <StatCard label="Finalizadas" value={finished} />
      </div>

      {raffles.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-zinc-500">Todavía no creaste ninguna rifa.</p>
          <LinkButton href="/dashboard/raffles/new" className="mt-4 inline-flex">
            Crear mi primera rifa
          </LinkButton>
        </Card>
      ) : (
        <div className="space-y-3">
          {raffles.map((raffle) => (
            <Card key={raffle.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-semibold">{raffle.title}</h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${RAFFLE_STATUS_BADGE_CLASS[raffle.status]}`}
                  >
                    {RAFFLE_STATUS_LABEL[raffle.status]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-500">
                  {raffle.totalNumbers} números ·{" "}
                  {formatCurrency(raffle.numberPrice.toString(), raffle.currency)}{" "}
                  c/u · Sorteo: {formatDateTime(raffle.drawDate)}
                </p>
              </div>
              <LinkButton href={`/dashboard/raffles/${raffle.id}`} variant="outline" size="sm">
                Administrar
              </LinkButton>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-zinc-500">{label}</p>
    </Card>
  );
}
