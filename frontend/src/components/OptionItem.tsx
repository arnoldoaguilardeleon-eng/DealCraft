import type { SolutionOption } from "../types/configurator";
import { billingUnitLabel } from "../utils/billingUnitLabel";
import { formatPrice } from "../utils/formatPrice";
import styles from "./OptionItem.module.css";

interface Props {
  option: SolutionOption;
  checked: boolean;
  onToggle: (id: string) => void;
}

export function OptionItem({ option, checked, onToggle }: Props) {
  return (
    <label className={`${styles.item} ${checked ? styles.checked : ""}`}>
      <input type="checkbox" checked={checked} onChange={() => onToggle(option.id)} />
      <span className={styles.text}>
        <strong>{option.name}</strong>
        <span>{option.description}</span>
        <small>
          {formatPrice(option.priceCents)} {billingUnitLabel(option.billingUnit)}
        </small>
      </span>
    </label>
  );
}
