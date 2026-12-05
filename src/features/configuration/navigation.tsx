"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sections } from "./sections";

export function ConfigurationNavigation() {
  const pathname = usePathname();
  return (
    <nav className="surface configuration-nav" aria-label="Rubriques de configuration">
      {Object.entries(sections).map(([section, title]) => {
        const href = section === "territoires" ? "/configuration" : `/configuration/${section}`;
        return <Link key={section} href={href} aria-current={pathname === href ? "page" : undefined}>{title}</Link>;
      })}
    </nav>
  );
}
