export interface PublicPrize {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
}

export interface PublicNumber {
  number: number;
  status: "available" | "reserved" | "payment_reported" | "confirmed" | "winner";
}

export interface PublicRaffleData {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverImageUrl: string | null;
  totalNumbers: number;
  numberPrice: number;
  currency: string;
  drawDate: string;
  status: string;
  contactInfo: { whatsapp?: string; phone?: string; email?: string; instagram?: string };
  paymentInstructions: string;
  reservationTtlMinutes: number;
  drawCommitmentHash: string | null;
  prizes: PublicPrize[];
  numbers: PublicNumber[];
}

export interface StoredReservation {
  participantId: string;
  phone: string;
  numbers: number[];
  reservationExpiresAt: string;
  reportedNumbers: number[];
}
