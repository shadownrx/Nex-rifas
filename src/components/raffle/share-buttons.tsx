"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${title} 🎟️ ¡Participá acá!`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-medium text-white hover:brightness-95"
      >
        Compartir por WhatsApp
      </a>
      <Button
        type="button"
        variant="outline"
        onClick={async () => {
          if (navigator.share) {
            try {
              await navigator.share({ title, text, url });
              return;
            } catch {
              // usuario canceló, no hacemos nada
            }
          }
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "¡Copiado!" : "Copiar enlace"}
      </Button>
    </div>
  );
}
