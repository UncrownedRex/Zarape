import { WarningCircleIcon } from '@phosphor-icons/react';
import { Input } from '@zarape/ui/components/input';
import { cn } from '@zarape/ui/lib/utils';
import { type ComponentProps, type ReactNode, useId } from 'react';
import type { CardValues } from '@/lib/card';
import { groupDigits, onlyDigits } from '@/lib/format';

/** Campo con etiqueta y error. Va sobre papel. */
export function Field({
  label,
  error,
  hint,
  className,
  ...props
}: ComponentProps<typeof Input> & { label: string; error?: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
          <WarningCircleIcon weight="bold" className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Aviso de error de un formulario. */
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border-2 border-tinta bg-papel p-3 font-semibold">
      <WarningCircleIcon weight="bold" className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
      {children}
    </p>
  );
}

/** Sección de un formulario largo (RF17: acceso, datos personales, medio de pago, dirección). */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-3 w-full border-b-2 border-tinta pb-1 font-heading text-xl">{title}</legend>
      {children}
    </fieldset>
  );
}

/** RF17: tarjeta, MM, YY, CVV y titular. El número y el CVV se validan y no se guardan. */
export function CardFields({ value, onChange }: { value: CardValues; onChange: (value: CardValues) => void }) {
  const set = (field: keyof CardValues, text: string) => onChange({ ...value, [field]: text });
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-4">
      <Field
        label="Número de tarjeta"
        className="col-span-3"
        inputMode="numeric"
        autoComplete="cc-number"
        placeholder="4242 4242 4242 4242"
        value={value.number}
        onChange={(e) => set('number', groupDigits(e.target.value))}
      />
      <Field
        label="Titular"
        className="col-span-3"
        autoComplete="cc-name"
        maxLength={100}
        value={value.holderName}
        onChange={(e) => set('holderName', e.target.value)}
      />
      <Field
        label="Mes"
        inputMode="numeric"
        autoComplete="cc-exp-month"
        placeholder="MM"
        value={value.expMonth}
        onChange={(e) => set('expMonth', onlyDigits(e.target.value, 2))}
      />
      <Field
        label="Año"
        inputMode="numeric"
        autoComplete="cc-exp-year"
        placeholder="AA"
        value={value.expYear}
        onChange={(e) => set('expYear', onlyDigits(e.target.value, 2))}
      />
      <Field
        label="CVV"
        type="password"
        inputMode="numeric"
        autoComplete="cc-csc"
        value={value.cvv}
        onChange={(e) => set('cvv', onlyDigits(e.target.value, 4))}
      />
    </div>
  );
}

/** Hoja de papel con el marco doble de la marca, para formularios sobre la mesa. */
export function Paper({ className, children, ...props }: ComponentProps<'section'>) {
  return (
    <section
      data-theme="papel"
      className={cn('rounded-carta border-3 border-tinta bg-carta p-1.5 text-tinta shadow-carta', className)}
      {...props}
    >
      <div className="flex flex-col gap-6 rounded-[2px] border-2 border-tinta p-5">{children}</div>
    </section>
  );
}
