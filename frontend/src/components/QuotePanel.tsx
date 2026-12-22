import type { QuoteState } from "../hooks/useConfigurator";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./QuotePanel.module.css";

export function QuotePanel({ quote }: { quote: QuoteState }) {
  if (quote.status === "needs_users") {
    return <p role="status" className={styles.neutral}>Indica cuántos usuarios tendrá la organización para calcular el total.</p>;
  }
  if (quote.status === "loading") {
    return <p role="status" className={styles.neutral}>Calculando…</p>;
  }
  if (quote.status === "invalid") {
    return <p role="status" className={styles.neutral}>Corrige la configuración para ver el total.</p>;
  }
  if (quote.status === "error") {
    return <p role="alert" className={styles.error}>No pudimos calcular el total. {quote.message}.</p>;
  }

  const { currency, lines, subtotals, monthlyTotalCents } = quote.quote;
  return (
    <section aria-label="Cotización" className={styles.quote}>
      <ul className={styles.lines}>
        {lines.map((line) => (
          <li key={line.id}>
            <span>
              {line.name}
              <small>
                {line.billingUnit === "per_user"
                  ? `${line.quantity} × ${formatPrice(line.unitPriceCents, currency)} ${billingUnitLabel(line.billingUnit)}`
                  : `${formatPrice(line.unitPriceCents, currency)} ${billingUnitLabel(line.billingUnit)}`}
              </small>
            </span>
            <strong>{formatPrice(line.totalCents, currency)}</strong>
          </li>
        ))}
      </ul>
      <dl className={styles.totals}>
        {subtotals.per_user > 0 && (
          <div>
            <dt>Subtotal por usuario</dt>
            <dd>{formatPrice(subtotals.per_user, currency)}</dd>
          </div>
        )}
        {subtotals.per_organization > 0 && (
          <div>
            <dt>Subtotal por organización</dt>
            <dd>{formatPrice(subtotals.per_organization, currency)}</dd>
          </div>
        )}
        <div className={styles.total}>
          <dt>Total mensual</dt>
          <dd>{formatPrice(monthlyTotalCents, currency)}</dd>
        </div>
      </dl>
      <p className={styles.tax}>Importes mensuales en {currency}, sin impuestos.</p>
    </section>
  );
}
