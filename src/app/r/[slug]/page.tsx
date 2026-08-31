import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicRaffleBySlug } from "@/server/modules/raffles/raffle.service";
import { getPublicNumbersGrid } from "@/server/modules/numbers/number.service";
import { NotFoundError } from "@/server/lib/errors";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Countdown } from "@/components/raffle/countdown";
import { ShareButtons } from "@/components/raffle/share-buttons";
import { PublicRaffleInteractive } from "@/components/raffle/public-raffle-interactive";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { PublicRaffleData } from "@/types/raffle";

async function loadRaffle(slug: string): Promise<PublicRaffleData> {
  try {
    const raffle = await getPublicRaffleBySlug(slug);
    const numbers = await getPublicNumbersGrid(raffle.id);
    return {
      id: raffle.id,
      slug: raffle.slug,
      title: raffle.title,
      description: raffle.description,
      coverImageUrl: raffle.coverImageUrl,
      totalNumbers: raffle.totalNumbers,
      numberPrice: Number(raffle.numberPrice),
      currency: raffle.currency,
      drawDate: raffle.drawDate.toISOString(),
      status: raffle.status,
      contactInfo: raffle.contactInfo as PublicRaffleData["contactInfo"],
      paymentInstructions: raffle.paymentInstructions,
      reservationTtlMinutes: raffle.reservationTtlMinutes,
      drawCommitmentHash: raffle.drawCommitmentHash,
      prizes: raffle.prizes.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        imageUrl: p.imageUrl,
      })),
      numbers,
    };
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const raffle = await getPublicRaffleBySlug(slug);
    return {
      title: raffle.title,
      description: raffle.description.slice(0, 160),
      openGraph: {
        title: raffle.title,
        description: raffle.description.slice(0, 160),
        images: raffle.coverImageUrl ? [raffle.coverImageUrl] : undefined,
      },
    };
  } catch {
    return {};
  }
}

export default async function PublicRafflePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const raffle = await loadRaffle(slug);
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/r/${raffle.slug}`;

  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-gradient-to-br from-indigo-600 to-violet-700 px-6 py-8 text-white sm:px-10">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-wide opacity-80">NEX RIFAS</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{raffle.title}</h1>
          <p className="mt-2 whitespace-pre-wrap text-sm opacity-90">{raffle.description}</p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div>
              <p className="text-xs opacity-80">Sorteo</p>
              <p className="text-sm font-medium">{formatDateTime(raffle.drawDate)}</p>
            </div>
            <Countdown target={raffle.drawDate} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-lg font-bold">
              {formatCurrency(raffle.numberPrice, raffle.currency)}{" "}
              <span className="text-sm font-normal opacity-80">por número</span>
            </p>
            <ShareButtons url={publicUrl} title={raffle.title} />
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 sm:px-10">
        {raffle.prizes.length > 0 && (
          <div className="mb-8">
            <h2 className="mb-3 text-lg font-semibold">Premios</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {raffle.prizes.map((prize) => (
                <Card key={prize.id} className="p-4">
                  <p className="font-medium">{prize.title}</p>
                  {prize.description && (
                    <p className="mt-1 text-sm text-zinc-500">{prize.description}</p>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        <h2 className="mb-3 text-lg font-semibold">Elegí tus números</h2>
        <PublicRaffleInteractive raffle={raffle} />

        {raffle.drawCommitmentHash && (
          <p className="mt-4 text-center text-xs text-zinc-400">
            Sorteo verificable · compromiso publicado.{" "}
            <LinkButton href={`/r/${raffle.slug}/sorteo`} variant="ghost" size="sm">
              Ver detalles de verificación
            </LinkButton>
          </p>
        )}
      </div>
    </div>
  );
}
