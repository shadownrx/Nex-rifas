# NEX RIFAS — Arquitectura V1

> La plataforma **no cobra** por crear rifas y **no procesa pagos**. Solo administra información: rifas, números, participantes, estados de pago (informados/confirmados manualmente por el organizador) y sorteos. El dinero siempre viaja directo entre participante y organizador.

## 1. Casos límite detectados

| Riesgo | Mitigación |
|---|---|
| Dos personas reservan el mismo número al mismo tiempo | `UPDATE ... WHERE status='available'` atómico, sin check-then-act desde el cliente |
| Números reservados y nunca pagados quedan bloqueados para siempre | TTL de reserva (config. por rifa, default 30 min) liberado de forma perezosa al leer/reservar + job opcional de limpieza |
| Sorteo manipulado o re-ejecutado | Commit-reveal + tabla `draws` append-only, un solo `execute` permitido, solo antes de `draw_date` no se puede ejecutar |
| Se sortea un número que nadie pagó | El pool de elegibles para el sorteo son **solo** números en estado `confirmed` |
| Organizador cambia precio/cantidad después de vender números | Campos de precio/cantidad bloqueados una vez `published` y con ventas; solo puede cancelar y crear otra rifa |
| Colisión de slugs públicos | Slug = slugify(título) + sufijo corto aleatorio, unique en DB |
| Rifas con miles de números | Grilla paginada/virtualizada en frontend, la API de estado no devuelve todo en un solo payload gigante sin límite |
| Abuso del endpoint público de reserva (bots acaparando números) | Rate limiting básico por IP en `/reserve`, límite de números por reserva configurable |
| Historial de rifa debe sobrevivir | Soft delete (`status=cancelled`), nunca hard delete de rifas con ventas |
| Zona horaria del sorteo | `draw_date` se guarda en UTC (`timestamptz`), se muestra localizado en el cliente |

## 2. Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui. Mobile-first (la mayoría de participantes entra desde WhatsApp).
- **Backend**: Route Handlers de Next.js como capa API, delegando en una capa de servicios/repositorios en `src/server/modules/*` — separación lógica clara aunque el deploy sea uno solo (pragmático para V1; se puede extraer a servicio aparte más adelante sin reescribir la lógica de negocio).
- **Base de datos**: PostgreSQL + Prisma ORM.
- **Autenticación**: Auth.js (NextAuth) con Credentials provider + bcrypt, JWT session. Solo los **organizadores** tienen cuenta; los participantes no.
- **Validación**: Zod compartido entre cliente y servidor.

## 3. Módulos (separación lógica)

```
auth          -> registro/login organizador, sesión
raffles       -> CRUD de rifas, premios, publicación, ciclo de vida
numbers       -> generación, estado, reserva atómica, confirmación de pago
participants  -> datos de quien reserva números (por rifa, sin cuenta)
draws         -> commit-reveal, ejecución del sorteo, verificación pública
```

## 4. Esquema de base de datos

### `users`
| campo | tipo | notas |
|---|---|---|
| id | uuid PK | |
| email | text unique | |
| password_hash | text | bcrypt |
| name | text | |
| phone | text null | |
| created_at | timestamptz | |

### `raffles`
| campo | tipo | notas |
|---|---|---|
| id | uuid PK | |
| organizer_id | uuid FK -> users | |
| slug | text unique | público, en la URL |
| title | text | |
| description | text | |
| cover_image_url | text null | |
| total_numbers | int | inmutable tras publicar |
| number_price | numeric(12,2) | inmutable tras publicar con ventas |
| currency | text | ISO 4217, ej. "ARS" |
| draw_date | timestamptz | |
| status | enum: draft, published, closed, drawn, cancelled | |
| contact_info | jsonb | whatsapp/teléfono/email del organizador |
| payment_instructions | text | texto libre / alias / CBU / etc. |
| reservation_ttl_minutes | int default 30 | |
| draw_commitment_hash | text null | sha256(seed) publicado antes del sorteo |
| draw_algorithm_version | text null | |
| created_at / updated_at / published_at | timestamptz | |

### `raffle_prizes`
| id PK | raffle_id FK | title | description | image_url | position int |

### `raffle_numbers`
| campo | tipo | notas |
|---|---|---|
| id | uuid PK | |
| raffle_id | uuid FK | |
| number | int | 0..total_numbers-1 |
| status | enum: available, reserved, payment_reported, confirmed, winner | |
| participant_id | uuid FK null | |
| reserved_at | timestamptz null | |
| reservation_expires_at | timestamptz null | |
| payment_reported_at | timestamptz null | |
| confirmed_at | timestamptz null | |
| confirmed_by | uuid FK users null | organizador que confirmó |
| **unique(raffle_id, number)** | | garantiza no-duplicados a nivel DB |

Índice: `(raffle_id, status)` para listar rápido por estado.

### `participants`
| id PK | raffle_id FK | name | phone | email null | created_at |

Scoped por rifa (no hay cuenta de participante ni tabla global — minimiza datos personales almacenados).

### `draws` (append-only, nunca se actualiza ni borra)
| campo | tipo | notas |
|---|---|---|
| id | uuid PK | |
| raffle_id | uuid FK | |
| prize_id | uuid FK null | si hay sorteos por premio |
| seed | text | revelada al ejecutar |
| commitment_hash | text | debe matchear el publicado antes del sorteo |
| algorithm_version | text | |
| eligible_numbers_snapshot | jsonb | lista de números `confirmed` al momento del sorteo, para poder recomputar |
| winning_number | int | |
| participant_id | uuid FK | |
| executed_at | timestamptz | |
| executed_by | uuid FK users | |

## 5. Concurrencia: cómo se evita la doble venta

1. Al crear la rifa se generan de una vez todas las filas de `raffle_numbers` (0..N-1), todas `available`.
2. Reservar **nunca** es "leer disponibilidad y después escribir" desde el cliente. Es una única transacción:
   ```sql
   UPDATE raffle_numbers
   SET status = 'reserved', participant_id = $participant, reserved_at = now(),
       reservation_expires_at = now() + interval '30 minutes'
   WHERE raffle_id = $raffle AND number = ANY($numbers) AND status = 'available'
   RETURNING number;
   ```
3. Si `RETURNING` trae menos filas que las pedidas, se hace rollback de toda la operación y se informa al cliente cuáles números ya no están disponibles (409). Bajo `READ COMMITTED` de Postgres, una segunda transacción concurrente que apunte a la misma fila espera el lock de la primera y al reevaluar el `WHERE` ya no matchea (`status != 'available'`) → 0 filas afectadas, sin condición de carrera posible.
4. La expiración de reservas se revisa de forma perezosa: cualquier lectura/reserva que encuentre `status='reserved' AND reservation_expires_at < now()` la trata como `available` de nuevo (con un `UPDATE` de barrido antes de la reserva real).
5. La confirmación de pago (`payment_reported` → `confirmed`) la hace exclusivamente el organizador autenticado, dueño de la rifa — nunca el participante.

## 6. Sorteo verificable (commit-reveal)

**Objetivo**: que el resultado no pueda "arreglarse" después de saber quién compró qué, y que cualquiera pueda auditar el cálculo.

1. **Commit** (al publicar la rifa, o al cerrar ventas): el servidor genera `seed = random(32 bytes)` y guarda **solo** `commitment_hash = SHA-256(seed || raffle_id)`. Este hash se muestra públicamente en la página de la rifa desde antes del sorteo ("Sorteo verificable — compromiso publicado el ...").
2. **Reveal + cómputo** (al ejecutar el sorteo, solo el organizador y solo si `now() >= draw_date`):
   - Se toma el snapshot de números `confirmed`, ordenado.
   - `drawSeed = HMAC-SHA256(seed, raffle_id || sorted(eligible_numbers))`
   - Se hace un **Fisher-Yates determinista** sobre `eligible_numbers`, generando bytes pseudoaleatorios vía HMAC en modo contador (`HMAC(drawSeed, counter++)`), y se toman los primeros K como ganadores (K = cantidad de premios).
   - Se guarda todo (`seed`, `commitment_hash`, `algorithm_version`, `eligible_numbers_snapshot`, resultado) en `draws`, tabla sin `UPDATE`/`DELETE` permitidos a nivel aplicación.
3. **Verificación pública**: página `/r/[slug]/sorteo` expone `seed`, `commitment_hash`, algoritmo y snapshot; cualquiera puede recalcular `SHA-256(seed || raffle_id)` y compararlo con el hash publicado antes del sorteo, y re-ejecutar el Fisher-Yates para confirmar el ganador.

Nota de honestidad: esto prueba que el organizador **no pudo elegir el resultado después de ver los compradores** (porque el hash se publicó antes) y que el cálculo es 100% reproducible. No es "trustless" contra un organizador que nunca hubiera publicado el commitment a tiempo — para V1 es suficiente transparencia; una v2 podría mezclar entropía pública externa (ej. drand.love) para eliminar incluso esa confianza.

## 7. Endpoints principales

### Auth
- `POST /api/auth/register`
- NextAuth maneja `/api/auth/[...nextauth]` (login/logout/session)

### Organizador (autenticado)
- `POST /api/raffles` — crear (draft) + genera números
- `GET /api/raffles` — listar propias
- `GET /api/raffles/:id` — detalle + stats
- `PATCH /api/raffles/:id` — editar config (restringido post-publicación)
- `POST /api/raffles/:id/prizes`
- `POST /api/raffles/:id/publish` — genera commitment y publica
- `POST /api/raffles/:id/close`
- `GET /api/raffles/:id/numbers?status=`
- `POST /api/raffles/:id/numbers/:number/confirm`
- `POST /api/raffles/:id/numbers/:number/reject`
- `POST /api/raffles/:id/draw/execute`
- `GET /api/dashboard/summary`

### Público (sin auth)
- `GET /api/public/raffles/:slug`
- `POST /api/public/raffles/:slug/reserve`
- `POST /api/public/raffles/:slug/numbers/:number/report-payment`
- `GET /api/public/raffles/:slug/draw` — datos de verificación

## 8. Estructura de carpetas

```
src/
  app/
    (marketing)/page.tsx
    (auth)/login/page.tsx
    (auth)/register/page.tsx
    dashboard/
      page.tsx
      raffles/new/page.tsx
      raffles/[id]/page.tsx
      raffles/[id]/numbers/page.tsx
    r/[slug]/
      page.tsx
      sorteo/page.tsx
    api/
      auth/[...nextauth]/route.ts
      auth/register/route.ts
      raffles/route.ts
      raffles/[id]/route.ts
      raffles/[id]/publish/route.ts
      raffles/[id]/prizes/route.ts
      raffles/[id]/numbers/route.ts
      raffles/[id]/numbers/[number]/confirm/route.ts
      raffles/[id]/numbers/[number]/reject/route.ts
      raffles/[id]/draw/route.ts
      public/raffles/[slug]/route.ts
      public/raffles/[slug]/reserve/route.ts
      public/raffles/[slug]/numbers/[number]/report-payment/route.ts
      public/raffles/[slug]/draw/route.ts
      dashboard/summary/route.ts
  server/
    modules/
      raffles/{raffle.service.ts, raffle.repository.ts}
      numbers/{number.service.ts, number.repository.ts}
      participants/participant.service.ts
      draws/draw.service.ts
    auth/{auth.config.ts, session.ts}
    db/prisma.ts
    lib/{errors.ts, rate-limit.ts}
  components/
    ui/            (shadcn primitives)
    raffle/         (NumberGrid, PrizeCard, CountdownTimer, ShareWhatsApp)
    dashboard/
  lib/
    validation/     (zod schemas compartidos)
    utils.ts
  types/
prisma/
  schema.prisma
  migrations/
docker-compose.yml   (postgres local)
```

## 9. Fuera de alcance del MVP (a propósito)

- Pasarelas de pago / procesamiento de dinero.
- Cuentas de participante / login de participante.
- Notificaciones push/email automáticas (se puede agregar después).
- Entropía pública externa para el sorteo (drand) — queda como mejora v2.
- Moderación de imágenes subidas.
- Múltiples organizadores/roles por rifa (equipos).
