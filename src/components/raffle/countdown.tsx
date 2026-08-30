"use client";

import { useEffect, useState } from "react";

function getParts(target: number) {
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds, done: diff === 0 };
}

export function Countdown({ target }: { target: string }) {
  const targetMs = new Date(target).getTime();
  const [parts, setParts] = useState(() => getParts(targetMs));

  useEffect(() => {
    const interval = setInterval(() => setParts(getParts(targetMs)), 1000);
    return () => clearInterval(interval);
  }, [targetMs]);

  if (parts.done) {
    return <p className="text-sm font-semibold">¡Es el día del sorteo!</p>;
  }

  return (
    <div className="flex gap-3 text-center">
      <Unit value={parts.days} label="días" />
      <Unit value={parts.hours} label="hs" />
      <Unit value={parts.minutes} label="min" />
      <Unit value={parts.seconds} label="seg" />
    </div>
  );
}

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-white/10 px-2.5 py-1.5">
      <span className="text-lg font-bold tabular-nums">{String(value).padStart(2, "0")}</span>
      <span className="text-[10px] uppercase tracking-wide opacity-80">{label}</span>
    </div>
  );
}
