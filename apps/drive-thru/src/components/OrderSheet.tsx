import { ArrowLeftIcon, CreditCardIcon, MinusIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { lineKey, MAX_QUANTITY } from '@zarape/shared';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@zarape/ui/components/sheet';
import { useOnlineStatus } from '@zarape/ui/hooks/use-online-status';
import { type FormEvent, useRef, useState } from 'react';
import { type Comanda, useComanda } from '@/comanda';
import { api, errorMessage } from '@/lib/api';
import { formatPrice, onlyDigits } from '@/lib/format';
import type { Order, OrderPayment } from '@/lib/types';
import { useCustomer } from '@/session';
import { cardValuesError, EMPTY_CARD, toCard } from '@/lib/card';
import { CardFields, Field, FormError } from './fields';

/**
 * RF19: ticket de la compra y pago simulado. Sube desde abajo; primero el ticket (cantidad +/−,
 * eliminar, total, IVA y total a pagar) y luego el pago.
 */
export function OrderSheet({
  open,
  onOpenChange,
  onPaid,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPaid: (order: Order) => void;
}) {
  const comanda = useComanda();
  const [paying, setPaying] = useState(false);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setPaying(false);
      }}
    >
      <SheetContent side="bottom" className="mx-auto h-[92svh] max-w-2xl border-0 bg-transparent p-2 shadow-none">
        <section data-theme="papel" className="flex h-full min-h-0 flex-col rounded-carta border-3 border-tinta bg-carta p-1.5 text-tinta">
          <div className="flex min-h-0 flex-1 flex-col rounded-[2px] border-2 border-tinta">
            {paying ? (
              <Pay comanda={comanda} onBack={() => setPaying(false)} onPaid={onPaid} />
            ) : (
              <Ticket comanda={comanda} onPay={() => setPaying(true)} />
            )}
          </div>
        </section>
      </SheetContent>
    </Sheet>
  );
}

function Totals({ comanda }: { comanda: Comanda }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums" aria-live="polite">
      <dt className="text-muted-foreground">Subtotal</dt>
      <dd className="text-right">{formatPrice(comanda.subtotal)}</dd>
      <dt className="text-muted-foreground">IVA (16%)</dt>
      <dd className="text-right">{formatPrice(comanda.tax)}</dd>
      <dt className="pt-2 font-heading text-xl">Total a pagar</dt>
      <dd className="pt-2 text-right font-heading text-[28px]/8 text-chile">{formatPrice(comanda.total)}</dd>
    </dl>
  );
}

function Ticket({ comanda, onPay }: { comanda: Comanda; onPay: () => void }) {
  const empty = comanda.lines.length === 0;
  return (
    <>
      <div className="border-b-2 border-tinta px-4 py-3 pr-12">
        <SheetTitle className="font-heading text-[28px]/8 text-tinta">Tu pedido</SheetTitle>
        <SheetDescription className="text-muted-foreground">Recoges en {comanda.branch?.name}.</SheetDescription>
      </div>

      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <img src="/jarro.svg" alt="" width={96} height={96} className="size-24" />
          <p className="text-lg text-muted-foreground">Toca "Agregar" en lo que se te antoje.</p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-4">
          {comanda.lines.map((line) => (
            <li key={lineKey(line)} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{line.name}</span>
                <span className="font-semibold tabular-nums">{formatPrice(line.lineTotal)}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Button variant="outline" size="icon-lg" aria-label={`Quitar uno de ${line.name}`} disabled={line.quantity <= 1} onClick={() => comanda.decrease(line)}>
                  <MinusIcon weight="bold" />
                </Button>
                <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-label={`Cantidad: ${line.quantity}`}>
                  {line.quantity}
                </span>
                <Button variant="outline" size="icon-lg" aria-label={`Agregar uno de ${line.name}`} disabled={line.quantity >= MAX_QUANTITY} onClick={() => comanda.increase(line)}>
                  <PlusIcon weight="bold" />
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">{formatPrice(line.unitPrice)} c/u</span>
                <Button variant="ghost" size="icon-lg" className="ml-auto text-destructive" aria-label={`Eliminar ${line.name}`} onClick={() => comanda.remove(line)}>
                  <TrashIcon weight="bold" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t-2 border-tinta p-4">
        <Totals comanda={comanda} />
        <Button size="xl" className="mt-4 w-full" disabled={empty} onClick={onPay}>
          {empty ? 'Pagar' : `Pagar ${formatPrice(comanda.total)}`}
        </Button>
      </div>
    </>
  );
}

function Pay({ comanda, onBack, onPaid }: { comanda: Comanda; onBack: () => void; onPaid: (order: Order) => void }) {
  const { paymentMethod: saved } = useCustomer();
  const online = useOnlineStatus();
  const [otherCard, setOtherCard] = useState(false);
  const [cvv, setCvv] = useState('');
  const [card, setCard] = useState(EMPTY_CARD);
  const [error, setError] = useState<string | null>(null);
  const [charging, setCharging] = useState(false);
  // Comanda que quedó pendiente por un pago rechazado: el reintento con otra tarjeta cobra esa misma
  const pending = useRef<{ qrToken: string; lines: Comanda['lines'] } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = otherCard ? cardValuesError(card) : /^\d{3,4}$/.test(cvv) ? null : 'Escribe el CVV de tu tarjeta.';
    if (invalid) return setError(invalid);

    setError(null);
    setCharging(true);
    try {
      const retry = otherCard && pending.current?.lines === comanda.lines ? pending.current : null;
      const { order, payment } = retry
        ? await api<OrderPayment>('POST', `/orders/by-token/${retry.qrToken}/payments`, { card: toCard(card) })
        : await api<OrderPayment>('POST', '/orders/drive-thru', {
            branchId: comanda.branch?.id,
            items: comanda.lines.map(({ type, productId, quantity }) => ({ type, productId, quantity })),
            ...(otherCard ? { card: toCard(card) } : { cvv }),
          });

      if (payment.status === 'DECLINED') {
        pending.current = { qrToken: order.qrToken, lines: comanda.lines };
        setError(payment.message ?? 'No pudimos cobrar. Revisa los datos de la tarjeta e intenta otra vez.');
        return;
      }
      pending.current = null;
      comanda.clear();
      onPaid(order);
    } catch (e) {
      setError(errorMessage(e, 'No pudimos cobrar. Intenta otra vez.'));
    } finally {
      setCharging(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b-2 border-tinta px-2 py-2 pr-12">
        <Button variant="ghost" size="icon-lg" aria-label="Volver al pedido" disabled={charging} onClick={onBack}>
          <ArrowLeftIcon weight="bold" />
        </Button>
        <div>
          <SheetTitle className="font-heading text-[28px]/8 text-tinta">Pagar {formatPrice(comanda.total)}</SheetTitle>
          <SheetDescription className="text-muted-foreground">Paga y te damos el QR de tu compra.</SheetDescription>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
          {otherCard ? (
            <CardFields value={card} onChange={setCard} />
          ) : (
            <>
              <div className="flex items-center gap-3 rounded-md border-2 border-tinta bg-papel p-3">
                <CreditCardIcon weight="bold" className="size-8 shrink-0" aria-hidden />
                <div className="flex flex-col">
                  <span className="font-semibold tabular-nums">
                    {saved.brand} •••• {saved.last4}
                  </span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {saved.holderName} · vence {String(saved.expMonth).padStart(2, '0')}/{String(saved.expYear).slice(-2)}
                  </span>
                </div>
              </div>
              <Field
                label="CVV"
                type="password"
                inputMode="numeric"
                autoComplete="cc-csc"
                className="w-32"
                value={cvv}
                onChange={(e) => setCvv(onlyDigits(e.target.value, 4))}
              />
            </>
          )}
          <button
            type="button"
            className="self-start py-2 font-semibold text-primary underline underline-offset-4"
            onClick={() => {
              setOtherCard(!otherCard);
              setError(null);
            }}
          >
            {otherCard ? `Pagar con mi tarjeta •••• ${saved.last4}` : 'Pagar con otra tarjeta'}
          </button>
          <FormError>{error ?? (online ? null : 'Sin internet. Para pagar necesitas conexión.')}</FormError>
        </div>

        <div className="border-t-2 border-tinta p-4">
          <Button type="submit" size="xl" className="w-full disabled:opacity-100" disabled={charging || !online} aria-busy={charging || undefined}>
            {charging ? <FrijolLoader label="Cobrando" /> : `Pagar ${formatPrice(comanda.total)}`}
          </Button>
        </div>
      </form>
    </>
  );
}
