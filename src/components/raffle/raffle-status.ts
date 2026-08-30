export const RAFFLE_STATUS_LABEL: Record<string, string> = {
  draft: "Borrador",
  published: "Publicada",
  closed: "Cerrada",
  drawn: "Sorteada",
  cancelled: "Cancelada",
};

export const RAFFLE_STATUS_BADGE_CLASS: Record<string, string> = {
  draft: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  published: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  closed: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  drawn: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};
