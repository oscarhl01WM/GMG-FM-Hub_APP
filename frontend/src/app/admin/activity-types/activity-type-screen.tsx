"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActivityTypeDefaults } from "./activity-type-defaults";
import { getActivityType, type ActivityPropertyType, type ActivityType } from "./activity-types-client";
import type { ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";
import styles from "./activity-types-page.module.css";

const propertyLabels: Record<ActivityPropertyType, string> = {
  multiSelect: "Selección múltiple",
  select: "Selección única",
  text: "Texto",
  textarea: "Texto de varias líneas",
  phoneNumber: "Teléfono",
  number: "Número",
};

function describeCriterion(criterion: ActivityCriterion | null | undefined): string {
  if (!criterion) return "Sin criterio predeterminado";
  switch (criterion.kind) {
    case "minimumGrade": return `Nota mínima: ${criterion.minimum ?? "sin definir"}`;
    case "attendance": return "Asistencia";
    case "passFail": return "Aprobado/reprobado";
    case "modules": return "Completitud de módulos";
  }
}

/** Presenta el detalle o el formulario en rutas independientes. */
export function ActivityTypeScreen({ id, mode }: { id: string; mode: "detail" | "edit" }) {
  const router = useRouter();
  const [detail, setDetail] = useState<ActivityType | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const detailPath = `/admin/activity-types/${encodeURIComponent(id)}`;

  useEffect(() => {
    let active = true;
    void getActivityType(id).then(result => {
      if (active) { setDetail(result); setError(""); setLoadedId(id); setLoading(false); }
    }).catch(reason => {
      if (active) {
        setDetail(null);
        setError(reason instanceof Error ? reason.message : "No fue posible consultar el tipo.");
        setLoadedId(id);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [id]);

  if (loading || loadedId !== id) return <p role="status">Cargando tipo de actividad…</p>;
  if (!detail) return <section className={`panel ${styles.detail}`}>
    <p role="alert">{error}</p>
    <Link className={styles.secondaryButton} href="/admin/activity-types">Volver a tipos de actividad</Link>
  </section>;

  return <section className={`panel ${styles.detail}`} aria-labelledby="activity-type-title">
    <div className={styles.detailHeader}>
      <div>
        <h2 id="activity-type-title">{detail.name}</h2>
        <p>Nombre interno: {detail.internalName} · Tipo: {propertyLabels[detail.propertyType]}</p>
      </div>
      {mode === "detail" && <Link className={`${styles.secondaryButton} ${styles.backLink}`} href="/admin/activity-types">
        <span aria-hidden="true">←</span> Volver a tipos de actividad
      </Link>}
    </div>
    {mode === "detail" ? <>
      <h3>Descripción</h3><p>{detail.description || "Sin descripción"}</p>
      <h3>Criterio predeterminado</h3>
      <p>{describeCriterion(detail.defaultCriterion ?? detail.defaultCriteria?.[0])}</p>
      <h3>Espacios reservados en rutas</h3>
      <p>{detail.isPlaceholder ? "Permitidos" : "No permitidos"}</p>
      <h3>Propiedades especiales</h3>
      {detail.specialProperties.length === 0 ? <p>No hay propiedades especiales.</p> : <ul>
        {detail.specialProperties.map(property => <li key={property.id}>
          {property.name} · {property.isLocal ? "Local" : "Vinculada a HubSpot"} · {propertyLabels[property.propertyType]} · {property.isRequiredForCompletion ? "Requerida para captura" : "Opcional"}
          {property.options && <ul>{property.options.map(option => <li key={option.value}>{option.label}{option.hidden ? " (oculta)" : ""}</li>)}</ul>}
        </li>)}
      </ul>}
    </> : <>
      <ActivityTypeDefaults key={detail.id} detail={detail}
        onCancel={() => router.push("/admin/activity-types")}
        onSaved={async () => router.push(detailPath)} />
    </>}
  </section>;
}
