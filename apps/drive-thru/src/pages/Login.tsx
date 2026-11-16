import { EyeIcon, EyeSlashIcon, LockKeyIcon, SignInIcon, UserIcon } from '@phosphor-icons/react';
import { BoardField, BoardFieldButton } from '@zarape/ui/components/board-field';
import { Button } from '@zarape/ui/components/button';
import { FrijolLoader } from '@zarape/ui/components/frijol';
import { type FormEvent, useId, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { FormError, Paper } from '@/components/fields';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/session';

/** RF16: usuario y contraseña, con "Registrarme" y "Recordar contraseña". */
export function Login() {
  const { customer, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [missing, setMissing] = useState<{ username?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const usernameId = useId();
  const passwordId = useId();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Ya con sesión, el inicio saluda por horario y nombre (RF16)
  if (customer) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = {
      username: username.trim() ? undefined : 'Escribe tu usuario.',
      password: password ? undefined : 'Escribe tu contraseña.',
    };
    setMissing(found);
    if (found.username || found.password) {
      setError(null);
      (found.username ? usernameRef : passwordRef).current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-6 p-5">
      <div className="flex flex-col items-center gap-4 text-center">
        <img src="/carta.svg" alt="El Zarape" width={117} height={180} className="h-44 w-auto -rotate-3 rounded-carta shadow-carta" />
        <p className="font-heading text-[28px]/8 text-balance">Sabor mexicano a tu ritmo.</p>
      </div>

      <Paper aria-labelledby="login-title">
        <h1 id="login-title" className="sr-only">
          Entrar
        </h1>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <BoardField
            ref={usernameRef}
            id={usernameId}
            label="Usuario"
            icon={<UserIcon size={24} weight="bold" aria-hidden />}
            filled={username.trim().length > 0}
            error={missing.username}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setMissing((m) => ({ ...m, username: undefined }));
            }}
          />
          <BoardField
            ref={passwordRef}
            id={passwordId}
            label="Contraseña"
            icon={<LockKeyIcon size={24} weight="bold" aria-hidden />}
            filled={password.length > 0}
            error={missing.password}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setMissing((m) => ({ ...m, password: undefined }));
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
          <FormError>{error}</FormError>
          <Button type="submit" size="xl" disabled={submitting} aria-busy={submitting || undefined} className="w-full disabled:opacity-100">
            {submitting ? (
              <FrijolLoader label="Entrando" />
            ) : (
              <>
                Entrar
                <SignInIcon weight="bold" aria-hidden />
              </>
            )}
          </Button>
        </form>

        <div className="flex flex-col gap-3">
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link to="/register">Registrarme</Link>
          </Button>
          <Link to="/recover" className="self-center py-2 font-semibold text-primary underline underline-offset-4">
            Recordar contraseña
          </Link>
        </div>
      </Paper>
    </main>
  );
}
