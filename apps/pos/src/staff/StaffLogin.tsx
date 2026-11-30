import { EyeIcon, EyeSlashIcon, LockKeyIcon, SignInIcon, UserIcon, XIcon } from '@phosphor-icons/react';
import { greeting } from '@zarape/shared';
import { BoardField, BoardFieldButton } from '@zarape/ui/components/board-field';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { type FormEvent, useId, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import { useAuth } from './session';

type FieldErrors = { username?: string; password?: string };

/** RF01: acceso del personal (cocina). El formulario va en papel, sobre la mesa. */
export function StaffLogin() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const usernameId = useId();
  const passwordId = useId();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const missing: FieldErrors = {
      username: username.trim() ? undefined : 'Escribe tu usuario.',
      password: password ? undefined : 'Escribe tu contraseña.',
    };
    if (missing.username || missing.password) {
      setFieldErrors(missing);
      setError(null);
      (missing.username ? usernameRef : passwordRef).current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Algo salió mal. Intenta otra vez.');
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-svh place-items-center p-6">
      <section
        data-theme="papel"
        className="w-full max-w-md rounded-carta border-3 border-tinta bg-carta p-1.5 text-tinta shadow-carta"
      >
        <div className="flex flex-col gap-6 rounded-[2px] border-2 border-tinta p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <img src="/isotipo.svg" alt="El Zarape" width={64} height={64} className="size-16" />
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-[28px]/8">{greeting()}.</h1>
              <p className="text-muted-foreground">Ingresa tu usuario y contraseña.</p>
            </div>
          </div>

          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            <BoardField
              ref={usernameRef}
              id={usernameId}
              label="Usuario"
              icon={<UserIcon size={24} weight="bold" aria-hidden />}
              filled={username.trim().length > 0}
              error={fieldErrors.username}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setFieldErrors((f) => ({ ...f, username: undefined }));
              }}
            />
            <BoardField
              ref={passwordRef}
              id={passwordId}
              label="Contraseña"
              icon={<LockKeyIcon size={24} weight="bold" aria-hidden />}
              filled={password.length > 0}
              error={fieldErrors.password}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((f) => ({ ...f, password: undefined }));
              }}
              trailing={
                <BoardFieldButton
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeSlashIcon size={22} weight="bold" /> : <EyeIcon size={22} weight="bold" />}
                </BoardFieldButton>
              }
            />

            {error && (
              <div role="alert" className="flex items-center gap-3 rounded-md border-2 border-tinta bg-papel p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-sm border-2 border-tinta bg-destructive text-background">
                  <XIcon size={20} weight="bold" aria-hidden />
                </span>
                <span className="font-semibold">{error}</span>
              </div>
            )}

            <Button
              type="submit"
              size="xl"
              disabled={submitting}
              aria-busy={submitting || undefined}
              className="mt-1 w-full disabled:opacity-100"
            >
              {submitting ? (
                <FrijolLoader label="Entrando" />
              ) : (
                <>
                  Entrar
                  <SignInIcon size={22} weight="bold" aria-hidden />
                </>
              )}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
