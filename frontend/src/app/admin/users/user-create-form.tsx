"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { hasValidPasswordLength } from "@/shared/utils/password-length/password-length";

export function UserCreateForm() {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    const form = new FormData(event.currentTarget);
    if (!hasValidPasswordLength(String(form.get("password") ?? ""))) {
      setMessage("La contraseña debe tener entre 8 y 128 caracteres.");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await apiRequest("/api/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), role: form.get("role"), temporaryPassword: form.get("password") }),
      });
      if (!response.ok) {
        setMessage("No se pudo crear la cuenta. Verifica el correo, perfil y contraseña temporal.");
        return;
      }
      router.push("/admin/users");
    } catch {
      setMessage("No fue posible conectar con el servicio.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return <section className="panel form-panel" aria-labelledby="new-user-heading">
    <h2 id="new-user-heading">Datos del usuario</h2>
    {message && <p className="status-message" role="alert">{message}</p>}
    <form className="hub-form" onSubmit={event => void create(event)}>
      <label htmlFor="user-email">Correo electrónico</label><input id="user-email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="user-role">Perfil</label><select className="hub-select" id="user-role" name="role"><option value="Coordination">Coordinación</option><option value="SuperAdmin">Super admin</option></select>
      <label htmlFor="temporary-password">Contraseña temporal</label><input id="temporary-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required />
      <p>Debe tener entre 8 y 128 caracteres e incluir mayúsculas, minúsculas y números. La persona deberá cambiarla al ingresar.</p>
      <div className="form-actions">
        <button type="submit" disabled={submitting}>{submitting ? "Guardando…" : "Guardar usuario"}</button>
        <Link className="secondary-link" href="/admin/users">Cancelar</Link>
      </div>
    </form>
  </section>;
}
