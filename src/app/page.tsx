import { LinkButton } from "@/components/ui/button";
import { getSession } from "@/server/auth/session";

export default async function Home() {
  const session = await getSession();

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <span className="text-lg font-bold tracking-tight">
          NEX <span className="text-indigo-600">RIFAS</span>
        </span>
        <nav className="flex items-center gap-3">
          {session ? (
            <LinkButton href="/dashboard" size="sm">
              Ir a mi panel
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm">
                Iniciar sesión
              </LinkButton>
              <LinkButton href="/register" size="sm">
                Crear rifa gratis
              </LinkButton>
            </>
          )}
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 pb-20 pt-10 text-center sm:pt-20">
        <span className="mb-4 inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
          100% gratis · vos cobrás directo, nosotros nunca tocamos el dinero
        </span>
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Creá y administrá tus rifas <span className="text-indigo-600">sin complicaciones</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          Cargá los premios, definí precio y cantidad de números, compartí el link por WhatsApp y
          llevá el control de ventas y sorteo desde un solo lugar.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/register" size="lg">
            Crear mi rifa gratis
          </LinkButton>
          <LinkButton href="/login" variant="outline" size="lg">
            Ya tengo cuenta
          </LinkButton>
        </div>

        <div className="mt-20 grid w-full max-w-5xl grid-cols-1 gap-5 text-left sm:grid-cols-3">
          <Feature
            title="Vos organizás, vos cobrás"
            description="Configurás tus propios datos de pago. Los participantes te pagan directo a vos, nunca a la plataforma."
          />
          <Feature
            title="Cero doble venta"
            description="Cada número se reserva de forma atómica: es imposible que dos personas se queden con el mismo número."
          />
          <Feature
            title="Sorteo verificable"
            description="El resultado se compromete antes del sorteo y queda registrado para siempre, sin poder modificarse después."
          />
        </div>
      </main>
    </div>
  );
}

function Feature({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );
}
