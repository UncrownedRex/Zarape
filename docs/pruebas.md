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

Recorrido automático con Playwright sobre Chrome, contra la API local (teléfono de 412 px para el drive thru, tableta para el pos). Sin errores en consola.

| Flujo | Requerimiento | Resultado |
|---|---|---|
| Login con datos incorrectos: "Usuario o contraseña incorrectos." | RF16 | Pasa |
| Login correcto: saludo por horario y nombre | RF16 | Pasa |
| Sucursales de la más cercana a la más lejana (ubicación simulada en el centro de León: primero Centro) | RF19 | Pasa |
| Menú por categorías, agregar, ticket con total, IVA y total a pagar | RF19 | Pasa |
| Pago con la tarjeta guardada y QR de la compra | RF19 | Pasa |
| Lista de pedidos y perfil | RF17, RF20 | Pasa |
| Cocina: login del personal; el pedido avanza de Nuevas a En cocina y a Listas | RF15 | Pasa |
| El cliente ve "¡Lotería! La 003 ya está lista" sin recargar | RF14, RF20 | Pasa |
| Ventanilla: la cámara lee el QR del cliente, abre el pedido y "Entregar" lo deja entregado | RF20 | Pasa |
| El cliente ve "Entregado" sin recargar y califica con 5 estrellas | RF20 | Pasa |

Recorridas a mano en Chrome: cocina y pantalla de turnos (carta de "¡Lotería!"), consulta de comandas y dashboard de gestión con ventas de muestra.
## Lighthouse

Sobre el build de producción servido en local (`pnpm --filter @zarape/<app> preview`), Lighthouse 13.6. Drive thru en modo móvil; gestión y pos en escritorio (intranet y tableta). Meta: 90 o más.

| App | Página | Rendimiento | Accesibilidad | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| Drive thru | `/login` | 96 | 100 | 2.6 s | 80 ms | 0.026 |
| Gestión | `/login` | 100 | 100 | 0.7 s | 0 ms | 0 |
| Pos (kiosko) | `/?branch=1` | 100 | 100 | 0.6 s | 0 ms | 0.001 |

## Pendiente

- Repetir Lighthouse sobre la versión desplegada (HTTPS y red real) y en pantallas con sesión.
- Recorrido en teléfono y tableta reales: permiso de ubicación, cámara física de la ventanilla e instalación de la PWA (en las pruebas la ubicación y la cámara son simuladas).