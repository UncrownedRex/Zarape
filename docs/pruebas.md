# Pruebas de El Zarape (entregable 15)

Cómo se prueba el sistema y qué resultado dio la última corrida. Se corre con `pnpm test` desde la raíz; las e2e necesitan `TEST_DATABASE_URL` (ver `CLAUDE.md`).

## Resultado (16 nov 2026)

| Paquete | Archivos | Pruebas | Resultado |
|---|---|---|---|
| `packages/shared` | 7 | 38 | Todas pasan |
| `apps/api` | 10 | 92 | Todas pasan |

También pasan `pnpm typecheck`, `pnpm lint` y `pnpm build` (las tres apps generan su manifest y su service worker).

## Unitarias

| Qué | Archivo | Requerimiento |
|---|---|---|
| Ticket: subtotal, IVA y total a dos decimales | `packages/shared/src/order.test.ts` | RF09, RF10 |
| Comanda: agregar, cantidad +/−, eliminar | `packages/shared/src/comanda.test.ts` | RF09 |
| Tarjeta: Luhn, marca, vencimiento, CVV | `packages/shared/src/card.test.ts` | RF13, RF17 |
| Contraseña del cliente | `packages/shared/src/password.test.ts` | RF17 |
| Distancia y orden por cercanía | `packages/shared/src/geo.test.ts` | RF19 |
| Flujo de estatus de la comanda | `packages/shared/src/status.test.ts` | RF15 |
| Saludo por horario | `packages/shared/src/greeting.test.ts` | RF16 |
| Guards de JWT, roles y cliente | `apps/api/src/auth/guards.spec.ts` | RF01, RF16 |
| Login de empleado, contraseña aleatoria de 12 caracteres | `apps/api/src/auth/*.spec.ts` | RF01, RF03 |
| Regla de eliminar (borrar o dar de baja) | `apps/api/src/common/deletion.spec.ts` | RF02–RF06 |
| Simulador de pago | `apps/api/src/payments/simulator.spec.ts` | RF12 |

## Integración (e2e, API real contra PostgreSQL)

| Archivo | Qué recorre |
|---|---|
| `apps/api/test/admin-catalogs.e2e.spec.ts` | Módulo I: login, catálogos, búsquedas, regla de eliminar. |
| `apps/api/test/orders.e2e.spec.ts` | Módulo II: menú público, comanda, pago aprobado y rechazado, turno, consultas, cocina, turnos y avisos por Socket.IO. |
| `apps/api/test/drive-thru.e2e.spec.ts` | Módulo III y dashboard: registro, login, sesiones separadas, perfil, recordar contraseña, pedido, entrega con QR, calificación, indicadores, gastos de mercadeo y baja del cliente. |

## Pruebas funcionales en navegador

Recorridas a mano en Chrome contra la API local:

| Flujo | Resultado |
|---|---|
| Cocina: una comanda nueva avanza de Nuevas a En cocina con un toque | Pasa |
| Turnos: al marcar lista entra la carta con "¡Lotería!" y el turno pasa a Listos | Pasa |
| Gestión: consulta de comandas y dashboard con ventas de muestra | Pasa |
| Drive thru: pantallas de entrar y de recordar contraseña | Pasa |

## Pendiente

- Auditoría Lighthouse de las tres apps (meta: 90 o más en rendimiento y accesibilidad) sobre la versión desplegada.
- Recorrido en teléfono real: ubicación (sucursal cercana), cámara de ventanilla e instalación de la PWA.