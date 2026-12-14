import { SolutionCard } from "../components/SolutionCard";
import { useSolutions } from "../hooks/useSolutions";

export function CatalogPage() {
  const { state, retry } = useSolutions();

  return (
    <main>
      <h1>DealCraft</h1>
      <p>De las necesidades empresariales a soluciones inteligentes.</p>

      {state.status === "loading" && <p role="status">Cargando catálogo…</p>}

      {state.status === "error" && (
        <div role="alert" className="error">
          <p>No pudimos cargar el catálogo. {state.message}.</p>
          <button type="button" onClick={retry}>Reintentar</button>
        </div>
      )}

      {state.status === "success" &&
        (state.solutions.length === 0 ? (
          <p>Todavía no hay soluciones publicadas.</p>
        ) : (
          <section className="grid" aria-label="Catálogo de soluciones">
            {state.solutions.map((solution) => (
              <SolutionCard key={solution.id} solution={solution} />
            ))}
          </section>
        ))}
    </main>
  );
}
