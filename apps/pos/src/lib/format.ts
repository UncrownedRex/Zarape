const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

/** "$95.00": siempre con $ y dos decimales (voz de la marca). */
export function formatPrice(value: number): string {
  return currency.format(value);
}

/** Precio en la carta: sin centavos si es cerrado ("$95"). */
export function formatCardPrice(value: number): string {
  return Number.isInteger(value) ? `$${value}` : formatPrice(value);
}

/** Turno con tres dígitos: "042". */
export function formatTicket(ticketNumber: number): string {
  return String(ticketNumber).padStart(3, '0');
}

/** Cuánto lleva esperando una comanda: "ahora", "5 min", "1 h 05 min". */
export function formatElapsed(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

const leonDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' });

/** Hoy en León como AAAA-MM-DD (la API busca comandas por día local). */
export function today(): string {
  return leonDay.format(new Date());
}

const dateTime =new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}
