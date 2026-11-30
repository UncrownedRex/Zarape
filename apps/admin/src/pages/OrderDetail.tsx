import { ArrowLeftIcon, PrinterIcon, StarIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Alert, AlertDescription, AlertTitle } from '@zarape/ui/components/alert';
import { Button } from '@zarape/ui/components/button';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@zarape/ui/components/table';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '@/auth/session';
import { api, ApiError } from '@/lib/api';
import { CHANNEL_LABELS, formatDateTime, formatPrice, formatShortDateTime, formatTicket } from '@/lib/format';
import type { Order } from '@/lib/types';
import { usePrintedAt } from '@/lib/usePrintedAt';

const TYPE_LABELS = { FOOD: 'Alimento', DRINK: 'Bebida', COMBO: 'Combo' } as const;

/** RF11 / RDF1102: detalle de una comanda (id de comanda, id de producto, cantidad, precio y total), con impresión. */
export function OrderDetail() {
  const { id } = useParams();
  const { employee } = useAuth();
  const printedAt = usePrintedAt();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<Order>('GET', `/orders/${id}`).then(
      (found) => current && setOrder(found),
      (e: unknown) => current && setError(e instanceof ApiError ? e.message : 'No pudimos cargar la comanda.'),
    );
    return () => {
      current = false;
    };
  }, [id]);

  const back = (
    <Button asChild variant="ghost" size="lg" className="self-start print:hidden">
      <Link to="/orders">
        <ArrowLeftIcon data-icon="inline-start" />
        Comandas
      </Link>
    </Button>
  );

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertTitle>No pudimos cargar la comanda</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        {back}
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const facts: [string, React.ReactNode][] = [
    ['Fecha y hora', formatShortDateTime(order.createdAt)],
    ['Turno', formatTicket(order.ticketNumber)],
    ['Sucursal', order.branch.name],
    ['Canal', CHANNEL_LABELS[order.channel]],
    ...(order.customerName ? ([['Cliente', order.customerName]] as [string, string][]) : []),
    ...(order.readyAt ? ([['Lista', formatShortDateTime(order.readyAt)]] as [string, string][]) : []),
    ...(order.deliveredAt ? ([['Entregada', formatShortDateTime(order.deliveredAt)]] as [string, string][]) : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      {back}

      {/* Encabezado impreso */}
      <header className="hidden items-center gap-4 border-b-4 border-double border-tinta pb-3 print:flex">
        <img src="/jarro.svg" alt="" className="size-12" />
        <p className="flex-1 font-heading text-xl">El Zarape · Detalle de la comanda {order.id}</p>
        <p className="text-right text-xs">
          {formatDateTime(printedAt)}
          <br />
          Imprimió: {employee?.username}
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl print:hidden">Comanda {order.id}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <Button variant="outline" size="lg" onClick={() => window.print()} className="print:hidden">
          <PrinterIcon data-icon="inline-start" />
          Imprimir detalle
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg bg-secondary p-4 sm:grid-cols-4 print:bg-transparent print:p-0">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-lg border bg-card print:rounded-none print:border-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Comanda</TableHead>
              <TableHead className="w-24">Producto</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="text-muted-foreground tabular-nums">{order.id}</TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{item.productId}</TableCell>
                <TableCell className="font-semibold whitespace-normal">{item.name}</TableCell>
                <TableCell>{TYPE_LABELS[item.type]}</TableCell>
                <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                <TableCell className="text-right tabular-nums">{formatPrice(item.unitPrice)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatPrice(item.lineTotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={6} className="text-right">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatPrice(order.subtotal)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={6} className="text-right">
                IVA (16%)
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatPrice(order.tax)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={6} className="text-right font-heading text-lg">
                Total a pagar
              </TableCell>
              <TableCell className="text-right font-heading text-lg text-chile tabular-nums">{formatPrice(order.total)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      {order.rating && (
        <p className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-semibold">
            <StarIcon weight="fill" className="text-aviso" aria-hidden />
            {order.rating.stars} de 5
          </span>
          {order.rating.comment && <span className="text-muted-foreground">“{order.rating.comment}”</span>}
        </p>
      )}
    </div>
  );
}
