# El socket ya deja entrar a las salas

- **Fecha:** 2026-11-16
- **Autor:** Daniel Ojeda Luna
- **Tipo:** fixed
- **Módulo:** II POS sitio
- **Requerimientos:** RF14, RF15

## Qué cambió

- El `join` del gateway de Socket.IO lleva `@Public()`. El guard global de JWT lee cabeceras HTTP, que un socket no tiene, así que el `join` nunca respondía y ninguna pantalla entraba a su sala.
- La sala de cocina sigue pidiendo el JWT de un empleado en el handshake (`auth.token`); eso lo revisa el propio gateway.
- Prueba e2e con un cliente real de Socket.IO: turnos entra sin sesión, cocina solo con JWT, y el pago avisa a las dos salas.

## Por qué

Cocina y la pantalla de turnos dependen del aviso en vivo (RF14, RF15). Las e2e solo probaban REST y el fallo no se veía.

## Archivos

- `apps/api/src/realtime/realtime.gateway.ts`
- `apps/api/test/orders.e2e.spec.ts`, `apps/api/package.json`, `pnpm-lock.yaml`
- `docs/arquitectura.md`