import { ChartBarIcon, MagnifyingGlassIcon, PrinterIcon, StarIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Alert, AlertDescription, AlertTitle } from '@zarape/ui/components/alert';
import { Button } from '@zarape/ui/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@zarape/ui/components/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@zarape/ui/components/chart';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/auth/session';
import { SelectField, TextField } from '@/components/catalog/fields';
import { useOptions } from '@/components/catalog/useCatalog';
import { api, ApiError, withFilters } from '@/lib/api';
import { CHANNEL_LABELS, formatDateTime, formatDay, formatPrice, localDay } from '@/lib/format';
import type { Branch, Dashboard as DashboardData } from '@/lib/types';
import { usePrintedAt } from '@/lib/usePrintedAt';

const salesChart = { total: { label: 'Ventas', color: 'var(--chart-1)' } } satisfies ChartConfig;
const hoursChart = { orders: { label: 'Comandas', color: 'var(--chart-2)' } } satisfies ChartConfig;
const TYPE_LABELS = { FOOD: 'Alimento', DRINK: 'Bebida', COMBO: 'Combo' } as const;

const count = new Intl.NumberFormat('es-MX');
const minutes = (value: number | null) => (value === null ? 'Sin datos' : `${count.format(value)} min`);
const percent = (value: number | null) => (value === null ? 'Sin datos' : `${count.format(Math.round(value * 100))}%`);
const hour = (value: number) => `${value}:00`;

function Tile({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border bg-card p-4 print:break-inside-avoid">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-heading text-2xl tabular-nums">{value}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Barra horizontal con su etiqueta y su valor: sucursales, canales y productos. */
function Share({ label, value, detail, ratio }: { label: string; value: string; detail?: string; ratio: number }) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="tabular-nums">
          {value}
          {detail && <span className="text-muted-foreground"> · {detail}</span>}
        </span>
      </div>
      <div className="h-2 rounded-full bg-secondary" aria-hidden>
        <div className="h-full origin-left rounded-full bg-chile" style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </li>
  );
}

function Panel({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={`print:break-inside-avoid print:shadow-none ${className ?? ''}`}>
      <CardHeader>
        <CardTitle className="font-heading text-xl">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const empty = <p className="py-6 text-center text-muted-foreground">Sin ventas en este periodo.</p>;

/** Dashboard de administración: venta y distribución del producto (lineamientos del profesor). */
export function Dashboard() {
  const { employee } = useAuth();
  const printedAt = usePrintedAt();
  const branches = useOptions<Branch>('/branches');
  const [draft, setDraft] = useState({ from: localDay(29), to: localDay(), branchId: '' });
  const [filters, setFilters] = useState(draft);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    api<DashboardData>('GET', withFilters('/dashboard', filters)).then(
      (found) => {
        if (!current) return;
        setData(found);
        setError(null);
        setLoading(false);
      },
      (e: unknown) => {
        if (!current) return;
        setError(e instanceof ApiError ? e.message : 'No pudimos cargar el dashboard.');
        setLoading(false);
      },
    );
    return () => {
      current = false;
    };
  }, [filters]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setFilters({ ...draft });
  }

  const branchName = branches.find((b) => String(b.id) === filters.branchId)?.name ?? 'Todas las sucursales';
  const top = (values: number[]) => Math.max(1, ...values);

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado impreso */}
      <header className="hidden items-center gap-4 border-b-4 border-double border-tinta pb-3 print:flex">
        <img src="/jarro.svg" alt="" className="size-12" />
        <div className="flex flex-1 flex-col">
          <p className="font-heading text-xl">El Zarape · Dashboard</p>
          <p className="text-sm">
            {formatDay(filters.from)} – {formatDay(filters.to)} {filters.to.slice(0, 4)} · {branchName}
          </p>
        </div>
        <p className="text-right text-xs">
          {formatDateTime(printedAt)}
          <br />
          Imprimió: {employee?.username}
        </p>
      </header>

      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-sm border-2 border-tinta bg-papel">
            <ChartBarIcon size={24} />
          </span>
          <div>
            <h1 className="font-heading text-3xl">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Cómo se vende y cómo se entrega.</p>
          </div>
        </div>
        <Button variant="outline" size="lg" onClick={() => window.print()} disabled={!data}>
          <PrinterIcon data-icon="inline-start" />
          Imprimir
        </Button>
      </div>

      <form onSubmit={submit} role="search" aria-label="Periodo del dashboard" className="flex flex-wrap items-end gap-3 rounded-lg bg-secondary p-4 print:hidden">
        <TextField label="Desde" type="date" required value={draft.from} max={draft.to} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="w-40" />
        <TextField label="Hasta" type="date" required value={draft.to} min={draft.from} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="w-40" />
        <SelectField
          label="Sucursal"
          value={draft.branchId || 'ALL'}
          onChange={(b) => setDraft({ ...draft, branchId: b === 'ALL' ? '' : b })}
          options={[{ value: 'ALL', label: 'Todas' }, ...branches.map((b) => ({ value: String(b.id), label: b.name }))]}
          className="w-52"
        />
        <Button type="submit" size="lg">
          <MagnifyingGlassIcon data-icon="inline-start" />
          Ver periodo
        </Button>
      </form>

      {error && (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertTitle>No pudimos cargar el dashboard</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!data ? (
        !error && <Skeleton className="h-96 w-full" />
      ) : (
        <div className={`flex flex-col gap-6 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
          <section aria-label="Ventas" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Ventas" value={formatPrice(data.sales.total)} hint="Comandas pagadas, con IVA" />
            <Tile label="Comandas pagadas" value={count.format(data.sales.orders)} />
            <Tile label="Ticket promedio" value={formatPrice(data.sales.averageTicket)} />
            <Tile
              label="Satisfacción"
              value={
                data.satisfaction.average === null ? (
                  'Sin datos'
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <StarIcon weight="fill" className="size-6 text-aviso" aria-hidden />
                    {data.satisfaction.average} de 5
                  </span>
                )
              }
              hint={`${count.format(data.satisfaction.count)} ${data.satisfaction.count === 1 ? 'calificación' : 'calificaciones'}`}
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Ventas por día" className="lg:col-span-2">
              {data.byDay.length === 0 ? (
                empty
              ) : (
                <ChartContainer config={salesChart} className="aspect-auto h-64 w-full">
                  <BarChart accessibilityLayer data={data.byDay} margin={{ left: 8, right: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={formatDay} />
                    <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={(value: number) => `$${count.format(value)}`} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          labelFormatter={(value) => formatDay(String(value))}
                          formatter={(value) => <span className="font-semibold tabular-nums">{formatPrice(Number(value))}</span>}
                        />
                      }
                    />
                    <Bar dataKey="total" fill="var(--color-total)" radius={3} maxBarSize={48} isAnimationActive={false} />
                  </BarChart>
                </ChartContainer>
              )}
            </Panel>

            <Panel title="Canales" description="Dónde se pide.">
              {data.byChannel.length === 0 ? (
                empty
              ) : (
                <ul className="flex flex-col gap-4">
                  {data.byChannel.map((row) => (
                    <Share
                      key={row.channel}
                      label={CHANNEL_LABELS[row.channel]}
                      value={formatPrice(row.total)}
                      detail={`${count.format(row.orders)} comandas`}
                      ratio={row.total / top(data.byChannel.map((x) => x.total))}
                    />
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Lo más vendido" description="Piezas vendidas por producto.">
              {data.topProducts.length === 0 ? (
                empty
              ) : (
                <ol className="flex flex-col gap-3">
                  {data.topProducts.map((row) => (
                    <Share
                      key={`${row.type}-${row.name}`}
                      label={row.name}
                      value={`${count.format(row.quantity)} pzas`}
                      detail={`${TYPE_LABELS[row.type]} · ${formatPrice(row.total)}`}
                      ratio={row.quantity / top(data.topProducts.map((x) => x.quantity))}
                    />
                  ))}
                </ol>
              )}
            </Panel>

            <div className="flex flex-col gap-6">
              <Panel title="Horas de mayor demanda" description="Comandas por hora del día.">
                {data.byHour.length === 0 ? (
                  empty
                ) : (
                  <ChartContainer config={hoursChart} className="aspect-auto h-48 w-full">
                    <BarChart accessibilityLayer data={data.byHour} margin={{ left: 8, right: 8 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="hour" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={hour} />
                      <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                      <ChartTooltip content={<ChartTooltipContent labelFormatter={(value) => hour(Number(value))} />} />
                      <Bar dataKey="orders" fill="var(--color-orders)" radius={3} maxBarSize={48} isAnimationActive={false} />
                    </BarChart>
                  </ChartContainer>
                )}
              </Panel>

              <Panel title="Sucursales">
                {data.byBranch.length === 0 ? (
                  empty
                ) : (
                  <ul className="flex flex-col gap-4">
                    {data.byBranch.map((row) => (
                      <Share
                        key={row.branchId}
                        label={row.name}
                        value={formatPrice(row.total)}
                        detail={`${count.format(row.orders)} comandas`}
                        ratio={row.total / top(data.byBranch.map((x) => x.total))}
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>

          <section aria-labelledby="operation-title" className="flex flex-col gap-3">
            <h2 id="operation-title" className="font-heading text-xl">
              Operación
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Tile label="Tiempo de preparación" value={minutes(data.operation.prepMinutes)} hint="De pagada a lista" />
              <Tile label="Tiempo de entrega" value={minutes(data.operation.pickupMinutes)} hint="De lista a entregada" />
              <div className="rounded-lg border bg-card p-4 sm:col-span-2 print:break-inside-avoid">
                <p className="text-sm text-muted-foreground">Comandas por estatus</p>
                {data.byStatus.length === 0 ? (
                  <p className="font-heading text-2xl">Sin datos</p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                    {data.byStatus.map((row) => (
                      <li key={row.status} className="flex items-center gap-2">
                        <OrderStatusBadge status={row.status} />
                        <span className="font-semibold tabular-nums">{count.format(row.count)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="customers-title" className="flex flex-col gap-3">
            <h2 id="customers-title" className="font-heading text-xl">
              Clientes y mercadeo
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Tile label="Clientes registrados" value={count.format(data.customers.registered)} hint="Activos en el drive thru" />
              <Tile label="Clientes nuevos" value={count.format(data.customers.newInPeriod)} hint="Registrados en el periodo" />
              <Tile label="Recompra" value={count.format(data.customers.repeat30d)} hint="Con 2 o más pedidos en 30 días" />
              <Tile label="Gasto de mercadeo" value={formatPrice(data.marketing.spend)} hint="Campañas del periodo" />
              <Tile
                label="Costo por cliente nuevo"
                value={data.marketing.costPerNewCustomer === null ? 'Sin datos' : formatPrice(data.marketing.costPerNewCustomer)}
              />
              <Tile label="Retorno de la inversión" value={percent(data.marketing.roi)} hint="(ventas − gasto) ÷ gasto" />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
