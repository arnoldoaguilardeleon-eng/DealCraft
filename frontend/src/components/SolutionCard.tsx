import { Link } from "react-router";
import type { Solution } from "../types/solution";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./SolutionCard.module.css";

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
        <small>{billingUnitLabel(solution.billingUnit)}</small>
      </p>
      <Link to={`/solutions/${solution.id}`} className={styles.action}>
        Configurar
      </Link>
    </article>
  );
}
