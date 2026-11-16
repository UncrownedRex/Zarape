import { CheckCircleIcon, SignOutIcon, UserMinusIcon } from '@phosphor-icons/react';
import { passwordError } from '@zarape/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@zarape/ui/components/alert-dialog';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { type FormEvent, useState } from 'react';
import { CardFields, Field, FormError, Paper, Section } from '@/components/fields';
import { cardValuesError, EMPTY_CARD, toCard } from '@/lib/card';
import { PasswordField } from '@/components/PasswordField';
import { errorMessage } from '@/lib/api';
import { onlyDigits } from '@/lib/format';
import { useAuth, useCustomer } from '@/session';

/** RF17: perfil. Se modifica todo excepto el ID (RDF1701); darse de baja no borra el perfil (RDF1702). */
export function Profile() {
  const customer = useCustomer();
  const { update, logout, deactivate } = useAuth();
  const saved = customer.paymentMethod;
  const [values, setValues] = useState({
    username: customer.username,
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone,
    streetAddress: saved.streetAddress,
    neighborhood: saved.neighborhood,
    city: saved.city,
    state: saved.state,
    postalCode: saved.postalCode,
  });
  const [password, setPassword] = useState('');
  const [changeCard, setChangeCard] = useState(false);
  const [card, setCard] = useState(EMPTY_CARD);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState(false);
  const [saving, setSaving] = useState(false);

  const text = (field: keyof typeof values) => ({
    value: values[field],
    onChange: (e: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [field]: e.target.value }));
      setSavedAt(false);
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const { streetAddress, neighborhood, city, state, postalCode, ...personal } = values;
    const invalid =
      (!/^[\w.-]{3,40}$/.test(personal.username.trim()) && 'El usuario lleva de 3 a 40 letras, números, punto o guion, sin espacios.') ||
      (Object.values(values).some((value) => !value.trim()) && 'Todos los campos son obligatorios.') ||
      (personal.phone.length !== 10 && 'El teléfono lleva 10 dígitos.') ||
      (postalCode.length !== 5 && 'El código postal lleva 5 dígitos.') ||
      (password && passwordError(password)) ||
      (changeCard && cardValuesError(card));
    if (invalid) return setError(invalid);

    setSaving(true);
    setError(null);
    try {
      await update({
        ...personal,
        username: personal.username.trim(),
        address: { streetAddress, neighborhood, city, state, postalCode },
        ...(password ? { password } : {}),
        ...(changeCard ? { card: toCard(card) } : {}),
      });
      setPassword('');
      setCard(EMPTY_CARD);
      setChangeCard(false);
      setSavedAt(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex flex-col gap-5 p-5">
      <Paper aria-labelledby="profile-title">
        <div className="flex flex-col gap-1">
          <h1 id="profile-title" className="font-heading text-[28px]/8">
            Tu perfil
          </h1>
          <p className="text-muted-foreground tabular-nums">Cliente {customer.id}</p>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-8">
          <Section title="Acceso">
            <Field label="Usuario" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} {...text('username')} />
            <PasswordField
              label="Contraseña nueva (déjala vacía para no cambiarla)"
              value={password}
              onChange={(value) => {
                setPassword(value);
                setSavedAt(false);
              }}
            />
          </Section>

          <Section title="Datos personales">
            <Field label="Nombre" autoComplete="given-name" maxLength={60} {...text('firstName')} />
            <Field label="Apellidos" autoComplete="family-name" maxLength={80} {...text('lastName')} />
            <Field
              label="Teléfono"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={values.phone}
              onChange={(e) => {
                setValues((current) => ({ ...current, phone: onlyDigits(e.target.value, 10) }));
                setSavedAt(false);
              }}
            />
          </Section>

          <Section title="Medio de pago">
            {changeCard ? (
              <>
                <CardFields value={card} onChange={setCard} />
                <p className="text-sm text-muted-foreground">Guardamos solo el titular, los últimos 4 dígitos y el vencimiento.</p>
              </>
            ) : (
              <p className="rounded-md border-2 border-tinta bg-papel p-3 tabular-nums">
                <span className="font-semibold">
                  {saved.brand} •••• {saved.last4}
                </span>
                <br />
                <span className="text-sm text-muted-foreground">
                  {saved.holderName} · vence {String(saved.expMonth).padStart(2, '0')}/{String(saved.expYear).slice(-2)}
                </span>
              </p>
            )}
            <Button type="button" variant="outline" size="lg" className="self-start" onClick={() => setChangeCard(!changeCard)}>
              {changeCard ? 'Dejar mi tarjeta actual' : 'Cambiar tarjeta'}
            </Button>
          </Section>

          <Section title="Dirección del medio de pago">
            <Field label="Calle y número" autoComplete="address-line1" maxLength={120} {...text('streetAddress')} />
            <Field label="Colonia" autoComplete="address-line2" maxLength={80} {...text('neighborhood')} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ciudad" autoComplete="address-level2" maxLength={80} {...text('city')} />
              <Field label="Estado" autoComplete="address-level1" maxLength={80} {...text('state')} />
            </div>
            <Field
              label="Código postal"
              inputMode="numeric"
              autoComplete="postal-code"
              className="w-40"
              value={values.postalCode}
              onChange={(e) => {
                setValues((current) => ({ ...current, postalCode: onlyDigits(e.target.value, 5) }));
                setSavedAt(false);
              }}
            />
          </Section>

          <FormError>{error}</FormError>
          {savedAt && (
            <p role="status" className="flex items-center gap-2 font-semibold text-exito">
              <CheckCircleIcon weight="fill" className="size-6 shrink-0" aria-hidden />
              Cambios guardados
            </p>
          )}
          <Button type="submit" size="xl" disabled={saving} aria-busy={saving || undefined} className="w-full disabled:opacity-100">
            {saving ? <FrijolLoader label="Guardando" /> : 'Guardar cambios'}
          </Button>
        </form>
      </Paper>

      <div className="flex flex-col gap-3">
        <Button variant="outline" size="lg" onClick={logout}>
          <SignOutIcon weight="bold" data-icon="inline-start" />
          Cerrar sesión
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="lg" className="text-destructive">
              <UserMinusIcon weight="bold" data-icon="inline-start" />
              Darme de baja
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent data-theme="papel" className="border-3 border-tinta bg-carta text-tinta">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-heading text-xl">¿Darte de baja?</AlertDialogTitle>
              <AlertDialogDescription>Ya no podrás entrar ni ordenar con esta cuenta.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => deactivate().catch((e: unknown) => setError(errorMessage(e)))}>
                Darme de baja
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </main>
  );
}
