import { referenceErrorMessage } from "./repository";

export function DataUnavailable({ error }: { error: unknown }) {
  return <section className="surface section-panel" role="alert">
    <h2>Référentiel indisponible</h2>
    <p>{referenceErrorMessage(error)}</p>
  </section>;
}

