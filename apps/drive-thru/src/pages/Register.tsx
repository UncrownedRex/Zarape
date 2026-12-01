import { ArrowLeftIcon } from '@phosphor-icons/react';
import { passwordError } from '@zarape/shared';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { type FormEvent, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { CardFields, Field, FormError, Paper, Section } from '@/components/fields';
import { cardValuesError, EMPTY_CARD, toCard } from '@/lib/card';
import { PasswordField } from '@/components/PasswordField';
import { errorMessage } from '@/lib/api';
import { onlyDigits } from '@/lib/format';
import { useAuth } from '@/session';

const EMPTY = {
  username: '',
  password: '',
  firstName: '',
  lastName: '',
  phone: '',
  streetAddress: '',
  neighborhood: '',
  city: '',
  state: '',
  postalCode: '',
};
type Values = typeof EMPTY;
type Errors = Partial<Record<keyof Values, string>>;

function validate(v: Values): Errors {
  const need = (value: string, message: string) => (value.trim() ? undefined : message);
  return {
    username: /^[\w.-]{3,40}$/.test(v.username.trim()) ? undefined : 'De 3 a 40 letras, números, punto o guion, sin espacios.',
    password: passwordError(v.password) ?? undefined,
    firstName: need(v.firstName, 'Escribe tu nombre.'),
    lastName: need(v.lastName, 'Escribe tus apellidos.'),
    phone: v.phone.length === 10 ? undefined : 'El teléfono lleva 10 dígitos.',
    streetAddress: need(v.streetAddress, 'Escribe la calle y el número.'),
    neighborhood: need(v.neighborhood, 'Escribe la colonia.'),
    city: need(v.city, 'Escribe la ciudad.'),
    state: need(v.state, 'Escribe el estado.'),
    postalCode: v.postalCode.length === 5 ? undefined : 'El código postal lleva 5 dígitos.',
  };
}

/** RF17: registro. Acceso, datos personales, medio de pago y su dirección; todo es obligatorio. */
export function Register() {
  const { customer, register } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [card, setCard] = useState(EMPTY_CARD);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (customer) return <Navigate to="/" replace />;

  const set = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const text = (field: keyof Values) => ({
    value: values[field],
    error: errors[field],
    onChange: (e: { target: { value: string } }) => set(field, e.target.value),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(values);
    const cardInvalid = cardValuesError(card);
    setErrors(found);
    if (Object.values(found).some(Boolean) || cardInvalid) {
      setError(cardInvalid ?? 'Revisa los campos marcados.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { streetAddress, neighborhood, city, state, postalCode, ...personal } = values;
      await register({
        ...personal,
        username: personal.username.trim(),
        card: toCard(card),
        address: { streetAddress, neighborhood, city, state, postalCode },
      });
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-5">
      <Button asChild variant="ghost" size="lg" className="self-start">
        <Link to="/login">
          <ArrowLeftIcon weight="bold" data-icon="inline-start" />
          Entrar
        </Link>
      </Button>

      <Paper aria-labelledby="register-title">
        <div className="flex flex-col gap-1">
          <h1 id="register-title" className="font-heading text-[28px]/8">
            Registrarme
          </h1>
          <p className="text-muted-foreground">Todos los campos son obligatorios.</p>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-8">
          <Section title="Acceso">
            <Field label="Usuario" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} {...text('username')} />
            <PasswordField value={values.password} invalid={!!errors.password} onChange={(value) => set('password', value)} />
          </Section>

          <Section title="Datos personales">
            <Field label="Nombre" autoComplete="given-name" maxLength={60} {...text('firstName')} />
            <Field label="Apellidos" autoComplete="family-name" maxLength={80} {...text('lastName')} />
            <Field
              label="Teléfono"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10 dígitos"
              value={values.phone}
              error={errors.phone}
              onChange={(e) => set('phone', onlyDigits(e.target.value, 10))}
            />
          </Section>

          <Section title="Medio de pago">
            <CardFields value={card} onChange={setCard} />
            <p className="text-sm text-muted-foreground">Guardamos solo el titular, los últimos 4 dígitos y el vencimiento.</p>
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
              error={errors.postalCode}
              onChange={(e) => set('postalCode', onlyDigits(e.target.value, 5))}
            />
          </Section>

          <FormError>{error}</FormError>
          <Button type="submit" size="xl" disabled={submitting} aria-busy={submitting || undefined} className="w-full disabled:opacity-100">
            {submitting ? <FrijolLoader label="Registrando" /> : 'Registrarme'}
          </Button>
        </form>
      </Paper>
    </main>
  );
}
