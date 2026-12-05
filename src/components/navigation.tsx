"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const destinations = [
  { href: "/", label: "Accueil", glyph: "⌂" },
  { href: "/agenda", label: "Agenda", glyph: "▦" },
  { href: "/lieux", label: "Lieux", glyph: "◇" },
  { href: "/carte", label: "Carte", glyph: "▧" },
  { href: "/compte", label: "Compte", glyph: "◎" },
  { href: "/configuration", label: "Configuration", glyph: "⚙" },
];

export function Navigation({ showConfiguration }: { showConfiguration: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation principale" className="navigation" data-configuration={showConfiguration}>
      {destinations.filter(({ href }) => href !== "/configuration" || showConfiguration).map(({ href, label, glyph }) => {
        const active = pathname === href || (href === "/compte" && pathname === "/administration") ||
          (href === "/configuration" && pathname.startsWith("/configuration/"));
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <span aria-hidden="true">{glyph}</span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
