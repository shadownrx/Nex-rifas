"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, FieldError } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api-client";

interface PrizeForm {
  title: string;
  description: string;
  imageUrl: string;
}

const emptyPrize: PrizeForm = { title: "", description: "", imageUrl: "" };

export default function NewRafflePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [totalNumbers, setTotalNumbers] = useState(100);
  const [numberPrice, setNumberPrice] = useState(1000);
  const [currency, setCurrency] = useState("ARS");
  const [drawDate, setDrawDate] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [prizes, setPrizes] = useState<PrizeForm[]>([{ ...emptyPrize }]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updatePrize(index: number, patch: Partial<PrizeForm>) {
    setPrizes((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const raffle = await api.post<{ id: string }>("/api/raffles", {
        title,
        description,
        coverImageUrl: coverImageUrl || undefined,
        totalNumbers: Number(totalNumbers),
        numberPrice: Number(numberPrice),
        currency,
        drawDate: new Date(drawDate).toISOString(),
        contactInfo: { whatsapp },
        paymentInstructions,
        prizes: prizes
          .filter((p) => p.title.trim())
          .map((p) => ({ title: p.title, description: p.description, imageUrl: p.imageUrl || undefined })),
      });
      router.push(`/dashboard/raffles/${raffle.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la rifa");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Nueva rifa</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Se crea como borrador. Vas a poder revisarla antes de publicarla.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-6">
        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Información general</h2>
          <div>
            <Label htmlFor="title">Título</Label>
            <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="coverImageUrl">Imagen de portada (URL, opcional)</Label>
            <Input
              id="coverImageUrl"
              type="url"
              placeholder="https://..."
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
            />
          </div>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Números y precio</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="totalNumbers">Cantidad de números</Label>
              <Input
                id="totalNumbers"
                type="number"
                min={10}
                max={100000}
                required
                value={totalNumbers}
                onChange={(e) => setTotalNumbers(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="numberPrice">Precio por número</Label>
              <Input
                id="numberPrice"
                type="number"
                min={1}
                step="0.01"
                required
                value={numberPrice}
                onChange={(e) => setNumberPrice(Number(e.target.value))}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="currency">Moneda (ISO, ej. ARS, USD)</Label>
            <Input
              id="currency"
              required
              maxLength={3}
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            />
          </div>
          <div>
            <Label htmlFor="drawDate">Fecha y hora del sorteo</Label>
            <Input
              id="drawDate"
              type="datetime-local"
              required
              value={drawDate}
              onChange={(e) => setDrawDate(e.target.value)}
            />
          </div>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Premios</h2>
          {prizes.map((prize, index) => (
            <div key={index} className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <Label className="mb-0">Premio {index + 1}</Label>
                {prizes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPrizes((prev) => prev.filter((_, i) => i !== index))}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <Input
                placeholder="Título del premio"
                required
                value={prize.title}
                onChange={(e) => updatePrize(index, { title: e.target.value })}
              />
              <Input
                placeholder="Descripción (opcional)"
                value={prize.description}
                onChange={(e) => updatePrize(index, { description: e.target.value })}
              />
              <Input
                placeholder="URL de imagen (opcional)"
                type="url"
                value={prize.imageUrl}
                onChange={(e) => updatePrize(index, { imageUrl: e.target.value })}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPrizes((prev) => [...prev, { ...emptyPrize }])}
          >
            + Agregar otro premio
          </Button>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="font-semibold">Contacto y pago</h2>
          <div>
            <Label htmlFor="whatsapp">WhatsApp de contacto</Label>
            <Input
              id="whatsapp"
              required
              placeholder="+54 9 11 1234 5678"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="paymentInstructions">Instrucciones de pago</Label>
            <Textarea
              id="paymentInstructions"
              required
              placeholder="Alias, CBU, Mercado Pago, efectivo, etc. Los participantes te pagan directo a vos."
              value={paymentInstructions}
              onChange={(e) => setPaymentInstructions(e.target.value)}
            />
          </div>
        </Card>

        <FieldError message={error ?? undefined} />

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creando..." : "Crear rifa"}
        </Button>
      </form>
    </div>
  );
}
