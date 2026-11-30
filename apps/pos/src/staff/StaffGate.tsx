import { Skeleton } from '@zarape/ui/components/skeleton';
import { Outlet } from 'react-router';
import { SessionProvider, useAuth } from './session';
import { StaffLogin } from './StaffLogin';

/** Pantallas del personal: sin sesión de empleado (ADMIN o KITCHEN) se muestra el login. */
export function StaffGate() {
  return (
    <SessionProvider>
      <Gate />
    </SessionProvider>
  );
}

function Gate() {
  const { employee } = useAuth();
  if (employee === undefined) {
    return (
      <main className="grid min-h-svh place-items-center p-6" aria-busy="true" aria-label="Cargando">
        <Skeleton className="h-72 w-full max-w-md rounded-carta" />
      </main>
    );
  }
  return employee ? <Outlet /> : <StaffLogin />;
}
