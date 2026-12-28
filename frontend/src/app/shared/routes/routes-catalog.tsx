"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RouteList } from "./route-list";
import { getRoutes, setRouteStatus, type RouteVersion } from "./routes-client";
import { getRouteRole, type RouteRole } from "./route-session";
import { takeRouteNotice } from "./route-notice";
import styles from "./routes-page.module.css";

type Catalog = { role: RouteRole; versions: RouteVersion[] };

export function RoutesCatalog() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const role = await getRouteRole();
        const versions = await getRoutes(includeInactive);
        if (!Array.isArray(versions)) throw new Error("No fue posible consultar las rutas.");
        if (active) {
          const savedNotice = takeRouteNotice();
          if (savedNotice) setNotice(savedNotice);
          setCatalog({ role, versions }); setError("");
        }
      } catch (reason) {
        if (active) { setCatalog(null); setError(reason instanceof Error ? reason.message : "No fue posible consultar las rutas."); }
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [attempt, includeInactive]);

  async function changeStatus(version: RouteVersion) {
    setBusy(true); setError(""); setNotice("");
    try { await setRouteStatus(version.versionId, version.version, !version.isActive); setNotice("El estado de la versión se actualizó."); setAttempt(value => value + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No fue posible cambiar el estado."); }
    finally { setBusy(false); }
  }

  if (loading) return <p role="status">Cargando rutas…</p>;
  if (!catalog) return <section className={styles.catalog}><p role="alert" className={styles.error}>{error}</p>
    <button type="button" className={styles.secondaryButton} onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Reintentar</button></section>;

  return <section className={styles.catalog} aria-label="Rutas">
    <div className={styles.header}><div><h2>Rutas y versiones</h2><p>Consulta las rutas y crea nuevas versiones.</p></div>
      <Link className={styles.primaryButton} href="/shared/routes/new">Crear ruta</Link></div>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <label><input type="checkbox" checked={includeInactive} onChange={event => setIncludeInactive(event.target.checked)} /> Mostrar versiones inactivas</label>
    <RouteList versions={catalog.versions} role={catalog.role} busy={busy}
      onCopy={version => router.push(`/shared/routes/${encodeURIComponent(version.versionId)}/copy`)}
      onStatus={version => void changeStatus(version)} />
  </section>;
}
