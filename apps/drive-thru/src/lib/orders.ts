import type { OrderStatus } from '@zarape/shared';
import { useEffect, useEffectEvent } from 'react';
import { io } from 'socket.io-client';
import { API_BASE } from './api';
import { formatTicket } from './format';
import type { Order } from './types';

/** Lo que se le dice al cliente en cada estado, con la voz de la marca. */
export function statusMessage(order: Pick<Order, 'status' | 'ticketNumber'>): string {
  const messages: Record<OrderStatus, string> = {
    PENDING: 'Falta el pago de este pedido.',
    PAID: 'Recibimos tu pedido. Ya casi entra al comal.',
    IN_KITCHEN: 'Se está cocinando. Cuando esté listo te cantamos.',
    READY: `¡Lotería! La ${formatTicket(order.ticketNumber)} ya está lista. Pasa a recogerla.`,
    DELIVERED: 'Entregado. Buen provecho.',
    CANCELLED: 'Este pedido se canceló.',
  };
  return messages[order.status];
}

/** Pedido que todavía no se entrega: el que le importa al cliente al abrir la app. */
export const isActive = (order: Order) => order.status === 'PAID' || order.status === 'IN_KITCHEN' || order.status === 'READY';

/**
 * Sigue un pedido por su QR. El socket solo avisa: `onChange` vuelve a pedirlo por REST,
 * también al reconectar.
 */
export function useOrderRoom(qrToken: string | undefined, onChange: () => void): void {
  const change = useEffectEvent(onChange);

  useEffect(() => {
    if (!qrToken) return;
    const socket = io(API_BASE || undefined);
    let first = true;
    socket.on('connect', () => {
      socket.emit('join', { room: 'order', qrToken });
      // Al reconectar pudo cambiar sin que llegara el aviso
      if (!first) change();
      first = false;
    });
    socket.on('order:changed', () => change());
    return () => {
      socket.disconnect();
    };
  }, [qrToken]);
}
