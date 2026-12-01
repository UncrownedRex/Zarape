import { ForkKnifeIcon, type Icon, ReceiptIcon, UserIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { useOnlineStatus } from '@zarape/ui/hooks/use-online-status';
import { cn } from '@zarape/ui/lib/utils';
import { NavLink, Outlet } from 'react-router';

/** RF18: Perfil, Ordenar y Revisar pedido, siempre a un toque. */
const NAV: { to: string; label: string; icon: Icon }[] = [
  { to: '/profile', label: 'Perfil', icon: UserIcon },
  { to: '/order', label: 'Ordenar', icon: ForkKnifeIcon },
  { to: '/orders', label: 'Revisar pedido', icon: ReceiptIcon },
];

/** Marco de la app con sesión: aviso sin conexión, pantalla y barra inferior para una mano. */
export function Shell() {
  const online = useOnlineStatus();

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-2xl flex-col">
      {!online && (
        <p role="status" className="flex items-start gap-2 bg-maiz px-4 py-2 font-semibold text-tinta">
          <WifiSlashIcon weight="bold" className="mt-0.5 size-5 shrink-0" aria-hidden />
          Sin internet. Puedes ver el menú, pero para pagar necesitas conexión.
        </p>
      )}

      <div className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-mesa-linea bg-mesa pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-3">
          {NAV.map(({ to, label, icon: NavIcon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-sm font-semibold outline-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-ring',
                    isActive ? 'text-maiz' : 'text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <NavIcon weight={isActive ? 'fill' : 'bold'} className="size-7" aria-hidden />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
