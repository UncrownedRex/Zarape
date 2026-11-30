const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

/** "$95.00": siempre con $ y dos decimales (voz de la marca). */
export function formatPrice(value: number): string {
  return currency.format(value);
}

const dateTime = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}

/** Fecha y hora cortas para tablas: "16 nov 2026, 9:41 a.m." */
const shortDateTime = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export function formatShortDateTime(iso: string): string {
  return shortDateTime.format(new Date(iso));
}

const leonDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' });

/** Día en León como AAAA-MM-DD; `daysAgo` lo recorre hacia atrás. */
export function localDay(daysAgo = 0): string {
  return leonDay.format(new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000));
}

const dayLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "2026-11-16" → "16 nov". */
export function formatDay(day: string): string {
  return dayLabel.format(new Date(`${day}T00:00:00Z`));
}

/** Turno con tres dígitos: "042". */
export function formatTicket(ticketNumber: number | null): string {
  return ticketNumber === null ? '—' : String(ticketNumber).padStart(3, '0');
}

export const CHANNEL_LABELS = { KIOSK: 'En sitio', DRIVE_THRU: 'Drive thru' } as const;