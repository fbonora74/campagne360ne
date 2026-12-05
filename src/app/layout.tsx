import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { connection } from "next/server";
import { Navigation } from "@/components/navigation";
import { RegisterWorker } from "@/components/register-worker";
import { WorkspaceLabel } from "@/features/configuration/preference-display";
import { canPreviewAdministration, demoAccount } from "@/features/administration/demo-data";
import { applicationMode } from "@/features/persistence/mode";
import tokens from "@/theme/tokens.json";
import "@fontsource-variable/montserrat";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Campagne360NE", template: "%s | Campagne360NE" },
  description: "Espace de démonstration de la gestion administrative interne.",
  applicationName: "Campagne360NE",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = { themeColor: tokens.rail, viewportFit: "cover" };

const themeStyle = Object.fromEntries(
  Object.entries(tokens).map(([name, value]) => [`--${name}`, value]),
) as CSSProperties;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return (
    <html lang="fr" style={themeStyle}>
      <body>
        <a className="skip-link" href="#contenu">Aller au contenu</a>
        <div className="app-shell">
          <aside className="sidebar">
            <div className="brand">
              <span className="brand-mark" aria-hidden="true">360</span>
              <span>Campagne360NE</span>
            </div>
            <Navigation showConfiguration={applicationMode() === "supabase" || canPreviewAdministration(demoAccount.role)} />
          </aside>
          <div className="workspace">
            <header className="workspace-header">
              <WorkspaceLabel />
              <span className="demo-label">{applicationMode() === "demo" ? "Démonstration" : "Supabase"}</span>
            </header>
            <main id="contenu" tabIndex={-1} className="page">{children}</main>
          </div>
        </div>
        <RegisterWorker />
      </body>
    </html>
  );
}
