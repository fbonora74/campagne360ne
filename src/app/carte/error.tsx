"use client";

export default function MapError({ reset }: { reset: () => void }) {
  return (
    <section className="surface section-panel">
      <h1>Carte indisponible</h1>
      <p role="alert">La carte n’a pas pu être chargée.</p>
      <button className="text-link" type="button" onClick={reset}>Réessayer</button>
    </section>
  );
}
