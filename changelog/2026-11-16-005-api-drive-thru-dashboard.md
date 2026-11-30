# API del Módulo III y del dashboard

- **Fecha:** 2026-11-16
- **Autor:** Daniel Ojeda Luna
- **Tipo:** added
- **Módulo:** III Drive thru
- **Requerimientos:** RF16, RF17, RDF1701, RDF1702, RF19, RF20, Dashboard

## Qué cambió

- **Cliente (RF16, RF17):** `POST /api/customers` (registro), `POST /api/customers/login`, `POST /api/customers/password-recovery` y `GET/PATCH/DELETE /api/customers/me`. La contraseña sigue la regla de RF17 (`passwordError` en `packages/shared`). De la tarjeta solo se guardan titular, marca, últimos 4 y vencimiento. Darse de baja solo cambia el estatus (RDF1702).
- **Recordar contraseña:** el perfil no tiene correo; la identidad se confirma con usuario, teléfono y últimos 4 de la tarjeta.
- **Sesiones separadas:** el JWT del cliente lleva `kind: 'CUSTOMER'`. Las rutas `@CustomerOnly()` son del cliente; todas las demás con sesión son solo de empleados.
- **Ordenar (RF19):** `POST /api/orders/drive-thru` crea la comanda `DRIVE_THRU` y la cobra a la tarjeta guardada (pide el CVV) o a otra tarjeta completa. Las sucursales públicas ya traían coordenadas; `sortByDistance` en `packages/shared` las ordena por cercanía.
- **Revisar pedido (RF20):** `GET /api/orders/mine`. La comanda ahora trae sucursal, nombre del cliente y calificación. `POST /api/orders/mine/:id/rating` califica un pedido entregado.
- **Dashboard:** `GET /api/dashboard` (periodo y sucursal) con ventas, ticket promedio, sucursal, canal, día, hora, productos más vendidos, estatus, tiempos de preparación y entrega, clientes, mercadeo (gasto, costo por cliente nuevo, ROI) y satisfacción. CRUD de `GET/POST/PATCH/DELETE /api/marketing-expenses`. Solo `ADMIN`.
- **BD:** `customer.created_at` (migración `20261116000000_customer_created_at`), para contar clientes nuevos.
- **Pruebas:** e2e del Módulo III y del dashboard; unitarias de contraseña y distancia.

## Por qué

Presentación (7 dic): Módulo III completo y dashboard. Primero la API, para que las apps tengan contra qué trabajar.

## Archivos

- `apps/api/src/customers/`, `apps/api/src/dashboard/`, `apps/api/src/orders/`, `apps/api/src/payments/simulator.ts`
- `apps/api/src/auth/` (`session.ts`, `decorators.ts`, `roles.guard.ts`, `jwt.guard.ts`)
- `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261116000000_customer_created_at/`
- `apps/api/test/drive-thru.e2e.spec.ts`
- `packages/shared/src/password.ts`, `packages/shared/src/geo.ts` y sus pruebas