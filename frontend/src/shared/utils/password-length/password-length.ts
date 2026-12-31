/** Coincide con el conteo de puntos de código de la política de la API. */
export function hasValidPasswordLength(password: string): boolean {
  const length = Array.from(password).length;
  return length >= 8 && length <= 128;
}
