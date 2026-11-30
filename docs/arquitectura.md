# Arquitectura de El Zarape

Decisiones técnicas del proyecto. Para el *qué* (requerimientos), ver `requirements/` y `CLAUDE.md`. Para la marca, `branding/`.

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Repositorio | **Monorepo** con pnpm workspaces | Un solo lugar para las tres apps, la API, la marca y la lógica compartida. Cada app se construye y despliega aparte. |
| Apps de front end | **Tres apps** React + Vite + vite-plugin-pwa | Gestión (intranet), En sitio (restaurante) y Drive thru (pública) tienen usuarios, dispositivos y despliegues distintos. |
| Componentes de UI | **shadcn/ui** + **Tailwind CSS v4**, con el tema de la marca | Componentes accesibles (Radix) que se copian al repo y se pueden editar; estándar actual en React. |
| Animación | **Motion** (`motion/react`) | Transiciones de pantalla, ticket con animación de layout, totales que cuentan, aviso de "pedido listo". Look fresco y elegante. |
| Íconos | **Phosphor** (`@phosphor-icons/react`) como `iconLibrary` de shadcn | Seis pesos (regular, fill, duotone…) para marcar estados activos con elegancia; buen set de comida. |
| Extras de UI | Sonner (avisos), Drawer de shadcn/Vaul (ticket en móvil), shadcn Charts (dashboard), Magic UI selectivo vía registro de shadcn (p. ej. `NumberTicker`). **Sin GSAP**: Motion cubre todo y evita peso extra. | Todo compatible con shadcn; se agrega solo lo que se use. |
| Back end | **NestJS** (TypeScript) | Elegido por el equipo. Módulos claros por catálogo, guards de roles, WebSockets y Swagger integrados, y TypeScript igual que el front. |
| Base de datos | **PostgreSQL** | Relacional: catálogos con relaciones, consultas con `SUM`/`GROUP BY` para el dashboard y un modelo fácil de diagramar (entrega 14). |
| ORM | **Prisma** | El `schema.prisma` es el modelo de datos documentado; migraciones simples; se puede generar el diagrama ER desde el esquema. |
| Tiempo real | **Socket.IO** con el gateway de NestJS | Kiosko → cocina → turnos sin recargar. Reconexión automática y salas por sucursal. |
| Autenticación | **JWT** con roles, contraseñas con **bcrypt** | Dos tipos de usuario (empleado y cliente) con login separado; guards de NestJS por rol. |
| Documentación de la API | **Swagger** (`@nestjs/swagger`) | El front consulta los contratos sin preguntar al back. |
| Fotos | Disco local en desarrollo; almacenamiento de objetos en producción (p. ej. Cloudinary) | Las imágenes no viven en la BD; la BD guarda la URL. |

## Estructura del repositorio

```
zarape/
├─ apps/
│  ├─ api/          NestJS + Prisma + Socket.IO
│  ├─ admin/        Módulo I, Gestión: catálogos, búsquedas con impresión, dashboard
│  ├─ pos/          Módulo II, punto de venta en sitio: kiosko, cocina, turnos, ventanilla (lectura de QR del drive thru)
│  └─ drive-thru/   Módulo III: PWA móvil del cliente
├─ packages/
│  ├─ ui/           shadcn/ui con el tema de la marca, tokens, componentes propios (Ticket, TarjetaProducto, Turnos…) y presets de Motion
│  └─ shared/       tipos, enums de estatus, cálculo de la comanda (IVA), reglas de contraseña
├─ branding/  changelog/  docs/  requirements/
└─ pnpm-workspace.yaml
```

`packages/shared` es la única fuente del cálculo del ticket: el front lo usa para mostrar totales al instante y la API lo usa para **recalcular** con los precios de la BD (nunca se confía en los totales que manda el cliente).

## Convención de nombres

Código, rutas REST, base de datos y git en inglés (glosario en `docs/modelo-de-datos.md`); textos de la UI y documentación en español.

## Módulos de la API (NestJS)

| Módulo | Qué hace | RF |
|---|---|---|
| `auth` | Login de empleado y de cliente, JWT, guards de rol | RF01, RF16 |
| `branches` | Sucursales: CRUD, búsqueda, cercanía por GPS | RF02, RF19 |
| `employees` | Empleados; genera contraseña aleatoria de 12 caracteres | RF03 |
| `categories` | Categorías de alimentos y bebidas | RF04, RF05 |
| `foods`, `drinks` | Alimentos y bebidas: CRUD y búsqueda | RF04, RF05 |
| `combos` | CRUD con componentes de alimentos y bebidas | RF06 |
| `menu` | Menú y sucursales activas, sin sesión (`GET /api/menu`, `GET /api/menu/branches`) | RF07, RF08, RF19 |
| `customers` | Clientes del drive thru: registro, login, recordar contraseña, perfil y baja por estatus | RF16, RF17 |
| `orders` | Comandas: crear al pagar, cambio de estatus, búsqueda, detalle, QR | RF09–RF11, RF15, RF19, RF20 |
| `payments` | Pagos: simulador de pago en línea y búsqueda de pagos | RF12, RF13 |
| `realtime` | Gateway Socket.IO | RF14, RF15 |
| `dashboard` | Indicadores de ventas, canales, productos, operación, clientes y mercadeo; gastos de mercadeo | Lineamientos del profesor |
| `files` | Subida de fotos (`POST /api/files/photos`, se sirven en `/photos`) | RF02, RF04, RF05, RF06 |

### Regla de eliminar (todos los catálogos)

El servicio cuenta los registros relacionados. Si hay **cero**, borra el registro. Si hay **alguno**, cambia `status` a `INACTIVE` (baja). La respuesta (`action`: `DELETED` o `DEACTIVATED`) le dice al front cuál de las dos pasó, para mostrar el mensaje correcto. El perfil del cliente es la excepción: **siempre** pasa a `INACTIVE` (RDF1702).

## Roles

| Rol | Tipo | Puede |
|---|---|---|
| `ADMIN` | Empleado | Todo el Módulo I y el dashboard. |
| `KITCHEN` | Empleado (cocina) | Ver comandas y su detalle, cambiar estatus, leer QR en ventanilla. |
| Comensal | Sin cuenta | Kiosko: menú, comanda y pago. |
| Cliente (`customer`) | Cliente | Drive thru: perfil, ordenar, revisar pedido. |

Dos tipos de sesión, cada una con su JWT (`kind: 'EMPLOYEE'` o `'CUSTOMER'`). Una ruta con `@CustomerOnly()` es solo del cliente; cualquier otra ruta con sesión es solo de empleados, y `@Roles()` limita además por rol.

## Flujo de una comanda

Estados (`OrderStatus`): `PENDING` → `PAID` → `IN_KITCHEN` → `READY` → `DELIVERED`. Puede pasar a `CANCELLED` desde `PENDING` o `PAID`.

1. El comensal arma el pedido; el ticket se calcula en el navegador con `packages/shared`.
2. Al pagar, la API recalcula con precios de la BD, crea la comanda `PENDING` y corre el simulador.
3. Pago aprobado: la comanda pasa a `PAID` y recibe su número de turno (`ticketNumber`, consecutivo diario por sucursal) y su token de QR. Se avisa a cocina por Socket.IO. Pago rechazado: queda `PENDING` y se puede reintentar.
4. Cocina la toma (`IN_KITCHEN`) y al terminar la marca `READY`. Se avisa a la pantalla de turnos y a quien siga ese QR.
5. Kiosko: el comensal recoge con su turno. Drive thru: el personal lee el QR en ventanilla. En ambos casos queda `DELIVERED`.

```mermaid
sequenceDiagram
    participant K as Kiosko / Drive thru
    participant A as API NestJS
    participant DB as PostgreSQL
    participant C as Cocina
    participant T as Turnos
    K->>A: POST /orders (productos + tarjeta de prueba)
    A->>DB: recalcula precios, crea comanda PENDING
    A->>A: simulador de pago
    A->>DB: pago APPROVED, comanda PAID, turno 042
    A-->>K: ticket + turno + QR
    A--)C: order:changed PAID (sala branch:kitchen)
    A--)T: order:changed PAID (sala branch:tickets)
    C->>A: PATCH /orders/:id/status READY
    A->>DB: guarda hora de lista
    A--)T: order:changed READY (sonido + aviso)
    A--)K: order:changed READY (sala order:qrToken)
    K->>A: lectura de QR en ventanilla, ENTREGADA
```

### Tiempo real

- Salas: `branch:{id}:kitchen`, `branch:{id}:tickets`, `order:{qrToken}`.
- La sala de cocina exige el JWT de un empleado en el handshake. Turnos y `order:{qrToken}` son solo de lectura.
- Los guards globales (JWT y roles) leen cabeceras HTTP: cada mensaje del gateway va con `@Public()` y revisa él mismo lo que necesite.
- El socket solo **avisa**: la fuente de verdad es REST. Al reconectar, cada pantalla vuelve a pedir su lista por REST.
- El cliente entra a una sala con `join` (`{ room: 'kitchen' | 'tickets' | 'order', branchId?, qrToken? }`) y recibe `{ ok }`. Para cocina manda su JWT en `auth.token` del handshake.
- Un solo evento, `order:changed` (`{ id, ticketNumber, status }`), llega a las tres salas de la comanda cuando se paga o cambia de estatus.

### Rutas de comandas y pagos

| Ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/orders` | Público (kiosko) | Crea la comanda con `{ branchId, items: [{ type, productId, quantity }], card }`, recalcula con la BD y cobra en el simulador. Responde `{ order, payment }`. |
| `POST /api/orders/by-token/:qrToken/payments` | Público | Reintenta el pago de una comanda `PENDING`. |
| `GET /api/orders/by-token/:qrToken` | Público | Comanda y detalle por el token del QR. |
| `GET /api/orders/tickets?branchId=` | Público | Turnos de hoy: `{ preparing, ready }` (RF14). |
| `GET /api/orders` | `ADMIN`, `KITCHEN` | Búsqueda por `from`/`to` (AAAA-MM-DD), `minTotal`/`maxTotal`, `status` (varios con coma), `branchId`, `channel` (RDF1002). |
| `GET /api/orders/:id` | `ADMIN`, `KITCHEN` | Detalle (RDF1102). |
| `PATCH /api/orders/:id/status` | `ADMIN`, `KITCHEN` | `IN_KITCHEN`, `READY`, `DELIVERED` o `CANCELLED`, respetando el flujo. `PAID` solo lo pone el pago. |
| `POST /api/orders/drive-thru` | Cliente | Pedido del drive thru con `{ branchId, items, cvv }` (tarjeta guardada) o `{ branchId, items, card }` (otra tarjeta). Responde `{ order, payment }`. |
| `GET /api/orders/mine` | Cliente | Sus pedidos pagados, con detalle, sucursal, calificación y token del QR (RF20). |
| `POST /api/orders/mine/:id/rating` | Cliente | Califica un pedido entregado: `{ stars, comment? }`. |
| `GET /api/payments` | `ADMIN` | Búsqueda por `from`/`to`, `minAmount`/`maxAmount`, `status` (RDF130102). |

### Rutas del cliente, dashboard y mercadeo

| Ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/customers` | Público | Registro (RF17): acceso, datos personales, tarjeta y su dirección. Responde `{ token, customer }`. |
| `POST /api/customers/login` | Público | Login del cliente (RF16). |
| `POST /api/customers/password-recovery` | Público | Recordar contraseña: `{ username, phone, last4, newPassword }`. El perfil no tiene correo; la identidad se confirma con esos datos. |
| `GET` / `PATCH` / `DELETE /api/customers/me` | Cliente | Ver el perfil, modificar todo excepto el ID (RDF1701) y darse de baja (RDF1702: solo cambia el estatus). |
| `GET /api/dashboard` | `ADMIN` | Indicadores del periodo (`from`, `to`, `branchId`). Sin fechas: últimos 30 días. |
| `GET` / `POST /api/marketing-expenses`, `PATCH` / `DELETE /api/marketing-expenses/:id` | `ADMIN` | Gastos de mercadeo por campaña. |

La contraseña del cliente sigue RF17 (`passwordError` en `packages/shared`): 12 caracteres, empieza con letra, con mayúsculas, minúsculas, números y uno de `* $ _`.
Los días de las búsquedas y el turno diario usan la hora local de León (UTC−6).

### Pantallas de `apps/pos`

| Ruta | Quién | Qué es |
|---|---|---|
| `/` | Comensal, sin sesión | Kiosko: menú, comanda, pago y turno con QR. |
| `/tickets` | Pantalla del restaurante, sin sesión | Turnos en preparación y listos; canta el turno listo con sonido. |
| `/kitchen` | `ADMIN`, `KITCHEN` | Cola de cocina por estado. |

| `/pickup` | `ADMIN`, `KITCHEN` | Ventanilla: lee el QR del pedido con la cámara y lo marca entregado (RF20). |

Cada tableta guarda su sucursal (`?branch=<id>` la cambia).

### Pantallas de `apps/admin`

Catálogos (`/branches`, `/employees`, `/foods`, `/drinks`, `/combos`, `/categories`) y ventas: `/dashboard`, `/orders` (RDF1002), `/orders/:id` (RDF1102), `/payments` (RDF130102) y `/marketing`. Todas las consultas se imprimen.

### Pantallas de `apps/drive-thru`

| Ruta | Qué es |
|---|---|
| `/login`, `/register`, `/recover` | Entrar, registrarse y recordar contraseña (RF16, RF17). |
| `/` | Saludo por horario y nombre, pedido en curso y menú: Perfil, Ordenar, Revisar pedido (RF18). |
| `/order` | Sucursales por cercanía (Geolocation), menú por categorías, ticket, pago y QR (RF19). |
| `/orders`, `/orders/:id` | Pedidos del cliente; el detalle trae el QR, el estatus en vivo y la calificación (RF20). |
| `/profile` | Perfil, cerrar sesión y darse de baja (RF17). |

Sin conexión: el menú y las sucursales se ven (stale-while-revalidate); perfil, pedidos y pago van solo por red y la pantalla avisa.

## Pagos y datos de tarjeta

El pago es un **simulador**. RF13 y RF17 piden registrar número de tarjeta, vencimiento y CVV. Decisión confirmada del equipo: máxima seguridad (buenas prácticas PCI):

- El número completo y el CVV se **validan** al capturarlos (formato, Luhn, vencimiento) pero **no se guardan**.
- Se guardan: titular, marca, **últimos 4 dígitos**, mes y año de vencimiento, monto, fecha, estatus y una referencia simulada.
- En el drive thru se paga con la tarjeta guardada: como su número no se guarda, solo se pide el CVV y, si no está vencida, se aprueba. También se puede pagar con otra tarjeta completa.
- Tarjetas de prueba (`TEST_CARDS` en `packages/shared`): `4242 4242 4242 4242` aprueba; `4000 0000 0000 0002` (rechazada por el banco) y `4000 0000 0000 9995` (sin fondos) rechazan. Cualquier otro número que pase Luhn se aprueba.
- La validación (`cardError`) vive en `packages/shared`: el front avisa al capturar y la API vuelve a validar.

## Despliegue (propuesta)

| Pieza | Dónde | Nota |
|---|---|---|
| PostgreSQL | Servicio gestionado (p. ej. Neon) | Una BD para todo. |
| API | Servicio de contenedores o Node (p. ej. Render, Railway) | HTTPS incluido. |
| `drive-thru` | Hosting estático (p. ej. Vercel, Netlify) | Dominio público con HTTPS. |
| `admin`, `pos` | Demo: hosting estático con HTTPS y login por rol. Restaurante real: servidor en la red local con HTTPS (p. ej. Caddy) | Cumple NF01/NF02 en producción; los service workers exigen HTTPS. |

## Pruebas (entrega 15)

- **Unitarias** con **Vitest** en todo el repo (NestJS 12 ya trae Vitest en lugar de Jest): cálculo de comanda e IVA, regla de eliminar, contraseña aleatoria, reglas de contraseña del cliente.
- **Integración / e2e** (Vitest + Supertest): flujo de pago → comanda → cambio de estatus.
- **Auditoría Lighthouse** de las tres apps (meta ≥ 90 en rendimiento y accesibilidad).

## Versiones y herramientas

Base del esqueleto (noviembre 2026). Los comandos están en `CLAUDE.md`, sección Comandos.

| Pieza | Versión | Nota |
|---|---|---|
| Node.js | 24 LTS (mínimo 22.12) | `.nvmrc` |
| pnpm | 12 | Fijado en `packageManager`. Rechaza versiones publicadas hace menos de un día (`minimumReleaseAge`). Solo Prisma puede correr scripts de instalación (`allowBuilds`). |
| TypeScript | 6.0 | TypeScript 7 todavía no lo soportan NestJS ni Swagger. |
| NestJS | 12 (ESM) | Imports relativos con extensión `.js`. |
| Prisma | 7 | Generador `prisma-client` (cliente en `apps/api/src/generated`), adaptador `@prisma/adapter-pg`, URL en `prisma.config.ts`. |
| React / Vite / Tailwind | 19 / 8 / 4 | |
| shadcn/ui | 4, estilo `radix-nova` | Componentes en `packages/ui/src/components`, íconos Phosphor. |
| Motion / vite-plugin-pwa | 14 / 2 | |
| Pruebas / lint | Vitest 5 / oxlint | oxlint es el linter de las plantillas actuales de Vite y NestJS; una sola configuración en la raíz. |

`packages/shared` se compila a `dist/` para la API. Las apps de Vite leen su código fuente directo con la condición de exports `@zarape/source`, sin compilar antes.

## Pendiente de confirmar

- Proveedores de despliegue y de fotos.
- Herramienta de tareas del monorepo (pnpm solo o pnpm + Turborepo).
