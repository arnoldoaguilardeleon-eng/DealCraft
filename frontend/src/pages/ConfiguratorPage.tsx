import { Link, useParams } from "react-router";
import { OptionItem } from "../components/OptionItem";
import { QuotePanel } from "../components/QuotePanel";
import { ValidationPanel } from "../components/ValidationPanel";
import { useConfigurator } from "../hooks/useConfigurator";
import { MAX_USERS } from "../types/configurator";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./ConfiguratorPage.module.css";

export function ConfiguratorPage() {
  const { id = "" } = useParams();
  const { page, selected, validation, toggle, usersText, setUsersText, needsUsers, quote, retry } = useConfigurator(id);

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

          {needsUsers && (
            <label className={styles.users}>
              Número de usuarios
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_USERS}
                step={1}
                value={usersText}
                onChange={(event) => setUsersText(event.target.value)}
              />
            </label>
          )}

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

          <h2>Cotización</h2>
          <QuotePanel quote={quote} />

          <ValidationPanel validation={validation} options={page.options} />
        </>
      )}
    </main>
  );
}
