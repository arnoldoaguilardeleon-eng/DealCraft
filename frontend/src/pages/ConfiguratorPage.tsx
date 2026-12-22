import { Link, useParams } from "react-router";
import { OptionItem } from "../components/OptionItem";
import { ValidationPanel } from "../components/ValidationPanel";
import { useConfigurator } from "../hooks/useConfigurator";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./ConfiguratorPage.module.css";

export function ConfiguratorPage() {
  const { id = "" } = useParams();
  const { page, selected, validation, toggle, retry } = useConfigurator(id);

  return (
    <main>
      <Link to="/">← Volver al catálogo</Link>

      {page.status === "loading" && <p role="status">Cargando configurador…</p>}

      {page.status === "not_found" && (
        <div role="alert" className="error">
          <p>Esa solución no existe o ya no está disponible.</p>
        </div>
      )}

      {page.status === "error" && (
        <div role="alert" className="error">
          <p>No pudimos cargar el configurador. {page.message}.</p>
          <button type="button" onClick={retry}>Reintentar</button>
        </div>
      )}

      {page.status === "ready" && (
        <>
          <h1>Configurar {page.solution.name}</h1>
          <p>{page.solution.description}</p>
          <p className={styles.base}>
            Licencia base: <strong>{formatPrice(page.solution.basePriceCents, page.solution.currency)}</strong>{" "}
            {billingUnitLabel(page.solution.billingUnit)}
          </p>

          <h2>Módulos adicionales</h2>
          {page.options.length === 0 ? (
            <p>Esta solución no tiene módulos adicionales.</p>
          ) : (
            <div className={styles.list}>
              {page.options.map((option) => (
                <OptionItem
                  key={option.id}
                  option={option}
                  checked={selected.includes(option.id)}
                  onToggle={toggle}
                />
              ))}
            </div>
          )}

          <h2>Resumen</h2>
          <ul className={styles.summary}>
            <li>Licencia base de {page.solution.name}</li>
            {page.options
              .filter((option) => selected.includes(option.id))
              .map((option) => (
                <li key={option.id}>
                  {option.name} — {formatPrice(option.priceCents)} {billingUnitLabel(option.billingUnit)}
                </li>
              ))}
          </ul>
          <p className={styles.note}>El total lo calculará el motor de cotización del backend en la siguiente fase.</p>

          <ValidationPanel validation={validation} options={page.options} />
        </>
      )}
    </main>
  );
}
