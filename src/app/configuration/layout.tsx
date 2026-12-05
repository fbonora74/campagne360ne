import { notFound } from "next/navigation";
import { canPreviewAdministration, demoAccount } from "@/features/administration/demo-data";
import { ConfigurationNavigation } from "@/features/configuration/navigation";
import { applicationMode } from "@/features/persistence/mode";

export const metadata = { title: "Configuration" };

export default function ConfigurationLayout({ children }: { children: React.ReactNode }) {
  if (applicationMode() === "demo" && !canPreviewAdministration(demoAccount.role)) notFound();

  return (
    <>
      <header className="page-heading">
        <h1>Configuration</h1>
        <p>Consultez les référentiels et personnalisez les réglages de ce navigateur.</p>
      </header>
      <ConfigurationNavigation />
      {children}
    </>
  );
}
