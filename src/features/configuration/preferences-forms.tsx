"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { savePreferences, usePreferences } from "./local-preferences";
import { layerLabels, validZoom, validateProvider, workspaceLabel } from "./preferences";
import type { Layer, Preferences, TileProvider } from "./preferences";

const layers = Object.entries(layerLabels) as [Layer, string][];

function PreferenceForm({ children, formKey, submit }: {
  children: ReactNode;
  formKey: string;
  submit: (data: FormData) => string | null;
}) {
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = submit(new FormData(event.currentTarget));
    setFeedback({ text: error ?? "Paramètres enregistrés dans ce navigateur.", error: Boolean(error) });
  }

  return (
    <form key={formKey} className="surface section-panel map-settings configuration-form" onSubmit={onSubmit}>
      {children}
      <button className="primary-action" type="submit">Enregistrer</button>
      {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    </form>
  );
}

function commit(update: (current: Preferences) => Preferences) {
  return savePreferences(update) ? null : "Le navigateur n’a pas pu enregistrer les paramètres.";
}

export function GeneralForm() {
  const { general } = usePreferences();
  return (
    <PreferenceForm formKey={JSON.stringify(general)} submit={(data) => {
      const label = workspaceLabel(data.get("workspace"));
      if (!label) return "Indiquez un libellé de 1 à 60 caractères.";
      const dateStyle = data.get("dateStyle") === "short" ? "short" : "long";
      return commit((current) => ({ ...current, general: { workspaceLabel: label, dateStyle } }));
    }}>
      <label htmlFor="workspace">Libellé de l’espace</label>
      <input id="workspace" name="workspace" defaultValue={general.workspaceLabel} required maxLength={60} />
      <label htmlFor="date-style">Format des dates</label>
      <select id="date-style" name="dateStyle" defaultValue={general.dateStyle}>
        <option value="long">Long · 8 décembre 2026</option>
        <option value="short">Court · 08/12/2026</option>
      </select>
    </PreferenceForm>
  );
}

export function MapSettingsForm({ departments }: { departments: { id: string; name: string }[] }) {
  const { map } = usePreferences();
  return (
    <PreferenceForm formKey={JSON.stringify(map)} submit={(data) => {
      const territory = String(data.get("territory") ?? "");
      const zoom = Number(data.get("zoom"));
      if (!validZoom(zoom)) return "Choisissez un seuil de zoom entier de 8 à 16.";
      if (territory && !departments.some(({ id }) => id === territory)) return "Choisissez un département importé.";
      return commit((current) => ({
        ...current,
        map: {
          territoryId: territory, labelZoom: zoom,
          layers: {
            boundaries: data.has("boundaries"), communeNames: data.has("communeNames"), places: data.has("places"),
          },
        },
      }));
    }}>
      <label htmlFor="start-territory">Département à l’ouverture</label>
      <select id="start-territory" name="territory" defaultValue={map.territoryId}>
        <option value="">Premier département importé</option>
        {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      <label htmlFor="label-zoom">Zoom minimal des noms permanents</label>
      <input id="label-zoom" type="number" min={8} max={16} required name="zoom" defaultValue={map.labelZoom} />
      <fieldset className="layer-options">
        <legend>Couches affichées à l’ouverture</legend>
        {layers.map(([layer, label]) => (
          <label key={layer}><input type="checkbox" name={layer} defaultChecked={map.layers[layer]} /> {label}</label>
        ))}
      </fieldset>
    </PreferenceForm>
  );
}

export function ProviderForm({ environment }: { environment: TileProvider | null }) {
  const { background } = usePreferences();
  return (
    <PreferenceForm formKey={JSON.stringify(background)} submit={(data) => {
      const requested = data.get("choice");
      const choice = requested === "vector" || requested === "custom" ? requested : "environment";
      const fields = { url: data.get("tileUrl"), attribution: data.get("attribution"), attributionUrl: data.get("attributionUrl") };
      const provided = Object.values(fields).some((field) => typeof field === "string" && field.trim());
      const custom = provided ? validateProvider(fields) : null;
      if ((choice === "custom" || provided) && !custom) return "Renseignez un modèle XYZ HTTPS et une attribution avec un lien HTTPS.";
      return commit((current) => ({ ...current, background: { choice, custom } }));
    }}>
      <label htmlFor="provider-choice">Fond à l’ouverture</label>
      <select id="provider-choice" name="choice" defaultValue={background.choice}>
        <option value="vector">Contours seuls</option>
        <option value="environment">Fond serveur{environment ? "" : " (indisponible)"}</option>
        <option value="custom">Fond personnalisé</option>
      </select>
      <label htmlFor="tile-url">Modèle d’URL XYZ</label>
      <input id="tile-url" name="tileUrl" inputMode="url" maxLength={1000} defaultValue={background.custom?.url}
        placeholder="https://tuiles.example/{z}/{x}/{y}.png" />
      <label htmlFor="provider-credit">Texte d’attribution</label>
      <input id="provider-credit" name="attribution" maxLength={120} defaultValue={background.custom?.attribution} />
      <label htmlFor="provider-credit-url">Lien d’attribution</label>
      <input id="provider-credit-url" name="attributionUrl" type="url" maxLength={1000}
        defaultValue={background.custom?.attributionUrl} />
      <p>Les modèles d’URL et les attributions sont publics. Utilisez un fournisseur autorisé et une URL sans secret.</p>
    </PreferenceForm>
  );
}
