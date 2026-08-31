# NEX RIFAS

Plataforma gratuita para crear y administrar rifas. NEX RIFAS **nunca cobra comisiones ni
procesa pagos**: cada organizador define sus propios premios, precio, cantidad de números y
método de cobro, y los participantes le pagan directamente a él. La plataforma solo administra
la información: rifas, números, participantes, estados de pago y el sorteo.

Ver [`ARCHITECTURE.md`](./ARCHITECTURE.md) para el detalle de decisiones de diseño (esquema de
base de datos, cómo se evita la doble venta de un número, y cómo funciona el sorteo verificable).

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`)
- Autenticación propia con sesión JWT (`jose`) en cookie httpOnly + `bcryptjs`

## Requisitos

- Node.js 20+
- PostgreSQL 14+ (local, Docker, o cualquier proveedor administrado)

## Puesta en marcha local

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Levantar Postgres. La forma más simple es con Docker:

   ```bash
   docker compose up -d
   ```

   (Si preferís usar un Postgres que ya tengas corriendo, simplemente apuntá `DATABASE_URL` a él.)

3. Copiar las variables de entorno y ajustar lo necesario:

   ```bash
   cp .env.example .env
   ```

   - `DATABASE_URL`: cadena de conexión a Postgres.
   - `AUTH_SECRET`: string aleatorio largo (usado para firmar las sesiones). Generá uno con
     `openssl rand -hex 32`.
   - `NEXT_PUBLIC_APP_URL`: URL pública de la app (se usa para armar los enlaces compartibles).

4. Aplicar las migraciones y generar el cliente de Prisma:

   ```bash
   npx prisma migrate dev
   ```

5. Levantar el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   La app queda en `http://localhost:3000`.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (incluye type-check) |
| `npm run start` | Servidor de producción (después de `build`) |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Crear/aplicar migraciones de Prisma en desarrollo |
| `npm run db:studio` | Abrir Prisma Studio para inspeccionar la base |

## Flujo de uso

**Organizador**: se registra → crea una rifa (queda en borrador) → la publica (ahí se genera el
compromiso del sorteo verificable) → comparte el enlace público → confirma manualmente los pagos
informados por los participantes → una vez llegada la fecha, ejecuta el sorteo.

**Participante**: entra al enlace público → elige números disponibles → deja sus datos → ve las
instrucciones de pago del organizador → paga por fuera de la plataforma → avisa que pagó desde la
misma página → espera la confirmación del organizador.

## Qué NO incluye este V1 (a propósito)

Ver la sección "Fuera de alcance del MVP" en `ARCHITECTURE.md`: sin pasarelas de pago, sin cuentas
de participante, sin notificaciones automáticas, sin entropía pública externa para el sorteo.
