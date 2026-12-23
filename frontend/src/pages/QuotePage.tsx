import { Link, useParams } from "react-router";
import { StatusActions } from "../components/StatusActions";
import { QuotePanel } from "../components/QuotePanel";
import { useSavedQuote } from "../hooks/useSavedQuote";
import { quoteStatusLabel } from "../utils/quoteStatusLabel";
import styles from "./QuotePage.module.css";

const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeStyle: "short" });

export function QuotePage() {
  const { id = "" } = useParams();
  const { state, retry } = useSavedQuote(id);

  return (
    <main>
      <Link to="/">← Volver al catálogo</Link> · <Link to="/quotes">Ver cotizaciones</Link>

      {state.status === "loading" && <p role="status">Cargando cotización…</p>}

      {state.status === "not_found" && (
        <div role="alert" className="error">
          <p>Esa cotización no existe.</p>
        </div>
      )}

      {state.status === "error" && (
        <div role="alert" className="error">
          <p>No pudimos cargar la cotización. {state.message}.</p>
          <button type="button" onClick={retry}>Reintentar</button>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <h1>Cotización de {state.saved.quote.lines.find((line) => line.kind === "base")?.name ?? "la solución"}</h1>
          <dl className={styles.meta}>
            <div>
              <dt>Estado</dt>
              <dd>{quoteStatusLabel(state.saved.status)}</dd>
            </div>
            <div>
              <dt>Fecha</dt>
              <dd>{dateFormat.format(new Date(state.saved.createdAt))}</dd>
            </div>
            {state.saved.users !== null && (
              <div>
                <dt>Usuarios</dt>
                <dd>{state.saved.users}</dd>
              </div>
            )}
            <div>
              <dt>Folio</dt>
              <dd className={styles.folio}>{state.saved.id}</dd>
            </div>
          </dl>

          <StatusActions key={state.saved.id} id={state.saved.id} status={state.saved.status} onChanged={retry} />

          <QuotePanel quote={{ status: "ready", quote: state.saved.quote }} />
          <p className={styles.note}>
            Los importes son una copia del momento en que se guardó la cotización: si el catálogo cambia después, esta no se modifica.
          </p>

          <p>
            <Link to={`/solutions/${encodeURIComponent(state.saved.solutionId)}`}>Configurar de nuevo</Link>
          </p>
        </>
      )}
    </main>
  );
}
