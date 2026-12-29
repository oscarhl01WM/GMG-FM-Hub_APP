const memoryNotices = new Map<string, string>();
const noticeKey = (studentId: string) => `rut03:student-route-notice:${studentId.toLowerCase()}`;

/** Conserva el aviso de éxito solo para la ficha que recibirá la navegación. */
export function saveAssignmentNotice(studentId: string, routeName: string): void {
  const key = noticeKey(studentId);
  memoryNotices.set(key, routeName);
  try { sessionStorage.setItem(key, routeName); } catch { /* La navegación conserva el aviso en memoria. */ }
}

export function takeAssignmentNotice(studentId: string): string {
  const key = noticeKey(studentId);
  let message = memoryNotices.get(key) ?? "";
  memoryNotices.delete(key);
  try {
    message = sessionStorage.getItem(key) ?? message;
    sessionStorage.removeItem(key);
  } catch { /* El almacenamiento puede estar deshabilitado. */ }
  return message;
}
