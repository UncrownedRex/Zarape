import { Button } from '@zarape/ui/components/button';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ComandaProvider } from '@/comanda';
import { Shell } from '@/components/Shell';
import { Home } from '@/pages/Home';
import { Login } from '@/pages/Login';
import { SessionProvider, useAuth } from '@/session';

// Lo que no se ve al abrir se carga aparte (el service worker lo precarga para usarlo sin red)
const Register = lazy(() => import('@/pages/Register').then((m) => ({ default: m.Register })));
const Recover = lazy(() => import('@/pages/Recover').then((m) => ({ default: m.Recover })));
const Order = lazy(() => import('@/pages/Order').then((m) => ({ default: m.Order })));
const Orders = lazy(() => import('@/pages/Orders').then((m) => ({ default: m.Orders })));
const OrderDetail = lazy(() => import('@/pages/OrderDetail').then((m) => ({ default: m.OrderDetail })));
const Profile = lazy(() => import('@/pages/Profile').then((m) => ({ default: m.Profile })));

const loading = (
  <main className="grid min-h-svh place-items-center p-6" aria-busy="true" aria-label="Cargando">
    <Skeleton className="h-72 w-full max-w-md rounded-carta" />
  </main>
);

/** Rutas del cliente: sin sesión mandan al login (RF16). */
function Protected() {
  const { customer, offline } = useAuth();
  if (customer === null) return <Navigate to="/login" replace />;
  if (customer === undefined) {
    if (!offline) return loading;
    return (
      <main className="grid min-h-svh place-items-center p-6 text-center">
        <div className="flex flex-col items-center gap-4">
          <img src="/jarro.svg" alt="" width={120} height={120} className="size-30" />
          <p className="text-lg">Sin internet. En cuanto vuelva la conexión, seguimos.</p>
          <Button size="xl" onClick={() => location.reload()}>
            Intentar otra vez
          </Button>
        </div>
      </main>
    );
  }
  return (
    <ComandaProvider>
      <Outlet />
    </ComandaProvider>
  );
}

/** Módulo III (drive thru): PWA móvil del cliente (RF16–RF20). */
export function App() {
  return (
    <SessionProvider>
      <Suspense fallback={loading}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/recover" element={<Recover />} />
          <Route element={<Protected />}>
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="order" element={<Order />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </SessionProvider>
  );
}
