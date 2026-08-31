import type { StoredReservation } from "@/types/raffle";

function key(slug: string) {
  return `nexrifas:reservation:${slug}`;
}

export function loadReservation(slug: string): StoredReservation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredReservation;
    if (new Date(parsed.reservationExpiresAt).getTime() < Date.now()) {
      window.localStorage.removeItem(key(slug));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveReservation(slug: string, reservation: StoredReservation) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key(slug), JSON.stringify(reservation));
}
