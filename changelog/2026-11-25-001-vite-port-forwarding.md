# Permitir acceso por puertos reenviados de VS Code en Vite

- **Fecha:** 2026-11-25
- **Autor:** Daniel Ojeda Luna
- **Tipo:** changed
- **Módulo:** Transversal
- **Requerimientos:** NF01, NF02

## Qué cambió

- Se agregaron `host: true` y `allowedHosts: true` en `server` y `preview` de los `vite.config.ts` de `admin`, `pos` y `drive-thru`.

## Por qué

Vite 8 bloquea peticiones cuyo encabezado `Host` no sea `localhost` (devuelve 403), lo que impedía abrir las apps mediante reenvío de puertos de VS Code (Dev Tunnels) o desde otros dispositivos en la red.

## Archivos

- `apps/admin/vite.config.ts`
- `apps/pos/vite.config.ts`
- `apps/drive-thru/vite.config.ts`
