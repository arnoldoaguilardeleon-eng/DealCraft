import { useEffect, useState } from "react";
import { Link } from "react-router";
import { listQuotes } from "../services/quotesApi";
import type { QuoteSummary } from "../types/savedQuote";
import { formatPrice } from "../utils/formatPrice";
import { quoteStatusLabel } from "../utils/quoteStatusLabel";

const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export function QuotesPage() {
  const [quotes, setQuotes] = useState<QuoteSummary[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    listQuotes(controller.signal)
      .then(setQuotes)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <Link to="/">← Volver al catálogo</Link>
      <h1>Cotizaciones</h1>
      {failed && <p role="alert" className="error">No pudimos cargar las cotizaciones. Recarga la página.</p>}
      {!failed && !quotes && <p role="status">Cargando…</p>}
      {quotes?.length === 0 && <p>Todavía no hay cotizaciones.</p>}
      <ul>
        {quotes?.map((q) => (
          <li key={q.id}>
            <Link to={`/quotes/${q.id}`}>{dateFormat.format(new Date(q.createdAt))}</Link>
            {` · ${q.solutionId} · ${quoteStatusLabel(q.status)} · ${formatPrice(q.monthlyTotalCents, q.currency)} al mes`}
          </li>
        ))}
      </ul>
    </main>
  );
}
