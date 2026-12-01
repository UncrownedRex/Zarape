# App del drive thru (Módulo III)

- **Fecha:** 2026-11-16
- **Autor:** Daniel Ojeda Luna
- **Tipo:** added
- **Módulo:** III Drive thru
- **Requerimientos:** RF16, RF17, RDF1701, RDF1702, RF18, RF19, RF20, NF03

## Qué cambió

- **Entrar (RF16):** login con usuario y contraseña, "Registrarme" y "Recordar contraseña". Con datos incorrectos: "Usuario o contraseña incorrectos."; al entrar, el inicio saluda por horario y nombre.
- **Registro y perfil (RF17):** acceso, datos personales, medio de pago y su dirección, todo obligatorio. La contraseña marca cada regla conforme se cumple. En el perfil se modifica todo excepto el ID; "Darme de baja" pide confirmación.
- **Menú (RF18):** Perfil, Ordenar y Revisar pedido, en el inicio y en la barra inferior.
- **Ordenar (RF19):** sucursales de la más cercana a la más lejana (Geolocation, `useGeolocation` en `packages/ui`), menú por Alimentos, Bebidas y Combos, ticket con cantidad +/−, pago con la tarjeta guardada (CVV) o con otra, y QR de la compra.
- **Revisar pedido (RF20):** lista de pedidos y detalle con el QR, el estatus en vivo (Socket.IO) y la calificación de 1 a 5 al recogerlo.
- **PWA:** menú, sucursales y fotos disponibles sin conexión; perfil, pedidos y pago solo por red, con aviso.
- **Datos de prueba:** el seed crea al cliente `cliente` y un gasto de mercadeo; `db:demo` genera tres semanas de ventas para el dashboard.

## Por qué

Presentación (7 dic): Módulo III completo.

## Archivos

- `apps/drive-thru/src/` (`App.tsx`, `main.tsx`, `session.tsx`, `comanda.tsx`, `pages/`, `components/`, `lib/`)
- `apps/drive-thru/vite.config.ts`, `apps/drive-thru/package.json`, `pnpm-lock.yaml`
- `packages/ui/src/hooks/use-geolocation.ts`
- `apps/api/prisma/seed.ts`, `apps/api/prisma/demo.ts`, `apps/api/package.json`, `apps/api/.env.example`, `apps/api/test/drive-thru.e2e.spec.ts`
- `docs/arquitectura.md`, `docs/modelo-de-datos.md`, `CLAUDE.md`