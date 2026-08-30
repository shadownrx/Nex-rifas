import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicDrawData } from "@/server/modules/draws/draw.service";
import { NotFoundError } from "@/server/lib/errors";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";

export default async function DrawVerificationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let data;
  try {
    data = await getPublicDrawData(slug);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <Link href={`/r/${slug}`} className="text-sm text-indigo-600 hover:underline">
        ← Volver a la rifa
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Sorteo verificable</h1>
      <p className="mt-1 text-sm text-zinc-500">{data.title}</p>

      <Card className="mt-6 space-y-3 p-5">
        <Row
          label="Compromiso (hash publicado antes del sorteo)"
          value={data.commitmentHash ?? "—"}
          mono
        />
        <Row label="Fecha de sorteo" value={formatDateTime(data.drawDate)} />
        <Row label="Estado" value={data.status} />
        {data.seed ? (
          <Row label="Semilla revelada" value={data.seed} mono />
        ) : (
          <p className="text-sm text-zinc-500">
            La semilla se revela públicamente recién cuando se ejecuta el sorteo.
          </p>
        )}
        <Row label="Algoritmo" value={data.algorithmVersion} />
      </Card>

      {data.draws.length > 0 && (
        <div className="mt-6 space-y-3">
          <h2 className="font-semibold">Resultados</h2>
          {data.draws.map((draw, i) => (
            <Card key={i} className="space-y-2 p-5">
              <p className="font-medium">{draw.prize?.title ?? "Premio"}</p>
              <p className="text-2xl font-bold text-indigo-600">
                #{draw.winningNumber} <span className="text-base font-normal text-zinc-500">— {draw.winnerName}</span>
              </p>
              <Row label="Números elegibles considerados" value={String((draw.eligibleNumbersSnapshot as number[]).length)} />
              <Row label="Ejecutado" value={formatDateTime(draw.executedAt)} />
            </Card>
          ))}
        </div>
      )}

      <Card className="mt-6 space-y-2 p-5 text-sm text-zinc-600 dark:text-zinc-400">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">¿Cómo se verifica?</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Antes del sorteo se publicó <code>compromiso = SHA-256(semilla : id_rifa)</code>, sin
            revelar la semilla.
          </li>
          <li>
            Al ejecutar el sorteo se revela la semilla: cualquiera puede recalcular ese hash y
            comprobar que coincide con el compromiso publicado desde antes.
          </li>
          <li>
            El ganador surge de un Fisher-Yates determinista sobre los números confirmados,
            usando HMAC-SHA256(semilla, id_rifa:números) como fuente de aleatoriedad — 100%
            reproducible con los mismos datos.
          </li>
        </ol>
      </Card>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-zinc-500">{label}</dt>
      <dd className={`mt-0.5 break-all text-sm ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}
