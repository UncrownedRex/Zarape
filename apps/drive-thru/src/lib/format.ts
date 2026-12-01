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
export function formatTicket(ticketNumber: number | null): string {
  return String(ticketNumber ?? 0).padStart(3, '0');
}

const dateTime = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

/** "a 850 m" o "a 2.4 km". */
export function formatDistance(km: number): string {
  return km < 1 ? `a ${Math.round(km * 100) * 10} m` : `a ${km.toFixed(1)} km`;
}

/** "4242424242424242" → "4242 4242 4242 4242". */
export function groupDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})(?=.)/g, '$1 ');
}

export const onlyDigits = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);
