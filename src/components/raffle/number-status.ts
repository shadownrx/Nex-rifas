export const NUMBER_STATUS_LABEL: Record<string, string> = {
  available: "Disponible",
  reserved: "Reservado",
  payment_reported: "Pago informado",
  confirmed: "Vendido",
  winner: "Ganador",
};

export const NUMBER_STATUS_BADGE_CLASS: Record<string, string> = {
  available: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  reserved: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  payment_reported: "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  confirmed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  winner: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/10 dark:text-fuchsia-400",
};

export const NUMBER_GRID_CELL_CLASS: Record<string, string> = {
  available:
    "bg-white border-zinc-300 text-zinc-700 hover:border-indigo-500 hover:text-indigo-600 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-300",
  reserved: "bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300",
  payment_reported:
    "bg-sky-100 border-sky-300 text-sky-800 dark:bg-sky-500/15 dark:border-sky-500/30 dark:text-sky-300",
  confirmed:
    "bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300",
  winner:
    "bg-fuchsia-500 border-fuchsia-500 text-white dark:bg-fuchsia-500 dark:border-fuchsia-400",
  selected: "bg-indigo-600 border-indigo-600 text-white",
};
