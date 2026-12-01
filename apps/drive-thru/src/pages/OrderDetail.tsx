import { ArrowLeftIcon, MapPinIcon, StarIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { LoteriaCard } from '@zarape/ui/components/loteria-card';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { cn } from '@zarape/ui/lib/utils';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime, formatPrice, formatTicket } from '@/lib/format';
import { isActive, statusMessage, useOrderRoom } from '@/lib/orders';
import type { Order } from '@/lib/types';

/** RF20: detalle del pedido y su QR. En ventanilla se lee el QR y queda como entregado. */
export function OrderDetail() {
  const id = Number(useParams()['id']);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    api<Order[]>('GET', '/orders/mine').then(
      (orders) => {
        const found = orders.find((item) => item.id === id);
        setOrder(found ?? null);
        setError(found ? null : 'No encontramos ese pedido.');
      },
      (e: unknown) => setError(errorMessage(e)),
    );
  }
  useEffect(load, [id]);
  useOrderRoom(order?.qrToken, load);

  const back = (
    <Button asChild variant="ghost" size="lg" className="self-start">
      <Link to="/orders">
        <ArrowLeftIcon weight="bold" data-icon="inline-start" />
        Tus pedidos
      </Link>
    </Button>
  );

  if (error && !order) {
    return (
      <main className="flex flex-col gap-4 p-5">
        {back}
        <p className="text-lg" role="alert">
          {error}
        </p>
        <Button size="xl" className="self-start" onClick={load}>
          Intentar otra vez
        </Button>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="flex flex-col gap-4 p-5" aria-busy="true" aria-label="Cargando tu pedido">
        {back}
        <Skeleton className="mx-auto aspect-[13/20] w-64 rounded-carta" />
      </main>
    );
  }

  const ticket = formatTicket(order.ticketNumber);

  return (
    <main className="flex flex-col gap-6 p-5">
      {back}

      {isActive(order) && (
        <motion.div
          initial={{ opacity: 0, rotate: -6, y: 16 }}
          animate={{ opacity: 1, rotate: -2, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="mx-auto w-64"
        >
          <LoteriaCard number={ticket} title="Tu pedido" className="shadow-carta">
            <QRCodeSVG
              value={order.qrToken}
              level="M"
              marginSize={0}
              bgColor="transparent"
              fgColor="currentColor"
              title={`Código QR del pedido ${ticket}`}
              className="h-auto w-full"
            />
          </LoteriaCard>
        </motion.div>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-[28px]/8">Pedido {ticket}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className={cn('text-lg', order.status === 'READY' && 'font-semibold text-maiz')} aria-live="polite">
          {statusMessage(order)}
        </p>
        {isActive(order) && <p className="text-muted-foreground">Enseña este QR en la ventanilla.</p>}
        <p className="flex items-start gap-1.5">
          <MapPinIcon weight="fill" className="mt-0.5 size-5 shrink-0 text-maiz" aria-hidden />
          <span>
            <span className="font-semibold">{order.branch.name}</span>
            <br />
            <span className="text-muted-foreground">{order.branch.address}</span>
          </span>
        </p>
      </div>

      {order.status === 'DELIVERED' && <Rating order={order} onRated={setOrder} />}

      <section data-theme="papel" aria-label="Ticket" className="rounded-carta border-3 border-tinta bg-carta p-4 text-tinta">
        <p className="text-sm text-muted-foreground">
          Comanda {order.id}, {formatDateTime(order.paidAt ?? order.createdAt)}
        </p>
        <ul className="mt-3 divide-y divide-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3 py-2 tabular-nums">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{formatPrice(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t-2 border-tinta pt-3 tabular-nums">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-right">{formatPrice(order.subtotal)}</dd>
          <dt className="text-muted-foreground">IVA (16%)</dt>
          <dd className="text-right">{formatPrice(order.tax)}</dd>
          <dt className="font-heading text-xl">Pagado</dt>
          <dd className="text-right font-heading text-xl text-chile">{formatPrice(order.total)}</dd>
        </dl>
      </section>
    </main>
  );
}

/** Calificación del pedido entregado: de 1 a 5 estrellas. */
function Rating({ order, onRated }: { order: Order; onRated: (order: Order) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stars = order.rating?.stars ?? 0;

  async function rate(value: number) {
    setSaving(true);
    setError(null);
    try {
      onRated(await api<Order>('POST', `/orders/mine/${order.id}/rating`, { stars: value }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="rating-title" className="flex flex-col gap-2">
      <h2 id="rating-title" className="font-heading text-xl">
        {stars ? 'Gracias por calificar' : '¿Qué tal estuvo?'}
      </h2>
      <div role="radiogroup" aria-labelledby="rating-title" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={stars === value}
            aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`}
            disabled={saving}
            onClick={() => rate(value)}
            className="grid size-12 place-items-center rounded-md outline-none focus-visible:outline-3 focus-visible:outline-ring"
          >
            <StarIcon weight={value <= stars ? 'fill' : 'bold'} className={cn('size-9', value <= stars ? 'text-maiz' : 'text-muted-foreground')} aria-hidden />
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
