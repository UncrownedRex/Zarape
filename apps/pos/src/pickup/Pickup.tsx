import { CarIcon, CheckCircleIcon, FireIcon, QrCodeIcon, SignOutIcon, StorefrontIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { BranchPicker } from '@/components/BranchPicker';
import { api, ApiError } from '@/lib/api';
import { storedBranchId } from '@/lib/branch';
import { formatTicket, today } from '@/lib/format';
import { useBranchRoom } from '@/lib/realtime';
import type { Order } from '@/lib/types';
import { useAuth } from '@/staff/session';
import { QrScanner } from './QrScanner';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Qué decirle al personal cuando el pedido leído no se puede entregar todavía. */
const NOT_READY: Partial<Record<Order['status'], string>> = {
  PENDING: 'Este pedido no está pagado.',
  PAID: 'Todavía no entra a cocina.',
  IN_KITCHEN: 'Todavía se está cocinando.',
  DELIVERED: 'Este pedido ya se entregó.',
  CANCELLED: 'Este pedido se canceló.',
};

/** Módulo II: ventanilla. Se lee el QR del pedido, se entrega y queda como entregado (RF20). */
export function Pickup() {
  const [branchId, setBranchId] = useState(storedBranchId);
  if (branchId === null) return <BranchPicker onPick={setBranchId} />;
  return <PickupWindow branchId={branchId} />;
}

function PickupWindow({ branchId }: { branchId: number }) {
  const { employee, logout } = useAuth();
  const [ready, setReady] = useState<Order[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [delivered, setDelivered] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Algo salió mal. Intenta otra vez.');

  function load() {
    api<Order[]>('GET', `/orders?status=READY&channel=DRIVE_THRU&branchId=${branchId}&from=${today()}`).then(setReady, () => {});
  }
  useBranchRoom('kitchen', branchId, load, load);

  async function onRead(text: string) {
    if (busy) return;
    if (!UUID.test(text)) {
      setNotice('Ese código no es de un pedido de El Zarape.');
      return;
    }
    setBusy(true);
    try {
      const found = await api<Order>('GET', `/orders/by-token/${text}`);
      setDelivered(null);
      setNotice(found.branchId === branchId ? null : `Este pedido es de la sucursal ${found.branch.name}.`);
      setOrder(found);
    } catch (e) {
      setNotice(message(e));
    } finally {
      setBusy(false);
    }
  }

  async function deliver(target: Order) {
    setBusy(true);
    try {
      await api<Order>('PATCH', `/orders/${target.id}/status`, { status: 'DELIVERED' });
      setDelivered(`Turno ${formatTicket(target.ticketNumber ?? 0)} entregado.`);
      setOrder(null);
      setNotice(null);
      load();
    } catch (e) {
      setNotice(message(e));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setOrder(null);
    setNotice(null);
  }

  const wrongBranch = order !== null && order.branchId !== branchId;

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 pt-5 pb-4">
        <img src="/isotipo.svg" alt="El Zarape" width={56} height={56} className="size-14" />
        <h1 className="font-heading text-[40px]/11">Ventanilla</h1>
        <div className="ml-auto flex items-center gap-3">
          <Button asChild variant="outline" size="lg">
            <Link to="/kitchen">
              <FireIcon weight="bold" data-icon="inline-start" />
              Cocina
            </Link>
          </Button>
          <span className="font-semibold">{employee?.username}</span>
          <Button variant="outline" size="lg" onClick={logout}>
            <SignOutIcon weight="bold" data-icon="inline-start" />
            Salir
          </Button>
        </div>
      </header>

      <main className="grid flex-1 content-start gap-6 px-6 pb-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <section aria-labelledby="scan-title" className="flex flex-col gap-3">
          <h2 id="scan-title" className="flex items-center gap-3 font-heading text-[28px]/8">
            <QrCodeIcon weight="bold" className="size-8" aria-hidden />
            Lee el QR del pedido
          </h2>
          <QrScanner onRead={onRead} paused={order !== null || busy} />
          <div aria-live="polite" className="min-h-14">
            {delivered && (
              <p className="flex items-center gap-2 text-xl font-semibold text-exito">
                <CheckCircleIcon weight="fill" className="size-7" aria-hidden />
                {delivered}
              </p>
            )}
            {notice && !order && (
              <p role="alert" className="rounded-md border-2 border-tinta bg-carta px-4 py-3 font-semibold text-tinta">
                {notice}
              </p>
            )}
          </div>
        </section>

        <section aria-live="polite" className="flex flex-col gap-4">
          <AnimatePresence mode="wait" initial={false}>
            {order ? (
              <motion.article
                key={order.id}
                data-theme="papel"
                aria-label={`Turno ${formatTicket(order.ticketNumber ?? 0)}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-carta border-3 border-tinta bg-carta p-1.5 text-tinta shadow-carta"
              >
                <div className="rounded-[2px] border-2 border-tinta">
                  <div className="flex flex-wrap items-center gap-3 border-b-2 border-tinta p-4">
                    <span className="border-2 border-tinta px-2 font-heading text-[40px]/11 tabular-nums">
                      {formatTicket(order.ticketNumber ?? 0)}
                    </span>
                    <div className="flex flex-col gap-1">
                      <span className="text-xl font-semibold">{order.customerName ?? 'Comensal en sitio'}</span>
                      <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                        {order.channel === 'DRIVE_THRU' ? (
                          <CarIcon weight="bold" className="size-5" aria-hidden />
                        ) : (
                          <StorefrontIcon weight="bold" className="size-5" aria-hidden />
                        )}
                        {order.channel === 'DRIVE_THRU' ? 'Drive thru' : 'En sitio'}
                      </span>
                    </div>
                    <OrderStatusBadge status={order.status} className="ml-auto" />
                    <Button variant="ghost" size="icon-lg" aria-label="Cerrar pedido" onClick={close}>
                      <XIcon weight="bold" />
                    </Button>
                  </div>

                  <ul className="px-4 py-3 text-lg">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-baseline gap-3 py-1">
                        <span className="w-8 shrink-0 text-right font-heading tabular-nums">{item.quantity}</span>
                        <span className="font-semibold">{item.name}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-col gap-3 p-4 pt-1">
                    {(notice || order.status !== 'READY') && (
                      <p role="alert" className="rounded-md border-2 border-tinta bg-papel px-4 py-3 font-semibold">
                        {notice ?? NOT_READY[order.status]}
                      </p>
                    )}
                    {order.status === 'READY' && !wrongBranch ? (
                      <Button size="xl" className="w-full" disabled={busy} aria-busy={busy || undefined} onClick={() => deliver(order)}>
                        Entregar
                      </Button>
                    ) : (
                      <Button size="xl" variant="outline" className="w-full" onClick={close}>
                        Leer otro código
                      </Button>
                    )}
                  </div>
                </div>
              </motion.article>
            ) : (
              <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="flex flex-col gap-3">
                <h2 className="font-heading text-[28px]/8">Listos para entregar</h2>
                {ready.length === 0 ? (
                  <p className="rounded-carta border-2 border-dashed border-mesa-linea p-6 text-center text-lg text-muted-foreground">
                    Ningún pedido del drive thru espera en ventanilla.
                  </p>
                ) : (
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
                    {ready.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setDelivered(null);
                            setNotice(null);
                            setOrder(item);
                          }}
                          className="flex w-full items-center gap-3 rounded-md border-2 border-mesa-linea bg-mesa-alta p-3 text-left outline-none transition-colors hover:border-maiz focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className="font-heading text-[28px]/8 tabular-nums">{formatTicket(item.ticketNumber ?? 0)}</span>
                          <span className="font-semibold">{item.customerName}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}
