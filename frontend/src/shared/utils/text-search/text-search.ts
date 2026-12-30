/** Normaliza búsquedas sin tildes ni mayúsculas, conservando la letra ñ. */
export function normalizeSearch(value: string): string {
  return value.normalize("NFD").toLocaleLowerCase("es").replace(/n\u0303/g, "ñ")
    .replace(/\p{M}/gu, "").normalize("NFC");
}

export function containsSearch(value: string, search: string): boolean {
  return normalizeSearch(value).includes(normalizeSearch(search.trim()));
}
