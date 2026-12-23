import { Link, useNavigate, useParams } from "react-router";
import { OptionItem } from "../components/OptionItem";
import { QuotePanel } from "../components/QuotePanel";
import { ValidationPanel } from "../components/ValidationPanel";
import { useConfigurator } from "../hooks/useConfigurator";
import { useSaveQuote } from "../hooks/useSaveQuote";
import { MAX_USERS } from "../types/configurator";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./ConfiguratorPage.module.css";

export function ConfiguratorPage() {
  const { id = "" } = useParams();
  const { page, selected, validation, toggle, usersText, setUsersText, needsUsers, users, quote, retry } = useConfigurator(id);
  const { state: saveState, save } = useSaveQuote();
  const navigate = useNavigate();

  // Solo se puede guardar lo que el backend ya validó y cotizó.
  const canSave = quote.status === "ready" && validation.status === "done" && validation.valid;

  async function handleSave() {
    const saved = await save(id, selected, needsUsers ? users : undefined);
    if (saved) navigate(`/quotes/${saved.id}`);
  }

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

          <div className={styles.actions}>
            <button type="button" onClick={handleSave} disabled={!canSave || saveState.status === "saving"}>
              {saveState.status === "saving" ? "Guardando…" : "Guardar cotización"}
            </button>
            {saveState.status === "error" && (
              <p role="alert" className={styles.saveError}>{saveState.message}.</p>
            )}
          </div>

          <ValidationPanel validation={validation} options={page.options} />
        </>
      )}
    </main>
  );
}
