"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { api, ApiError } from "@/lib/api-client";
import { loadReservation, saveReservation } from "@/lib/reservation-storage";
import { NUMBER_STATUS_LABEL, NUMBER_GRID_CELL_CLASS } from "./number-status";
import { NumberGrid } from "./number-grid";
import type { PublicNumber, PublicRaffleData, StoredReservation } from "@/types/raffle";

type ReserveResponse = { participantId: string; numbers: number[]; reservationExpiresAt: string };

export function PublicRaffleInteractive({ raffle }: { raffle: PublicRaffleData }) {
  const [numbers, setNumbers] = useState<PublicNumber[]>(raffle.numbers);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [reservation, setReservation] = useState<StoredReservation | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportingNumber, setReportingNumber] = useState<number | null>(null);

  const digits = String(raffle.totalNumbers - 1).length;
  const isOpen = raffle.status === "published";

  useEffect(() => {
    // Se lee localStorage recién en el efecto (no en el initializer de useState) a propósito:
    // el servidor siempre renderiza sin reserva, así que leerlo antes del mount rompería la hidratación.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReservation(loadReservation(raffle.slug));
  }, [raffle.slug]);

  const mine = useMemo(() => new Set(reservation?.numbers ?? []), [reservation]);
  const total = selected.size * raffle.numberPrice;

  function toggle(number: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(number)) next.delete(number);
      else next.add(number);
      return next;
    });
  }

  async function submitReservation() {
    setError(null);
    setLoading(true);
    try {
      const result = await api.post<ReserveResponse>(`/api/public/raffles/${raffle.slug}/reserve`, {
        numbers: Array.from(selected),
        participant: { name, phone, email: email || undefined },
      });

      setNumbers((prev) =>
        prev.map((n) => (result.numbers.includes(n.number) ? { ...n, status: "reserved" } : n)),
      );

      const merged: StoredReservation = {
        participantId: result.participantId,
        phone,
        numbers: [...(reservation?.numbers ?? []), ...result.numbers],
        reservationExpiresAt: result.reservationExpiresAt,
        reportedNumbers: reservation?.reportedNumbers ?? [],
      };
      saveReservation(raffle.slug, merged);
      setReservation(merged);
      setSelected(new Set());
      setShowForm(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(err.message);
        const details = err.details as { unavailableNumbers?: number[] } | undefined;
        if (details?.unavailableNumbers) {
          const taken = new Set(details.unavailableNumbers);
          setSelected((prev) => new Set([...prev].filter((n) => !taken.has(n))));
          setNumbers((prev) =>
            prev.map((n) => (taken.has(n.number) ? { ...n, status: "reserved" } : n)),
          );
        }
      } else {
        setError(err instanceof ApiError ? err.message : "No se pudo reservar");
      }
    } finally {
      setLoading(false);
    }
  }

  async function reportPayment(number: number) {
    if (!reservation) return;
    setReportingNumber(number);
    try {
      await api.post(`/api/public/raffles/${raffle.slug}/numbers/${number}/report-payment`, {
        phone: reservation.phone,
      });
      const updated = { ...reservation, reportedNumbers: [...reservation.reportedNumbers, number] };
      saveReservation(raffle.slug, updated);
      setReservation(updated);
      setNumbers((prev) =>
        prev.map((n) => (n.number === number ? { ...n, status: "payment_reported" } : n)),
      );
    } catch {
      // el error se ve reflejado simplemente en que el botón no cambia de estado
    } finally {
      setReportingNumber(null);
    }
  }

  return (
    <div className="space-y-6 pb-28">
      {reservation && reservation.numbers.length > 0 && (
        <Card className="space-y-3 border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-200">
            Tus números: {reservation.numbers.join(", ")}
          </p>
          <p className="text-xs text-indigo-800/80 dark:text-indigo-300/80">
            Reserva válida hasta {formatDateTime(reservation.reservationExpiresAt)} — pagá al
            organizador y avisá que ya pagaste desde acá.
          </p>
          <div className="rounded-lg bg-white/70 p-3 text-sm dark:bg-zinc-950/40">
            <p className="font-medium">Instrucciones de pago</p>
            <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
              {raffle.paymentInstructions}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {reservation.numbers.map((n) => {
              const current = numbers.find((x) => x.number === n)?.status;
              const alreadyReported = current !== "reserved";
              return (
                <Button
                  key={n}
                  size="sm"
                  variant={alreadyReported ? "outline" : "primary"}
                  disabled={alreadyReported || reportingNumber === n}
                  onClick={() => reportPayment(n)}
                >
                  #{n} — {alreadyReported ? "Pago informado" : reportingNumber === n ? "..." : "Ya pagué"}
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      {!isOpen && (
        <Card className="p-4 text-center text-sm text-zinc-500">
          Esta rifa no está recibiendo reservas en este momento (estado: {raffle.status}).
        </Card>
      )}

      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
          {Object.entries(NUMBER_STATUS_LABEL).map(([status, label]) => (
            <span key={status} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded border ${NUMBER_GRID_CELL_CLASS[status]}`} />
              {label}
            </span>
          ))}
        </div>
        <NumberGrid
          numbers={numbers}
          digits={digits}
          selected={selected}
          mine={mine}
          onToggle={isOpen ? toggle : () => {}}
        />
      </div>

      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 p-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">
                {selected.size} número{selected.size > 1 ? "s" : ""} seleccionado
                {selected.size > 1 ? "s" : ""}
              </p>
              <p className="text-sm text-zinc-500">{formatCurrency(total, raffle.currency)}</p>
            </div>
            <Button onClick={() => setShowForm(true)}>Reservar</Button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center">
          <Card className="w-full max-w-md rounded-b-none p-6 sm:rounded-b-2xl">
            <h3 className="font-semibold">Completá tus datos</h3>
            <p className="mt-1 text-sm text-zinc-500">
              Vas a reservar {selected.size} número(s) por {formatCurrency(total, raffle.currency)}.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <Label htmlFor="p-name">Nombre completo</Label>
                <Input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-phone">Teléfono (WhatsApp)</Label>
                <Input
                  id="p-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+54 9 11 1234 5678"
                />
              </div>
              <div>
                <Label htmlFor="p-email">Email (opcional)</Label>
                <Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <FieldError message={error ?? undefined} />
            </div>
            <div className="mt-5 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
              <Button
                className="flex-1"
                disabled={loading || !name || !phone}
                onClick={submitReservation}
              >
                {loading ? "Reservando..." : "Confirmar reserva"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
