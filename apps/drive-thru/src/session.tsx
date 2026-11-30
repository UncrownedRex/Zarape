import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, onSessionExpired, storedToken } from '@/lib/api';
import type { Customer } from '@/lib/types';

interface Session {
  /** `undefined` mientras se revisa el token guardado; `null` sin sesión. */
  customer: Customer | null | undefined;
  /** Sin red al abrir: hay sesión guardada pero no se pudo confirmar. */
  offline: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (profile: object) => Promise<void>;
  /** RDF1701: manda solo lo que cambió. */
  update: (changes: object) => Promise<void>;
  /** RDF1702: baja; el perfil no se borra. */
  deactivate: () => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<Session | null>(null);

/** Sesión del cliente del drive thru (RF16). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null | undefined>(() => (storedToken.read() ? undefined : null));
  const [offline, setOffline] = useState(false);

  const logout = useCallback(() => {
    storedToken.clear();
    setCustomer(null);
  }, []);

  const check = useCallback(() => {
    if (!storedToken.read()) return;
    api<Customer>('GET', '/customers/me').then(
      (found) => {
        setCustomer(found);
        setOffline(false);
      },
      (e: unknown) => {
        // Un 401 ya cerró la sesión (onSessionExpired). Sin red, se espera a que vuelva.
        if (!(e instanceof ApiError) || e.status !== 401) setOffline(true);
      },
    );
  }, []);

  useEffect(() => {
    onSessionExpired(logout);
    check();
    window.addEventListener('online', check);
    return () => window.removeEventListener('online', check);
  }, [logout, check]);

  const enter = useCallback(async (path: string, body: object) => {
    const response = await api<{ token: string; customer: Customer }>('POST', path, body);
    storedToken.save(response.token);
    setCustomer(response.customer);
    setOffline(false);
  }, []);

  const value = useMemo<Session>(
    () => ({
      customer,
      offline,
      login: (username, password) => enter('/customers/login', { username, password }),
      register: (profile) => enter('/customers', profile),
      update: async (changes) => setCustomer(await api<Customer>('PATCH', '/customers/me', changes)),
      deactivate: async () => {
        await api('DELETE', '/customers/me');
        logout();
      },
      logout,
    }),
    [customer, offline, enter, logout],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

// oxlint-disable-next-line react/only-export-components -- el hook vive junto a su proveedor
export function useAuth(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error('useAuth va dentro de <SessionProvider>.');
  return session;
}

/** Dentro de las pantallas con sesión: el cliente siempre existe. */
// oxlint-disable-next-line react/only-export-components
export function useCustomer(): Customer {
  const { customer } = useAuth();
  if (!customer) throw new Error('useCustomer va dentro de una ruta con sesión.');
  return customer;
}
