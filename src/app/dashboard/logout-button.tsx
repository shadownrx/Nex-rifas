"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await api.post("/api/auth/logout");
        router.push("/");
        router.refresh();
      }}
    >
      Cerrar sesión
    </Button>
  );
}
