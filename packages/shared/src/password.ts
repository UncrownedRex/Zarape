/**
 * Contraseña del cliente del drive thru (RF17): 12 caracteres, empieza con letra y lleva
 * mayúsculas, minúsculas, números y al menos uno de `* $ _`. El front avisa al capturar;
 * la API vuelve a validar.
 */
export const PASSWORD_LENGTH = 12;

/** Cada regla con su texto, para mostrar cuáles ya se cumplen mientras se escribe. */
export const PASSWORD_RULES: readonly { label: string; test: (password: string) => boolean }[] = [
  { label: '12 caracteres', test: (password) => password.length === PASSWORD_LENGTH },
  { label: 'Empieza con letra', test: (password) => /^[A-Za-z]/.test(password) },
  { label: 'Una mayúscula', test: (password) => /[A-Z]/.test(password) },
  { label: 'Una minúscula', test: (password) => /[a-z]/.test(password) },
  { label: 'Un número', test: (password) => /\d/.test(password) },
  { label: 'Uno de * $ _', test: (password) => /[*$_]/.test(password) },
  { label: 'Solo letras, números y * $ _', test: (password) => /^[A-Za-z0-9*$_]+$/.test(password) },
];

/** Regresa el mensaje de la primera regla que falta, o `null` si la contraseña sirve. */
export function passwordError(password: string): string | null {
  const failed = PASSWORD_RULES.find((rule) => !rule.test(password));
  return failed ? `La contraseña lleva: ${failed.label.toLowerCase()}.` : null;
}
