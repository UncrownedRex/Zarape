# Changelog de El Zarape

Historial de todo lo que se hace y se modifica en el proyecto. Un archivo por cambio.

## Convención de nombre

```
AAAA-MM-DD-NNN-slug.md
```

- `AAAA-MM-DD`: fecha del cambio.
- `NNN`: consecutivo del día (`001`, `002`, ...). Evita choques si varios hacen cambios el mismo día.
- `slug`: descripción corta en minúsculas con guiones (`login-gestion`, `catalogo-sucursales`).

Ejemplo: `2026-11-08-001-inicializacion.md`

## Plantilla

```markdown
# <Título del cambio>

- **Fecha:** AAAA-MM-DD
- **Autor:** <nombre>
- **Tipo:** added | changed | fixed | removed | docs | chore
- **Módulo:** I Gestión | II POS sitio | III Drive thru | Dashboard | PWA | Transversal | Docs
- **Requerimientos:** RFxx, NFxx (si aplica)

## Qué cambió

<Descripción breve.>

## Por qué

<Motivo o requerimiento que lo pide.>

## Archivos

- `ruta/al/archivo`
```

## Reglas

- Un cambio nuevo = archivo nuevo. No reescribir entradas viejas (solo corregir redacción).
- Siempre agregar la línea al índice de abajo, la más nueva arriba.

## Índice

| Fecha | Entrada | Resumen |
|---|---|---|
| 2026-12-01 | [001-fotos-reales](2026-12-01-001-fotos-reales.md) | Fotos reales (webp 4:3) para los 9 alimentos, 4 bebidas, 4 combos y 3 sucursales; el seed reemplaza los dibujos de muestra en BD existentes. |
| 2026-11-28 | [002-marca-y-tablas-gestion](2026-11-28-002-marca-y-tablas-gestion.md) | Marca más visible en la cabecera de Gestión y estilo Lotería para las tablas. |
| 2026-11-25 | [001-vite-port-forwarding](2026-11-25-001-vite-port-forwarding.md) | `host: true` y `allowedHosts: true` en Vite para usar reenvío de puertos de VS Code y red local. |
| 2026-11-16 | [012-lighthouse-admin-pos](2026-11-16-012-lighthouse-admin-pos.md) | Lighthouse de gestión y del pos en local: 100 en rendimiento y en accesibilidad. |
| 2026-11-16 | [011-lighthouse-drive-thru](2026-11-16-011-lighthouse-drive-thru.md) | Lighthouse del drive thru en local: rendimiento 96, accesibilidad 100. |
| 2026-11-16 | [010-pruebas-navegador](2026-11-16-010-pruebas-navegador.md) | Recorrido automático en navegador del drive thru, cocina y ventanilla (lectura real del QR): todo pasa. |
| 2026-11-16 | [009-pruebas](2026-11-16-009-pruebas.md) | `docs/pruebas.md` con los resultados de pruebas; unitarias del guard para la sesión del cliente. |
| 2026-11-16 | [008-app-drive-thru](2026-11-16-008-app-drive-thru.md) | App del drive thru: login, registro, perfil, ordenar por sucursal cercana, pago, QR y seguimiento del pedido; seed con cliente y ventas de muestra. |
| 2026-11-16 | [007-ventanilla](2026-11-16-007-ventanilla.md) | Ventanilla (`/pickup`) en `apps/pos`: lee el QR con la cámara y marca el pedido como entregado. |
| 2026-11-16 | [006-admin-ventas-dashboard](2026-11-16-006-admin-ventas-dashboard.md) | Gestión: consulta e impresión de comandas, detalle y pagos, gastos de mercadeo y dashboard con gráficas. |
| 2026-11-16 | [005-api-drive-thru-dashboard](2026-11-16-005-api-drive-thru-dashboard.md) | API del Módulo III (registro, login, perfil, pedido del drive thru, calificación) y del dashboard con gastos de mercadeo. |
| 2026-11-16 | [004-cocina-y-turnos](2026-11-16-004-cocina-y-turnos.md) | Cocina (`/kitchen`) y pantalla de turnos (`/tickets`) en `apps/pos`: columnas por estado, aviso en vivo, campana y carta de "¡Lotería!". |
| 2026-11-16 | [003-socket-join-publico](2026-11-16-003-socket-join-publico.md) | El `join` del socket ya responde: el guard global de JWT lo bloqueaba. Prueba e2e del socket. |
| 2026-11-16 | [002-kiosko](2026-11-16-002-kiosko.md) | Kiosko en `apps/pos`: menú en cartas, comanda tipo ticket, pago simulado, turno con QR y menú disponible sin conexión. |
| 2026-11-16 | [001-api-modulo-en-sitio](2026-11-16-001-api-modulo-en-sitio.md) | API del Módulo II: menú público, comanda con pago simulado y turno, cola de cocina, pantalla de turnos, búsqueda de comandas y pagos, avisos por socket. |
| 2026-11-11 | [002-admin-tunel-vscode](2026-11-11-002-admin-tunel-vscode.md) | El dev server del admin acepta hosts `*.devtunnels.ms` para compartir por el túnel de VS Code. |
| 2026-11-11 | [001-login-loteria-pwa](2026-11-11-001-login-loteria-pwa.md) | Login de marca con cartas y zarape, componentes de Lotería en `packages/ui`, saludo por horario e íconos PNG de la PWA. |
| 2026-11-10 | [010-ruta-health](2026-11-10-010-ruta-health.md) | `CLAUDE.md`: la salud de la API está en `/api/health` (ya no `/api/salud`). |
| 2026-11-10 | [009-gestion-con-loteria](2026-11-10-009-gestion-con-loteria.md) | Pantallas de Gestión pasadas a los tokens de Lotería (login sobre la mesa, menú activo en maíz, estados y combos). |
| 2026-11-10 | [008-identidad-loteria](2026-11-10-008-identidad-loteria.md) | Identidad nueva "Lotería": carta número 1 con jarrito y zarape, temas papel y mesa, Ultra + Libre Franklin. |
| 2026-11-10 | [007-skill-frontend-design](2026-11-10-007-skill-frontend-design.md) | Skill oficial `frontend-design` de Anthropic para que el diseño salga con carácter y no genérico. |
| 2026-11-10 | [006-convenciones-claude-md](2026-11-10-006-convenciones-claude-md.md) | Sección "Convenciones" en CLAUDE.md (idioma, ramas, Conventional Commits, glosario) y estados de comanda en inglés. |
| 2026-11-10 | [005-codigo-en-ingles](2026-11-10-005-codigo-en-ingles.md) | Código, BD, rutas REST y env en inglés (Branch, Employee, Food…); migraciones juntas en una inicial; UI y docs siguen en español. |
| 2026-11-10 | [004-admin-modulo-gestion](2026-11-10-004-admin-modulo-gestion.md) | Intranet del Módulo I: login, rutas por rol, menú de gestión y pantallas de los catálogos con búsqueda, alta, edición, baja e impresión. |
| 2026-11-10 | [003-api-modulo-gestion](2026-11-10-003-api-modulo-gestion.md) | API del Módulo I: login de empleado con JWT y roles, CRUD y búsqueda de los catálogos con regla de baja, fotos, seed y pruebas e2e. |
| 2026-11-10 | [002-script-logos-esm](2026-11-10-002-script-logos-esm.md) | El script de logos vuelve a correr como módulo ES (`import` en vez de `require`). |
| 2026-11-10 | [001-herramientas-de-ia](2026-11-10-001-herramientas-de-ia.md) | Skills y MCP oficiales para Claude Code (shadcn, Prisma, Motion, Chrome DevTools), fijados por versión. |
| 2026-11-08 | [011-nombres-de-apps](2026-11-08-011-nombres-de-apps.md) | Apps renombradas a inglés estándar: `gestion` → `admin`, `en-sitio` → `pos`. |
| 2026-11-08 | [010-esqueleto-monorepo](2026-11-08-010-esqueleto-monorepo.md) | Monorepo con pnpm: API NestJS + Prisma + Socket.IO, tres apps React + Vite + PWA, tema shadcn de la marca y cálculo de la comanda con pruebas. |
| 2026-11-08 | [009-iconos-phosphor](2026-11-08-009-iconos-phosphor.md) | Íconos de la UI con Phosphor (pesos regular, fill, duotone y bold); sin GSAP. |
| 2026-11-08 | [008-asa-encimada-en-mono](2026-11-08-008-asa-encimada-en-mono.md) | Jarro mono: el asa se oculta dentro del cuerpo y ya no se ve encima de las franjas. |
| 2026-11-08 | [007-asa-del-jarro](2026-11-08-007-asa-del-jarro.md) | El asa del jarro ya no asoma del cuerpo en ninguna variante. |
| 2026-11-08 | [006-jarro-envuelto-en-zarape](2026-11-08-006-jarro-envuelto-en-zarape.md) | Isotipo final: jarrito de barro envuelto en zarape, con variantes claro, oscuro, maskable y mono. |
| 2026-11-08 | [005-isotipo-jarro](2026-11-08-005-isotipo-jarro.md) | Isotipo nuevo: jarro de café de olla con franja de zarape. |
| 2026-11-08 | [004-ui-shadcn-y-motion](2026-11-08-004-ui-shadcn-y-motion.md) | UI con shadcn + Tailwind v4 + Motion; isotipo en revisión; seguridad de tarjetas confirmada. |
| 2026-11-08 | [003-back-end-y-modelo-de-datos](2026-11-08-003-back-end-y-modelo-de-datos.md) | NestJS + PostgreSQL + Socket.IO en monorepo; arquitectura y modelo de datos en `docs/`. |
| 2026-11-08 | [002-branding-y-decisiones](2026-11-08-002-branding-y-decisiones.md) | Identidad de marca nueva en `branding/`, tres apps separadas y CLAUDE.md con el detalle de RF. |
| 2026-11-08 | [001-inicializacion](2026-11-08-001-inicializacion.md) | Se crea CLAUDE.md con el contexto de `requirements/` y la carpeta `changelog/`. |
