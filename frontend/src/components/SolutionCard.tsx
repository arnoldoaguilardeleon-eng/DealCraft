import type { Solution } from "../types/solution";
import styles from "./SolutionCard.module.css";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency }).format(cents / 100);
}

export function SolutionCard({ solution }: { solution: Solution }) {
  return (
    <article className={styles.card}>
      <p className={styles.category}>{solution.category}</p>
      <h2>{solution.name}</h2>
      <p>{solution.description}</p>
      <ul>
        {solution.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <p className={styles.price}>
        Desde <strong>{formatPrice(solution.basePriceCents, solution.currency)}</strong>
        <br />
        <small>{solution.licenseType}</small>
      </p>
    </article>
  );
}
