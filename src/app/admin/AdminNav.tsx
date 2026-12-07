import Link from "next/link";

const LINKS = [
  { href: "/admin", label: "Commandes" },
  { href: "/admin/caisse", label: "Caisse" },
  { href: "/admin/prix", label: "Prix" },
  { href: "/admin/zones", label: "Zones" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/reglages", label: "Réglages" },
];

export function AdminNav() {
  return (
    <header className="sticky top-0 z-20 bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 overflow-x-auto px-4 py-3">
        <span className="shrink-0 font-bold">3E Admin</span>
        <nav className="flex gap-1">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-white/10">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
