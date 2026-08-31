"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { NUMBER_GRID_CELL_CLASS } from "./number-status";
import type { PublicNumber } from "@/types/raffle";

const PAGE_SIZE = 200;

export function NumberGrid({
  numbers,
  digits,
  selected,
  mine,
  onToggle,
}: {
  numbers: PublicNumber[];
  digits: number;
  selected: Set<number>;
  mine: Set<number>;
  onToggle: (number: number) => void;
}) {
  const [page, setPage] = useState(0);
  const [jumpTo, setJumpTo] = useState("");

  const pageCount = Math.max(1, Math.ceil(numbers.length / PAGE_SIZE));
  const pageItems = useMemo(
    () => numbers.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE),
    [numbers, page],
  );

  function jump() {
    const target = Number(jumpTo);
    if (!Number.isInteger(target)) return;
    const index = numbers.findIndex((n) => n.number === target);
    if (index === -1) return;
    setPage(Math.floor(index / PAGE_SIZE));
  }

  return (
    <div>
      {pageCount > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            value={jumpTo}
            onChange={(e) => setJumpTo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && jump()}
            placeholder="Buscar número"
            inputMode="numeric"
            className="h-9 w-32 rounded-lg border border-zinc-300 px-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="button"
            onClick={jump}
            className="h-9 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700"
          >
            Ir
          </button>
          <span className="ml-auto text-xs text-zinc-500">
            Página {page + 1} de {pageCount}
          </span>
        </div>
      )}

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {pageItems.map((n) => {
          const isSelected = selected.has(n.number);
          const isMine = mine.has(n.number);
          const isAvailable = n.status === "available";
          const cellClass = isSelected
            ? NUMBER_GRID_CELL_CLASS.selected
            : NUMBER_GRID_CELL_CLASS[n.status];

          return (
            <button
              key={n.number}
              type="button"
              disabled={!isAvailable && !isSelected}
              onClick={() => onToggle(n.number)}
              className={cn(
                "relative flex h-10 items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors disabled:cursor-not-allowed",
                cellClass,
              )}
            >
              {String(n.number).padStart(digits, "0")}
              {isMine && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-zinc-950" />
              )}
            </button>
          );
        })}
      </div>

      {pageCount > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="h-9 rounded-lg border border-zinc-300 px-3 text-sm disabled:opacity-40 dark:border-zinc-700"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            className="h-9 rounded-lg border border-zinc-300 px-3 text-sm disabled:opacity-40 dark:border-zinc-700"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
