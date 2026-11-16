import { CheckCircleIcon, CreditCardIcon, XCircleIcon } from '@phosphor-icons/react';
import { Badge } from '@zarape/ui/components/badge';
import { useState } from 'react';
import { Link } from 'react-router';
import { CatalogPage } from '@/components/catalog/CatalogPage';
import { CatalogTable } from '@/components/catalog/CatalogTable';
import { SelectField, TextField } from '@/components/catalog/fields';
import { summarizeFilters } from '@/components/catalog/summary';
import { useCatalog } from '@/components/catalog/useCatalog';
import { formatPrice, formatShortDateTime } from '@/lib/format';
import type { Payment } from '@/lib/types';

const EMPTY_FILTERS = { from: '', to: '', minAmount: '', maxAmount: '', status: '' };
const STATUS_LABELS: Record<string, string> = { APPROVED: 'Aprobado', DECLINED: 'Rechazado' };

/** RF13 / RDF130102: pagos por rango de fechas o de cantidad, con impresión. Nunca número completo ni CVV. */
export function Payments() {
  const list = useCatalog<Payment>('/payments');
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const set = (field: keyof typeof EMPTY_FILTERS, value: string) => setDraft({ ...draft, [field]: value });
  const approved = list.rows.filter((p) => p.status === 'APPROVED').reduce((total, p) => total + p.amount, 0);

  return (
    <CatalogPage
      title="Pagos"
      description="Busca por rango de fechas o de cantidad."
      icon={CreditCardIcon}
      onSearch={() => list.search(draft)}
      onClear={() => {
        setDraft(EMPTY_FILTERS);
        list.search({});
      }}
      filterSummary={summarizeFilters(
        { ...list.filters, status: '', result: list.filters['status'] ?? '' },
        { from: 'Desde', to: 'Hasta', minAmount: 'Cantidad mínima', maxAmount: 'Cantidad máxima', result: 'Resultado' },
        {
          minAmount: (v) => formatPrice(Number(v)),
          maxAmount: (v) => formatPrice(Number(v)),
          result: (s) => STATUS_LABELS[s] ?? s,
        },
      )}
      total={list.rows.length}
      filters={
        <>
          <TextField label="Desde" type="date" value={draft.from} max={draft.to || undefined} onChange={(e) => set('from', e.target.value)} className="w-40" />
          <TextField label="Hasta" type="date" value={draft.to} min={draft.from || undefined} onChange={(e) => set('to', e.target.value)} className="w-40" />
          <TextField label="Cantidad mínima" type="number" inputMode="decimal" min="0" step="0.01" value={draft.minAmount} onChange={(e) => set('minAmount', e.target.value)} className="w-36" />
          <TextField label="Cantidad máxima" type="number" inputMode="decimal" min="0" step="0.01" value={draft.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} className="w-36" />
          <SelectField
            label="Resultado"
            value={draft.status || 'ALL'}
            onChange={(s) => set('status', s === 'ALL' ? '' : s)}
            options={[
              { value: 'ALL', label: 'Todos' },
              { value: 'APPROVED', label: 'Aprobado' },
              { value: 'DECLINED', label: 'Rechazado' },
            ]}
            className="w-40"
          />
        </>
      }
    >
      <CatalogTable
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        emptyMessage="No hay pagos con esos filtros."
        columns={[
          { header: 'Fecha', cell: (p) => formatShortDateTime(p.paidAt) },
          {
            header: 'Comanda',
            cell: (p) => (
              <Link to={`/orders/${p.orderId}`} className="font-semibold text-primary underline-offset-4 hover:underline">
                {p.orderId}
              </Link>
            ),
          },
          { header: 'Tarjeta', cell: (p) => <span className="tabular-nums">{p.brand} •••• {p.last4}</span> },
          { header: 'Titular', cell: (p) => p.holderName },
          { header: 'Vence', cell: (p) => `${String(p.expMonth).padStart(2, '0')}/${String(p.expYear).slice(-2)}`, className: 'tabular-nums' },
          { header: 'Cantidad', cell: (p) => formatPrice(p.amount), className: 'text-right font-semibold tabular-nums' },
          {
            header: 'Estatus',
            cell: (p) =>
              p.status === 'APPROVED' ? (
                <Badge variant="outline" className="border-transparent bg-nopal text-carta">
                  <CheckCircleIcon weight="fill" data-icon="inline-start" />
                  Aprobado
                </Badge>
              ) : (
                <Badge variant="outline" className="border-transparent bg-chile text-carta">
                  <XCircleIcon weight="fill" data-icon="inline-start" />
                  Rechazado
                </Badge>
              ),
          },
          { header: 'Referencia', cell: (p) => <span className="text-muted-foreground tabular-nums">{p.reference}</span> },
        ]}
      />
      {list.rows.length > 0 && (
        <p className="text-right text-sm">
          Aprobado en estos resultados: <span className="font-heading text-lg text-chile tabular-nums">{formatPrice(approved)}</span>
        </p>
      )}
    </CatalogPage>
  );
}
