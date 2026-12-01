import { ArrowLeftIcon, CheckCircleIcon } from '@phosphor-icons/react';
import { passwordError } from '@zarape/shared';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Field, FormError, Paper } from '@/components/fields';
import { PasswordField } from '@/components/PasswordField';
import { api, errorMessage } from '@/lib/api';
import { onlyDigits } from '@/lib/format';

/**
 * RF16: recordar contraseña. El perfil no lleva correo: se confirma con usuario, teléfono y
 * últimos 4 dígitos de la tarjeta, y se pone una contraseña nueva.
 */
export function Recover() {
  const [values, setValues] = useState({ username: '', phone: '', last4: '', newPassword: '' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const set = (field: keyof typeof values, value: string) => setValues((current) => ({ ...current, [field]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid =
      (!values.username.trim() && 'Escribe tu usuario.') ||
      (values.phone.length !== 10 && 'El teléfono lleva 10 dígitos.') ||
      (values.last4.length !== 4 && 'Escribe los últimos 4 dígitos de tu tarjeta.') ||
      passwordError(values.newPassword);
    if (invalid) return setError(invalid);

    setSubmitting(true);
    setError(null);
    try {
      const { message } = await api<{ message: string }>('POST', '/customers/password-recovery', {
        ...values,
        username: values.username.trim(),
      });
      setDone(message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-4 p-5">
      <Button asChild variant="ghost" size="lg" className="self-start">
        <Link to="/login">
          <ArrowLeftIcon weight="bold" data-icon="inline-start" />
          Entrar
        </Link>
      </Button>

      <Paper aria-labelledby="recover-title">
        <div className="flex flex-col gap-1">
          <h1 id="recover-title" className="font-heading text-[28px]/8">
            Recordar contraseña
          </h1>
          <p className="text-muted-foreground">Confirma tus datos y elige una contraseña nueva.</p>
        </div>

        {done ? (
          <div className="flex flex-col gap-5" role="status">
            <p className="flex items-center gap-2 text-lg font-semibold text-exito">
              <CheckCircleIcon weight="fill" className="size-7 shrink-0" aria-hidden />
              {done}
            </p>
            <Button asChild size="xl" className="w-full">
              <Link to="/login">Entrar</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <Field
              label="Usuario"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={values.username}
              onChange={(e) => set('username', e.target.value)}
            />
            <Field
              label="Teléfono"
              type="tel"
              inputMode="numeric"
              placeholder="10 dígitos"
              value={values.phone}
              onChange={(e) => set('phone', onlyDigits(e.target.value, 10))}
            />
            <Field
              label="Últimos 4 dígitos de tu tarjeta"
              inputMode="numeric"
              className="w-56"
              value={values.last4}
              onChange={(e) => set('last4', onlyDigits(e.target.value, 4))}
            />
            <PasswordField label="Contraseña nueva" value={values.newPassword} onChange={(value) => set('newPassword', value)} />
            <FormError>{error}</FormError>
            <Button type="submit" size="xl" disabled={submitting} aria-busy={submitting || undefined} className="w-full disabled:opacity-100">
              {submitting ? <FrijolLoader label="Guardando" /> : 'Cambiar contraseña'}
            </Button>
          </form>
        )}
      </Paper>
    </main>
  );
}
