import { CarIcon, EyeIcon, ReceiptIcon, StorefrontIcon } from '@phosphor-icons/react';
import type { Channel, OrderStatus } from '@zarape/shared';
import { Button } from '@zarape/ui/components/button';
import { ORDER_STATUS, OrderStatusBadge } from '@zarape/ui/components/order-status';
import { useState } from 'react';
import { Link } from 'react-router';
import { CatalogPage } from '@/components/catalog/CatalogPage';
import { CatalogTable } from '@/components/catalog/CatalogTable';
import { SelectField, TextField } from '@/components/catalog/fields';
import { summarizeFilters } from '@/components/catalog/summary';
import { useCatalog, useOptions } from '@/components/catalog/useCatalog';
import { CHANNEL_LABELS, formatPrice, formatShortDateTime, formatTicket } from '@/lib/format';
import type { Branch, Order } from '@/lib/types';

const EMPTY_FILTERS = { from: '', to: '', minTotal: '', maxTotal: '', status: '', channel: '', branchId: '' };
const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];
const all = (value: string) => (value === 'ALL' ? '' : value);

/** RF10 / RDF1002: comandas por rango de días o de total, con impresión. El detalle abre aparte (RDF1102). */
export function Orders() {
  const list = useCatalog<Order>('/orders');
  const branches = useOptions<Branch>('/branches');
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const set = (field: keyof typeof EMPTY_FILTERS, value: string) => setDraft({ ...draft, [field]: value });
  const sum = list.rows.filter((o) => o.paidAt).reduce((total, o) => total + o.total, 0);

  return (
    <CatalogPage
      title="Comandas"
      description="Busca por rango de días o de total a pagar."
      icon={ReceiptIcon}
      onSearch={() => list.search(draft)}
      onClear={() => {
        setDraft(EMPTY_FILTERS);
        list.search({});
      }}
      filterSummary={summarizeFilters(
        list.filters,
        { from: 'Desde', to: 'Hasta', minTotal: 'Total mínimo', maxTotal: 'Total máximo', channel: 'Canal', branchId: 'Sucursal' },
        {
          status: (s) => ORDER_STATUS[s as OrderStatus].label,
          channel: (c) => CHANNEL_LABELS[c as Channel],
          branchId: (id) => branches.find((b) => String(b.id) === id)?.name ?? id,
          minTotal: (v) => formatPrice(Number(v)),
          maxTotal: (v) => formatPrice(Number(v)),
        },
      ).replace(/Estatus: (\w+)/, (_, s: OrderStatus) => `Estatus: ${ORDER_STATUS[s]?.label ?? s}`)}
      total={list.rows.length}
      filters={
        <>
          <TextField label="Desde" type="date" value={draft.from} max={draft.to || undefined} onChange={(e) => set('from', e.target.value)} className="w-40" />
          <TextField label="Hasta" type="date" value={draft.to} min={draft.from || undefined} onChange={(e) => set('to', e.target.value)} className="w-40" />
          <TextField label="Total mínimo" type="number" inputMode="decimal" min="0" step="0.01" value={draft.minTotal} onChange={(e) => set('minTotal', e.target.value)} className="w-32" />
          <TextField label="Total máximo" type="number" inputMode="decimal" min="0" step="0.01" value={draft.maxTotal} onChange={(e) => set('maxTotal', e.target.value)} className="w-32" />
          <SelectField
            label="Estatus"
            value={draft.status || 'ALL'}
            onChange={(s) => set('status', all(s))}
            options={[{ value: 'ALL', label: 'Todos' }, ...STATUSES.map((s) => ({ value: s, label: ORDER_STATUS[s].label }))]}
            className="w-40"
          />
          <SelectField
            label="Canal"
            value={draft.channel || 'ALL'}
            onChange={(c) => set('channel', all(c))}
            options={[
              { value: 'ALL', label: 'Todos' },
              { value: 'KIOSK', label: CHANNEL_LABELS.KIOSK },
              { value: 'DRIVE_THRU', label: CHANNEL_LABELS.DRIVE_THRU },
            ]}
            className="w-36"
          />
          <SelectField
            label="Sucursal"
            value={draft.branchId || 'ALL'}
            onChange={(b) => set('branchId', all(b))}
            options={[{ value: 'ALL', label: 'Todas' }, ...branches.map((b) => ({ value: String(b.id), label: b.name }))]}
            className="w-48"
          />
        </>
      }
    >
      <CatalogTable
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        emptyMessage="No hay comandas con esos filtros."
        columns={[
          { header: 'Fecha y hora', cell: (o) => formatShortDateTime(o.createdAt) },
          { header: 'Turno', cell: (o) => <span className="font-semibold tabular-nums">{formatTicket(o.ticketNumber)}</span> },
          { header: 'Sucursal', cell: (o) => o.branch.name },
          {
            header: 'Canal',
            cell: (o) => (
              <span className="inline-flex items-center gap-1.5">
                {o.channel === 'KIOSK' ? <StorefrontIcon aria-hidden /> : <CarIcon aria-hidden />}
                {CHANNEL_LABELS[o.channel]}
              </span>
            ),
          },
          { header: 'Estatus', cell: (o) => <OrderStatusBadge status={o.status} /> },
          { header: 'Total', cell: (o) => formatPrice(o.subtotal), className: 'text-right tabular-nums' },
          { header: 'IVA', cell: (o) => formatPrice(o.tax), className: 'text-right tabular-nums' },
          { header: 'Total a pagar', cell: (o) => formatPrice(o.total), className: 'text-right font-semibold tabular-nums' },
        ]}
        actions={(o) => (
          <Button asChild variant="ghost" size="lg">
            <Link to={`/orders/${o.id}`} aria-label={`Ver detalle de la comanda ${o.id}`}>
              <EyeIcon data-icon="inline-start" />
              Detalle
            </Link>
          </Button>
        )}
      />
      {list.rows.length > 0 && (
        <p className="text-right text-sm">
          Cobrado en estos resultados: <span className="font-heading text-lg text-chile tabular-nums">{formatPrice(sum)}</span>
        </p>
      )}
    </CatalogPage>
  );
}
