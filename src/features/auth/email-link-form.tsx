"use client";

import { useEffect, useRef } from "react";
import { verifyEmailLink } from "./actions";

export function EmailLinkForm() {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const fields = new URLSearchParams(location.hash.slice(1));
    if (!location.hash) return;
    for (const [name, field] of [["token", "token_hash"], ["type", "type"], ["invitation", "invitation"]]) {
      const input = form.current?.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = fields.get(field) ?? "";
    }
    history.replaceState(null, "", location.pathname);
  }, []);

  return <form ref={form} action={verifyEmailLink}>
    <input type="hidden" name="token" />
    <input type="hidden" name="type" />
    <input type="hidden" name="invitation" />
    <button className="primary-action" type="submit">Continuer</button>
  </form>;
}
