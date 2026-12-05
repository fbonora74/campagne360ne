import { requireSupabaseMode } from "@/features/auth/server";
import { EmailLinkForm } from "@/features/auth/email-link-form";

export default function EmailLinkPage() {
  requireSupabaseMode();
  return <section className="surface section-panel">
    <h1>Confirmation du lien</h1>
    <p>Confirmez l’ouverture du lien de connexion ou de l’invitation reçue.</p>
    <EmailLinkForm />
  </section>;
}
