import { BellRingingIcon, FireIcon, SpeakerHighIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { LoteriaCard } from '@zarape/ui/components/loteria-card';
import { ORDER_STATUS } from '@zarape/ui/components/order-status';
import { cn } from '@zarape/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BranchPicker } from '@/components/BranchPicker';
import { api } from '@/lib/api';
import { storedBranchId } from '@/lib/branch';
import { useChime } from '@/lib/chime';
import { formatTicket } from '@/lib/format';
import { useBranchRoom } from '@/lib/realtime';
import type { Tickets as TicketNumbers } from '@/lib/types';

/** Cuánto se queda en pantalla la carta del turno que se canta. */
const CALL_MS = 6000;

/** Módulo II: avisador digital (RF14). Pantalla de turnos del restaurante, sin sesión. */
export function Tickets() {
  const [branchId, setBranchId] = useState(storedBranchId);
  if (branchId === null) return <BranchPicker onPick={setBranchId} />;
  return <TicketBoard branchId={branchId} />;
}

function TicketBoard({ branchId }: { branchId: number }) {
  const [tickets, setTickets] = useState<TicketNumbers | null>(null);
  // Turnos por cantar, en orden de llegada; el primero es el que está en pantalla
  const [calls, setCalls] = useState<number[]>([]);
  const chime = useChime();
  const called = calls[0];

  function load() {
    // Si falla (sin red), se queda lo último que se vio y el aviso de reconexión
    api<TicketNumbers>('GET', `/orders/tickets?branchId=${branchId}`).then(setTickets, () => {});
  }

  const live = useBranchRoom('tickets', branchId, load, (event) => {
    if (event.status === 'READY' && event.ticketNumber !== null) {
      const ticket = event.ticketNumber;
      setCalls((queue) => (queue.includes(ticket) ? queue : [...queue, ticket]));
      chime.play();
    }
    load();
  });

  useEffect(() => {
    if (called === undefined) return;
    const timer = setTimeout(() => setCalls((queue) => queue.slice(1)), CALL_MS);
    return () => clearTimeout(timer);
  }, [called]);

  const preparing = ORDER_STATUS.IN_KITCHEN;
  const ready = ORDER_STATUS.READY;

  return (
    <div className="flex min-h-svh flex-col gap-6 p-6 lg:h-svh lg:p-8">
      <header className="flex flex-wrap items-center gap-4">
        <img src="/isotipo.svg" alt="El Zarape" width={64} height={64} className="size-16" />
        <h1 className="font-heading text-[40px]/11">Turnos</h1>
        {!live && (
          <p role="status" className="flex items-center gap-2 font-semibold text-aviso">
            <WifiSlashIcon weight="bold" className="size-6" aria-hidden />
            Sin conexión. Reconectando…
          </p>
        )}
        {!chime.enabled && (
          <Button size="lg" className="ml-auto" onClick={chime.enable}>
            <SpeakerHighIcon weight="bold" data-icon="inline-start" />
            Activar sonido
          </Button>
        )}
      </header>

      <main className="grid min-h-0 flex-1 gap-8 lg:grid-cols-[1fr_2fr]">
        <section aria-labelledby="preparing-title" className="flex min-h-0 flex-col gap-4">
          <h2 id="preparing-title" className="flex items-center gap-3 font-heading text-[28px]/8">
            <span className={cn('grid size-10 place-items-center rounded-sm border-2 border-tinta', preparing.className)}>
              <FireIcon weight="bold" className="size-6" aria-hidden />
            </span>
            Preparando
          </h2>
          {tickets?.preparing.length === 0 ? (
            <p className="text-lg text-muted-foreground">Nada en el comal por ahora.</p>
          ) : (
            <ul className="flex flex-wrap content-start gap-3 lg:overflow-y-auto">
              <AnimatePresence initial={false}>
                {tickets?.preparing.map((ticket) => (
                  <motion.li
                    key={ticket}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-md border-2 border-mesa-linea bg-mesa-alta px-4 py-2 font-heading text-[40px]/11 tabular-nums"
                  >
                    {formatTicket(ticket)}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        <section aria-labelledby="ready-title" className="flex min-h-0 flex-col gap-4">
          <h2 id="ready-title" className="flex items-center gap-3 font-heading text-[28px]/8">
            <span className={cn('grid size-10 place-items-center rounded-sm border-2 border-tinta', ready.className)}>
              <BellRingingIcon weight="bold" className="size-6" aria-hidden />
            </span>
            Listos
          </h2>
          {tickets?.ready.length === 0 ? (
            <p className="text-lg text-muted-foreground">Cuando tu pedido esté listo, aquí lo cantamos.</p>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] content-start gap-5 lg:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] lg:overflow-y-auto lg:pb-4">
              <AnimatePresence initial={false}>
                {tickets?.ready.map((ticket) => (
                  <motion.li
                    key={ticket}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <TicketCard ticket={ticket} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </main>

      {/* Lo que se canta, para lectores de pantalla (la carta grande es solo visual) */}
      <p className="sr-only" aria-live="assertive">
        {called === undefined ? '' : `La ${formatTicket(called)} ya está lista. Pasa a recogerla.`}
      </p>

      {/* El momento de la marca: la carta del turno se voltea y entra grande */}
      <AnimatePresence>
        {called !== undefined && (
          <motion.div
            key={called}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-10 grid place-items-center bg-mesa/95 p-6"
          >
            <div className="flex flex-col items-center gap-6 text-center perspective-distant">
              <motion.div
                initial={{ rotateY: 180, scale: 0.6 }}
                animate={{ rotateY: 0, scale: 1 }}
                transition={{ type: 'spring', duration: 0.5, bounce: 0.3 }}
                className="w-[min(70vw,40svh)]"
              >
                <TicketCard ticket={called} />
              </motion.div>
              <p className="font-heading text-[56px]/15 text-maiz">¡Lotería!</p>
              <p className="text-2xl font-semibold">La {formatTicket(called)} ya está lista. Pasa a recogerla.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** El turno listo, como carta de lotería: campana en el recuadro y el número al centro. */
function TicketCard({ ticket }: { ticket: number }) {
  return (
    <LoteriaCard
      number={<BellRingingIcon weight="fill" className="block size-[1em]" aria-hidden />}
      title="Lista"
      className="shadow-carta"
    >
      <span className="font-heading text-[34cqw] leading-none tabular-nums">{formatTicket(ticket)}</span>
    </LoteriaCard>
  );
}
