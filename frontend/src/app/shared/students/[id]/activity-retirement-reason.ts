export const maximumRetirementReasonScalars = 500;

/** Cuenta valores escalares Unicode sin dividir pares sustitutos ni truncar el motivo. */
export function validateRetirementReason(reason: string): { valid: boolean; count: number } {
  let count = 0;
  let wellFormed = true;
  for (const scalar of reason) {
    const code = scalar.charCodeAt(0);
    if (scalar.length === 1 && code >= 0xd800 && code <= 0xdfff) wellFormed = false;
    count += 1;
  }
  return { valid: wellFormed && count <= maximumRetirementReasonScalars, count };
}
