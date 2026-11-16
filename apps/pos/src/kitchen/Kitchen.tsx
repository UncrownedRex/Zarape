import { CarIcon, ClockIcon, QrCodeIcon, SignOutIcon, StorefrontIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { ORDER_STATUS } from '@zarape/ui/components/order-status';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { cn } from '@zarape/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BranchPicker } from '@/components/BranchPicker';
import { api, ApiError } from '@/lib/api';
import { storedBranchId } from '@/lib/branch';
import { useChime } from '@/lib/chime';
import { formatElapsed, formatTicket, today } from '@/lib/format';
import { useBranchRoom } from '@/lib/realtime';
import type { Order } from '@/lib/types';
import { useAuth } from '@/staff/session';

type QueueStatus = 'PAID' | 'IN_KITCHEN' | 'READY';

/** Una columna por estado; el botón de cada comanda la pasa al siguiente (RF15). */
const COLUMNS: { status: QueueStatus; title: string; empty: string; next: string; action: string }[] = [
  { status: 'PAID', title: 'Nuevas', empty: 'Sin comandas nuevas.', next: 'IN_KITCHEN', action: 'Empezar' },
  { status: 'IN_KITCHEN', title: 'En cocina', empty: 'Nada en el comal.', next: 'READY', action: 'Marcar lista' },
  { status: 'READY', title: 'Listas', empty: 'Nada por entregar.', next: 'DELIVERED', action: 'Entregar' },
];

/** Módulo II: cola de cocina (RF15). Marcar "lista" activa el avisador (RF14). */
export function Kitchen() {
  const [branchId, setBranchId] = useState(storedBranchId);
  if (branchId === null) return <BranchPicker onPick={setBranchId} />;
  return <KitchenQueue branchId={branchId} />;
}

function KitchenQueue({ branchId }: { branchId: number }) {
  const { employee, logout } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const chime = useChime();

  const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Algo salió mal. Intenta otra vez.');

  function load() {
    api<Order[]>('GET', `/orders?status=PAID,IN_KITCHEN,READY&branchId=${branchId}&from=${today()}`).then(
      (found) => {
        setOrders(found);
        setError(null);
      },
      (e: unknown) => setError(message(e)),
    );
  }

  const live = useBranchRoom('kitchen', branchId, load, (event) => {
    if (event.status === 'PAID') chime.play();
    load();
  });

  // El tiempo de espera de cada comanda se refresca solo
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  async function advance(order: Order, next: string) {
    setBusyId(order.id);
    try {
      const updated = await api<Order>('PATCH', `/orders/${order.id}/status`, { status: next });
      setOrders((current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null);
      setError(null);
    } catch (e) {
      setError(message(e));
      load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-svh flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 pt-5 pb-4">
        <img src="/isotipo.svg" alt="El Zarape" width={56} height={56} className="size-14" />
        <h1 className="font-heading text-[40px]/11">Cocina</h1>
        {!live && (
          <p role="status" className="flex items-center gap-2 font-semibold text-aviso">
            <WifiSlashIcon weight="bold" className="size-6" aria-hidden />
            Sin conexión en vivo. Reconectando…
          </p>
        )}
        <div className="ml-auto flex items-center gap-3">
          <Button asChild variant="outline" size="lg">
            <Link to="/pickup">
              <QrCodeIcon weight="bold" data-icon="inline-start" />
              Ventanilla
            </Link>
          </Button>
          <span className="font-semibold">{employee?.username}</span>
          <Button variant="outline" size="lg" onClick={logout}>
            <SignOutIcon weight="bold" data-icon="inline-start" />
            Salir
          </Button>
        </div>
      </header>

      {error && (
        <p role="alert" className="mx-6 mb-4 rounded-md border-2 border-tinta bg-carta px-4 py-3 font-semibold text-tinta">
          {error}
        </p>
      )}

      <main className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-6 pb-6 lg:grid-cols-3 lg:overflow-hidden">
        {COLUMNS.map((column) => {
          const { icon: StatusIcon, className: fill } = ORDER_STATUS[column.status];
          const queue = (orders ?? [])
            .filter((order) => order.status === column.status)
            .sort((a, b) => (a.paidAt ?? a.createdAt).localeCompare(b.paidAt ?? b.createdAt));
          const titleId = `column-${column.status}`;

          return (
            <section key={column.status} aria-labelledby={titleId} className="flex min-h-0 flex-col">
              <h2 id={titleId} className="flex items-center gap-3 pb-3 font-heading text-[28px]/8">
                <span className={cn('grid size-10 place-items-center rounded-sm border-2 border-tinta', fill)}>
                  <StatusIcon weight="bold" className="size-6" aria-hidden />
                </span>
                {column.title}
                <span className="tabular-nums text-muted-foreground" aria-label={`${queue.length} comandas`}>
                  {queue.length}
                </span>
              </h2>

              {orders === null ? (
                <Skeleton className="h-48 w-full rounded-carta" />
              ) : queue.length === 0 ? (
                <p className="rounded-carta border-2 border-dashed border-mesa-linea p-6 text-center text-lg text-muted-foreground">
                  {column.empty}
                </p>
              ) : (
                <ul className="flex min-h-0 flex-col gap-4 lg:overflow-y-auto lg:pr-1 lg:pb-3">
                  <AnimatePresence initial={false}>
                    {queue.map((order) => (
                      <motion.li
                        key={order.id}
                        layout
                        initial={{ opacity: 0, y: -16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <OrderCard
                          order={order}
                          now={now}
                          action={column.action}
                          busy={busyId === order.id}
                          onAdvance={() => advance(order, column.next)}
                        />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}

function OrderCard({
  order,
  now,
  action,
  busy,
  onAdvance,
}: {
  order: Order;
  now: number;
  action: string;
  busy: boolean;
  onAdvance: () => void;
}) {
  const ticket = formatTicket(order.ticketNumber ?? 0);
  const driveThru = order.channel === 'DRIVE_THRU';
  const ChannelIcon = driveThru ? CarIcon : StorefrontIcon;
  // El pedido del drive thru se entrega al leer su QR en ventanilla (RF20)
  const atWindow = driveThru && order.status === 'READY';

  return (
    <article
      data-theme="papel"
      aria-label={`Turno ${ticket}`}
      className="rounded-carta border-3 border-tinta bg-carta p-1.5 text-tinta shadow-carta"
    >
      <div className="rounded-[2px] border-2 border-tinta">
        <div className="flex items-center gap-3 border-b-2 border-tinta p-3">
          <span className="border-2 border-tinta px-2 font-heading text-[40px]/11 tabular-nums">{ticket}</span>
          <div className="flex flex-col gap-0.5 font-semibold">
            <span className="flex items-center gap-1.5">
              <ChannelIcon weight="bold" className="size-5" aria-hidden />
              {driveThru ? 'Drive thru' : 'En sitio'}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <ClockIcon weight="bold" className="size-5" aria-hidden />
              {formatElapsed(order.paidAt ?? order.createdAt, now)}
            </span>
          </div>
        </div>

        <ul className="px-3 py-2 text-lg">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-3 py-1">
              <span className="w-8 shrink-0 text-right font-heading tabular-nums">{item.quantity}</span>
              <span className="font-semibold">{item.name}</span>
            </li>
          ))}
        </ul>

        <div className="p-3 pt-1">
          {atWindow ? (
            <p className="py-3 text-center font-semibold text-muted-foreground">Se entrega en ventanilla.</p>
          ) : (
            <Button size="xl" className="w-full" disabled={busy} aria-busy={busy || undefined} onClick={onAdvance}>
              {action}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
