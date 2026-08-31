import { z } from "zod";

export const prizeSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional().default(""),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
});
export type PrizeInput = z.infer<typeof prizeSchema>;

export const contactInfoSchema = z.object({
  whatsapp: z.string().trim().max(30).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  instagram: z.string().trim().max(60).optional(),
});

export const createRaffleSchema = z.object({
  title: z.string().trim().min(3, "El título es muy corto").max(150),
  description: z.string().trim().min(10, "Contá un poco más sobre la rifa").max(4000),
  coverImageUrl: z.string().trim().url().optional().or(z.literal("")),
  totalNumbers: z
    .number()
    .int()
    .min(10, "Mínimo 10 números")
    .max(100000, "Máximo 100.000 números"),
  numberPrice: z.number().positive("El precio debe ser mayor a 0"),
  currency: z.string().trim().length(3).default("ARS"),
  drawDate: z.coerce.date().refine((d) => d.getTime() > Date.now(), {
    message: "La fecha del sorteo debe ser futura",
  }),
  contactInfo: contactInfoSchema,
  paymentInstructions: z.string().trim().min(5, "Agregá instrucciones de pago").max(4000),
  reservationTtlMinutes: z.number().int().min(5).max(24 * 60).default(30),
  prizes: z.array(prizeSchema).min(1, "Agregá al menos un premio").max(20),
});
export type CreateRaffleInput = z.infer<typeof createRaffleSchema>;

export const updateRaffleSchema = createRaffleSchema
  .omit({ totalNumbers: true, prizes: true })
  .partial();
export type UpdateRaffleInput = z.infer<typeof updateRaffleSchema>;

export const reserveNumbersSchema = z.object({
  numbers: z
    .array(z.number().int().min(0))
    .min(1, "Seleccioná al menos un número")
    .max(200, "Demasiados números en una sola reserva"),
  participant: z.object({
    name: z.string().trim().min(2, "Ingresá tu nombre").max(150),
    phone: z.string().trim().min(6, "Ingresá un teléfono válido").max(30),
    email: z.string().trim().email().optional().or(z.literal("")),
  }),
});
export type ReserveNumbersInput = z.infer<typeof reserveNumbersSchema>;
