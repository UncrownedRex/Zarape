# Cocina y pantalla de turnos del Módulo II

- **Fecha:** 2026-11-16
- **Autor:** Daniel Ojeda Luna
- **Tipo:** added
- **Módulo:** II POS sitio
- **Requerimientos:** RF01, RF14, RF15, NF03

## Qué cambió

- **Cocina (RF15):** `/kitchen` en `apps/pos`, con sesión de empleado (`ADMIN` o `KITCHEN`). Tres columnas por estado: Nuevas, En cocina y Listas. Cada comanda es una carta con su turno, canal, tiempo de espera y productos; un botón la pasa al siguiente estado (Empezar, Marcar lista, Entregar). Las del drive thru listas se entregan en ventanilla.
- **Turnos (RF14):** `/tickets`, sin sesión. Muestra los turnos en preparación y los listos como cartas. Cuando cocina marca una comanda como lista, la carta entra grande con volteo, suena la campana y se lee "¡Lotería! La 042 ya está lista. Pasa a recogerla."
- **Tiempo real:** `useBranchRoom` entra a la sala de la sucursal por Socket.IO y vuelve a pedir la lista por REST con cada aviso y al reconectar. Sin conexión en vivo, la pantalla lo dice.
- **Sonido:** campana hecha con Web Audio (sin archivo, funciona sin conexión). Si el navegador no deja sonar, aparece "Activar sonido". En cocina suena cada comanda nueva.
- **Login del personal:** formulario en papel sobre la mesa; la sesión se guarda en la tableta hasta "Salir".
- **Sucursal:** el selector de sucursal del kiosko pasó a `BranchPicker` y lo usan las tres pantallas.
- **UI compartida:** `OrderStatusBadge` y `ORDER_STATUS` (color, texto e ícono de cada estado) en `packages/ui`.
- **PWA:** atajos del manifest a Cocina y Turnos; en desarrollo Vite manda `/socket.io` a la API.

## Por qué

Segundo avance (2 dic): Módulo II completo. Con esto queda el flujo kiosko → cocina → turnos; falta la ventanilla.

## Archivos

- `apps/pos/src/kitchen/`, `apps/pos/src/tickets/`, `apps/pos/src/staff/`, `apps/pos/src/components/`
- `apps/pos/src/lib/` (`api.ts`, `realtime.ts`, `chime.ts`, `branch.ts`, `format.ts`, `types.ts`)
- `apps/pos/src/App.tsx`, `apps/pos/src/kiosk/Kiosk.tsx`, `apps/pos/vite.config.ts`, `apps/pos/package.json`
- `packages/ui/src/components/order-status.tsx`
- `docs/arquitectura.md`, `CLAUDE.md`