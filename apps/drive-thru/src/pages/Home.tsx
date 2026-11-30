import { ArrowRightIcon, ForkKnifeIcon, type Icon, ReceiptIcon, UserIcon } from '@phosphor-icons/react';
import { greeting } from '@zarape/shared';
import { OrderStatusBadge } from '@zarape/ui/components/order-status';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/lib/api';
import { formatTicket } from '@/lib/format';
import { isActive, statusMessage, useOrderRoom } from '@/lib/orders';
import type { Order } from '@/lib/types';
import { useCustomer } from '@/session';

/** RF18: Perfil, Ordenar, Revisar pedido. */
const MENU: { to: string; label: string; description: string; icon: Icon }[] = [
  { to: '/order', label: 'Ordenar', description: 'Elige tu sucursal y arma tu pedido.', icon: ForkKnifeIcon },
  { to: '/orders', label: 'Revisar pedido', description: 'Tu QR y cómo va tu pedido.', icon: ReceiptIcon },
  { to: '/profile', label: 'Perfil', description: 'Tus datos y tu tarjeta.', icon: UserIcon },
];

/** RF16: saludo por horario y nombre ("Buenas tardes, John"). RF18: menú. */
export function Home() {
  const customer = useCustomer();
  const [active, setActive] = useState<Order | null>(null);

  function load() {
    api<Order[]>('GET', '/orders/mine').then((orders) => setActive(orders.find(isActive) ?? null), () => {});
  }
  useEffect(load, []);
  useOrderRoom(active?.qrToken, load);

  return (
    <main className="flex flex-col gap-6 p-5">
      <header className="flex items-center gap-4">
        <img src="/isotipo.svg" alt="El Zarape" width={56} height={56} className="size-14" />
        <h1 className="font-heading text-[28px]/8 text-balance">
          {greeting()}, {customer.firstName}
        </h1>
      </header>

      {active && (
        <Link
          to={`/orders/${active.id}`}
          data-theme="papel"
          className="flex items-center gap-4 rounded-carta border-3 border-tinta bg-carta p-4 text-tinta shadow-carta outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-maiz"
        >
          <span className="border-2 border-tinta px-2 font-heading text-[40px]/11 tabular-nums">{formatTicket(active.ticketNumber)}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <OrderStatusBadge status={active.status} />
            <span className="font-semibold" aria-live="polite">
              {statusMessage(active)}
            </span>
          </span>
          <ArrowRightIcon weight="bold" className="size-6 shrink-0" aria-hidden />
        </Link>
      )}

      <nav aria-label="Menú">
        <ul className="flex flex-col gap-4">
          {MENU.map(({ to, label, description, icon: MenuIcon }, index) => (
            <motion.li key={to} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: index * 0.05 }}>
              <Link
                to={to}
                className="flex min-h-24 items-center gap-4 rounded-carta border-2 border-mesa-linea bg-mesa-alta p-4 outline-none transition-colors hover:border-maiz focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-sm border-2 border-tinta bg-maiz text-tinta">
                  <MenuIcon weight="bold" className="size-8" aria-hidden />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-heading text-[28px]/8">{label}</span>
                  <span className="text-muted-foreground">{description}</span>
                </span>
                <ArrowRightIcon weight="bold" className="size-6 shrink-0" aria-hidden />
              </Link>
            </motion.li>
          ))}
        </ul>
      </nav>

      <p className="text-center font-semibold text-maiz">Sabor mexicano a tu ritmo.</p>
    </main>
  );
}
