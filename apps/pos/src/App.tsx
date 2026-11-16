import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Kiosk } from '@/kiosk/Kiosk';

// Cocina y turnos van en otras tabletas: se cargan aparte para no pesarle al kiosko
const Kitchen = lazy(() => import('@/kitchen/Kitchen').then((m) => ({ default: m.Kitchen })));
const Tickets = lazy(() => import('@/tickets/Tickets').then((m) => ({ default: m.Tickets })));
const StaffGate = lazy(() => import('@/staff/StaffGate').then((m) => ({ default: m.StaffGate })));

/**
 * Módulo II (en sitio): kiosko en `/`, pantalla de turnos en `/tickets` y cocina en `/kitchen`
 * (con sesión de empleado). La ventanilla llega en su propia ruta.
 */
export function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/tickets" element={<Tickets />} />
        <Route element={<StaffGate />}>
          <Route path="/kitchen" element={<Kitchen />} />
        </Route>
        <Route path="*" element={<Kiosk />} />
      </Routes>
    </Suspense>
  );
}
