import { MegaphoneIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { CatalogPage } from '@/components/catalog/CatalogPage';
import { CatalogTable } from '@/components/catalog/CatalogTable';
import { PriceField, SelectField, TextField } from '@/components/catalog/fields';
import { FormDialog } from '@/components/catalog/FormDialog';
import { RowActions } from '@/components/catalog/RowActions';
import { summarizeFilters } from '@/components/catalog/summary';
import { useCatalog, useOptions } from '@/components/catalog/useCatalog';
import { type FieldErrors, required, useForm, validatePrice } from '@/components/catalog/useForm';
import { api } from '@/lib/api';
import { formatDay, formatPrice, localDay } from '@/lib/format';
import type { Branch, MarketingExpense } from '@/lib/types';

interface Values {
  campaign: string;
  channel: string;
  amount: string;
  startDate: string;
  endDate: string;
  branchId: string;
}

const ALL_BRANCHES = 'ALL';
const empty = (): Values => ({ campaign: '', channel: '', amount: '', startDate: localDay(), endDate: localDay(), branchId: ALL_BRANCHES });

const validate = (v: Values): FieldErrors<Values> => ({
  campaign: required(v.campaign, 'Escribe el nombre de la campaña.'),
  channel: required(v.channel, 'Escribe el medio.'),
  amount: validatePrice(v.amount)?.replace(/precio/g, 'monto'),
  startDate: required(v.startDate, 'Elige cuándo empieza.'),
  endDate: !v.endDate ? 'Elige cuándo termina.' : v.endDate < v.startDate ? 'Termina antes de empezar.' : undefined,
});

/** Gasto de mercadeo por campaña: de aquí salen el costo por cliente nuevo y el ROI del dashboard. */
export function Marketing() {
  const list = useCatalog<MarketingExpense>('/marketing-expenses');
  const branches = useOptions<Branch>('/branches');
  const [text, setText] = useState('');
  const form = useForm<Values>(empty());
  const v = form.values;

  function save() {
    form.save(validate, async (values) => {
      const body = {
        campaign: values.campaign,
        channel: values.channel,
        amount: Number(values.amount),
        startDate: values.startDate,
        endDate: values.endDate,
        branchId: values.branchId === ALL_BRANCHES ? null : Number(values.branchId),
      };
      if (form.isNew) await api('POST', '/marketing-expenses', body);
      else await api('PATCH', `/marketing-expenses/${form.editingId}`, body);
      list.reload();
      return form.isNew ? `Gasto de ${values.campaign} agregado` : 'Cambios guardados';
    });
  }

  return (
    <CatalogPage
      title="Mercadeo"
      description="Lo que se invierte en cada campaña."
      icon={MegaphoneIcon}
      addLabel="Agregar gasto"
      onAdd={() => form.openWith(null, empty())}
      onSearch={() => list.search({ text })}
      onClear={() => {
        setText('');
        list.search({});
      }}
      filterSummary={summarizeFilters(list.filters, { text: 'Campaña o medio' })}
      total={list.rows.length}
      filters={<TextField label="Campaña o medio" value={text} onChange={(e) => setText(e.target.value)} className="w-64" />}
    >
      <CatalogTable
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        emptyMessage="No hay gastos con esos filtros."
        columns={[
          { header: 'Campaña', cell: (m) => <span className="font-semibold">{m.campaign}</span> },
          { header: 'Medio', cell: (m) => m.channel },
          { header: 'Periodo', cell: (m) => `${formatDay(m.startDate)} – ${formatDay(m.endDate)} ${m.endDate.slice(0, 4)}` },
          { header: 'Sucursal', cell: (m) => m.branchName ?? 'Todas' },
          { header: 'Monto', cell: (m) => formatPrice(m.amount), className: 'text-right font-semibold tabular-nums' },
        ]}
        actions={(m) => (
          <RowActions
            label={`el gasto de ${m.campaign}`}
            deletePath={`/marketing-expenses/${m.id}`}
            inactive={false}
            warning="Se borra para siempre."
            onEdit={() =>
              form.openWith(m.id, {
                campaign: m.campaign,
                channel: m.channel,
                amount: String(m.amount),
                startDate: m.startDate,
                endDate: m.endDate,
                branchId: m.branchId === null ? ALL_BRANCHES : String(m.branchId),
              })
            }
            onDeleted={list.reload}
          />
        )}
      />

      <FormDialog
        open={form.open}
        onClose={form.close}
        title={form.isNew ? 'Agregar gasto' : `Editar gasto #${form.editingId}`}
        description="Todos los campos son obligatorios."
        saving={form.saving}
        error={form.formError}
        onSave={save}
      >
        <TextField label="Campaña" value={v.campaign} error={form.errors.campaign} onChange={(e) => form.set('campaign', e.target.value)} />
        <TextField
          label="Medio"
          value={v.channel}
          error={form.errors.channel}
          placeholder="Redes sociales, volantes, radio…"
          onChange={(e) => form.set('channel', e.target.value)}
        />
        <PriceField label="Monto" value={v.amount} error={form.errors.amount} onChange={(e) => form.set('amount', e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Empieza" type="date" value={v.startDate} error={form.errors.startDate} onChange={(e) => form.set('startDate', e.target.value)} />
          <TextField label="Termina" type="date" value={v.endDate} min={v.startDate} error={form.errors.endDate} onChange={(e) => form.set('endDate', e.target.value)} />
        </div>
        <SelectField
          label="Sucursal"
          value={v.branchId}
          onChange={(b) => form.set('branchId', b)}
          options={[{ value: ALL_BRANCHES, label: 'Todas' }, ...branches.map((b) => ({ value: String(b.id), label: b.name }))]}
        />
      </FormDialog>
    </CatalogPage>
  );
}
