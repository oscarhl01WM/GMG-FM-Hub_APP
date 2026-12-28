const noticeKey = "hub.routes.notice";

/** Conserva el resultado del guardado durante el regreso al listado. */
export function saveRouteNotice(message: string) {
  try { sessionStorage.setItem(noticeKey, message); } catch { /* El guardado no depende del almacenamiento del navegador. */ }
}

export function takeRouteNotice(): string {
  try {
    const message = sessionStorage.getItem(noticeKey) ?? "";
    sessionStorage.removeItem(noticeKey);
    return message;
  } catch { return ""; }
}
