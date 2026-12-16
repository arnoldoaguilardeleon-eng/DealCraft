import type { ValidationState } from "../hooks/useConfigurator";
import type { SolutionOption } from "../types/configurator";
import { describeIssue } from "../utils/describeIssue";
import styles from "./ValidationPanel.module.css";

export function ValidationPanel({ validation, options }: { validation: ValidationState; options: SolutionOption[] }) {
  if (validation.status === "checking") {
    return <p role="status" className={styles.neutral}>Validando…</p>;
  }
  if (validation.status === "error") {
    return (
      <p role="alert" className={styles.invalid}>
        No pudimos validar la configuración. {validation.message}.
      </p>
    );
  }
  if (validation.valid) {
    return <p role="status" className={styles.valid}>✔ Configuración válida.</p>;
  }
  return (
    <div role="alert" className={styles.invalid}>
      <p>La configuración no es válida:</p>
      <ul>
        {validation.issues.map((issue) => (
          <li key={`${issue.code}-${issue.optionId}-${issue.relatedOptionId ?? ""}`}>{describeIssue(issue, options)}</li>
        ))}
      </ul>
    </div>
  );
}
