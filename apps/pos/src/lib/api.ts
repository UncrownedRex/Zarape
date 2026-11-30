/**
 * Cliente HTTP del punto de venta. En desarrollo Vite redirige /api, /photos y /socket.io a la API
 * (puerto 3000); en producción VITE_API_URL apunta al origen de la API.
 */
export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

const TOKEN_KEY = 'zarape.pos.token';

/** Sesión del personal (cocina). El kiosko y la pantalla de turnos no la usan. */
export const storedToken = {
  // localStorage: la tableta de cocina es fija y la sesión aguanta recargas; "Salir" la cierra
  read: () => safely(() => localStorage.getItem(TOKEN_KEY)),
  save: (token: string) => safely(() => localStorage.setItem(TOKEN_KEY, token)),
  clear: () => safely(() => localStorage.removeItem(TOKEN_KEY)),
};

function safely<T>(action: () => T): T | null {
  try {
    return action();
  } catch {
    return null;
  }
}

/** Error de la API con el mensaje listo para mostrar. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Se llama cuando la API responde 401 (sesión vencida): SessionProvider cierra la sesión. */
let onExpired: (() => void) | undefined;
export function onSessionExpired(fn: () => void): void {
  onExpired = fn;
}

export async function api<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const token = storedToken.read();
  let response: Response;
  try {
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const init: RequestInit =
      body === undefined
        ? { method, headers }
        : { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    response = await fetch(`${API_BASE}/api${path}`, init);
  } catch {
    throw new ApiError(0, 'Sin internet. Revisa la conexión e intenta otra vez.');
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    if (response.status === 401 && path !== '/auth/login') onExpired?.();
    const message = Array.isArray(data.message) ? data.message.join(' ') : data.message;
    throw new ApiError(response.status, message ?? 'Algo salió mal. Intenta otra vez.');
  }
  return (await response.json()) as T;
}

/** Las fotos subidas vienen como /photos/…; las URL https se usan tal cual. */
export function photoSrc(photoUrl: string): string {
  return photoUrl.startsWith('/') ? `${API_BASE}${photoUrl}` : photoUrl;
}
