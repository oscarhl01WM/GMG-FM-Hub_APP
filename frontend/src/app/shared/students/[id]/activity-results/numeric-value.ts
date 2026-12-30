type NumericValue = { valid: true; value: number | null } | { valid: false };

function canonicalDecimal(value: string): string | null {
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(value);
  if (!match || !(match[2] || match[3])) return null;
  const exponent = Number(match[4] ?? "0");
  if (!Number.isSafeInteger(exponent)) return null;
  let digits = `${match[2]}${match[3] ?? ""}`.replace(/^0+/, "");
  if (!digits) return "0";
  const trailing = /0+$/.exec(digits)?.[0].length ?? 0;
  if (trailing) digits = digits.slice(0, -trailing);
  const adjusted = exponent - (match[3]?.length ?? 0) + trailing;
  if (!Number.isSafeInteger(adjusted)) return null;
  return `${match[1] === "-" ? "-" : ""}${digits}e${adjusted}`;
}

/** Evita enviar un número redondeado por la representación del navegador. */
export function parseNumericValue(input: string): NumericValue {
  if (input === "") return { valid: true, value: null };
  const value = Number(input);
  const original = canonicalDecimal(input);
  return Number.isFinite(value) && original !== null && original === canonicalDecimal(String(value))
    ? { valid: true, value } : { valid: false };
}
