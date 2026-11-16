import type { OrderStatus } from '@zarape/shared';
import { useEffect, useEffectEvent, useState } from 'react';
import { io } from 'socket.io-client';
import { API_BASE, storedToken } from './api';

/** Aviso del socket: una comanda se pagó o cambió de estatus (docs/arquitectura.md). */
export interface OrderChanged {
  id: number;
  ticketNumber: number | null;
  status: OrderStatus;
}

/**
 * Entra a la sala de cocina o de turnos de una sucursal. El socket solo avisa:
 * `onSync` pide la lista por REST al conectar (y al reconectar) y `onChange` llega con cada aviso.
 * Devuelve si hay conexión en vivo.
 */
export function useBranchRoom(
  room: 'kitchen' | 'tickets',
  branchId: number,
  onSync: () => void,
  onChange: (event: OrderChanged) => void,
): boolean {
  const [live, setLive] = useState(false);
  const sync = useEffectEvent(onSync);
  const change = useEffectEvent(onChange);

  useEffect(() => {
    const socket = io(API_BASE || undefined, {
      // La sala de cocina pide el JWT del empleado; se lee en cada intento de conexión
      auth: (send) => send(room === 'kitchen' ? { token: storedToken.read() } : {}),
    });
    socket.on('connect', () => {
      socket.emit('join', { room, branchId }, (ack: { ok: boolean }) => setLive(ack.ok));
      sync();
    });
    socket.on('disconnect', () => setLive(false));
    socket.on('order:changed', (event: OrderChanged) => change(event));
    // Sin socket (red caída al abrir) la lista igual se pide una vez
    sync();
    return () => {
      socket.disconnect();
    };
  }, [room, branchId]);

  return live;
}
