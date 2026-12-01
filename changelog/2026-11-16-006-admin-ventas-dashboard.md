# Gestión: comandas, pagos, mercadeo y dashboard

- **Fecha:** 2026-11-16
- **Autor:** Daniel Ojeda Luna
- **Tipo:** added
- **Módulo:** Dashboard
- **Requerimientos:** RF10, RDF1002, RF11, RDF1102, RF13, RDF130102, Dashboard

## Qué cambió

- **Comandas (RDF1002):** `/orders` busca por rango de días o de total (también por estatus, canal y sucursal) e imprime los resultados.
- **Detalle (RDF1102):** `/orders/:id` muestra id de comanda, id de producto, cantidad, precio y total, con IVA y total a pagar, e imprime.
- **Pagos (RDF130102):** `/payments` busca por rango de fechas o de cantidad e imprime. Solo titular, marca, últimos 4 y vencimiento.
- **Mercadeo:** `/marketing`, alta, cambio y baja de lo invertido por campaña.
- **Dashboard:** `/dashboard` por periodo y sucursal: ventas, comandas, ticket promedio, satisfacción, ventas por día, canales, lo más vendido, horas de mayor demanda, sucursales, tiempos de preparación y entrega, estatus, clientes y retorno del gasto de mercadeo. Se imprime.
- **Navegación:** grupo "Ventas" en la barra lateral y en el inicio.
- **UI:** `chart` de shadcn (Recharts) en `packages/ui`; `CatalogPage` acepta consultas sin botón de alta.

## Por qué

RF10–RF13 piden consultar comandas, detalle y pagos con impresión; los lineamientos del profesor piden un dashboard para administrar la venta y distribución.

## Archivos

- `apps/admin/src/pages/` (`Dashboard.tsx`, `Orders.tsx`, `OrderDetail.tsx`, `Payments.tsx`, `Marketing.tsx`, `Home.tsx`)
- `apps/admin/src/App.tsx`, `apps/admin/src/components/` (`menu.ts`, `AppShell.tsx`, `catalog/CatalogPage.tsx`, `catalog/RowActions.tsx`)
- `apps/admin/src/lib/` (`types.ts`, `format.ts`, `usePrintedAt.ts`), `apps/admin/package.json`
- `packages/ui/src/components/chart.tsx`, `packages/ui/package.json`, `pnpm-lock.yaml`