import { ArrowRightIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime, formatPrice, formatTicket } from '@/lib/format';
import { isActive, useOrderRoom } from '@/lib/orders';
import type { Order } from '@/lib/types';

/** RF20: revisar pedido. Los pedidos del cliente; cada uno abre su detalle con el QR. */
export function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    api<Order[]>('GET', '/orders/mine').then(
      (found) => {
        setOrders(found);
        setError(null);
      },
      (e: unknown) => setError(errorMessage(e)),
    );
  }
  useEffect(load, []);
  // Con un pedido en curso, la lista se actualiza sola
  useOrderRoom(orders?.find(isActive)?.qrToken, load);

  return (
    <main className="flex flex-col gap-5 p-5">
      <h1 className="font-heading text-[28px]/8">Tus pedidos</h1>

      {error ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-lg" role="alert">
            {error}
          </p>
          <Button size="xl" onClick={load}>
            Intentar otra vez
          </Button>
        </div>
      ) : orders === null ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando tus pedidos">
          <Skeleton className="h-24 w-full rounded-carta" />
          <Skeleton className="h-24 w-full rounded-carta" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <img src="/jarro.svg" alt="" width={120} height={120} className="size-30" />
          <p className="text-lg text-muted-foreground">Aún no has pedido nada.</p>
          <Button asChild size="xl">
            <Link to="/order">Ordenar</Link>
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                to={`/orders/${order.id}`}
                data-theme="papel"
                aria-label={`Pedido ${formatTicket(order.ticketNumber)}, ${formatDateTime(order.createdAt)}`}
                className="flex items-center gap-4 rounded-carta border-3 border-tinta bg-carta p-3 text-tinta shadow-carta outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-maiz"
              >
                <span className="border-2 border-tinta px-2 font-heading text-[28px]/9 tabular-nums">{formatTicket(order.ticketNumber)}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <OrderStatusBadge status={order.status} />
                  <span className="truncate text-sm text-muted-foreground">
                    {formatDateTime(order.createdAt)} · {order.branch.name}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatPrice(order.total)}</span>
                <ArrowRightIcon weight="bold" className="size-5 shrink-0" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
