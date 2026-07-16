"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/missions", label: "Missions" },
  { href: "/candidates", label: "Talent Pool" },
  { href: "/clients", label: "Clients" },
];

export function SideNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const nav = user?.role === "BU_MANAGER" ? [...NAV, { href: "/team", label: "Team" }] : NAV;

  return (
    <aside className="flex w-60 shrink-0 flex-col gap-1 border-r border-border bg-surface px-3 py-5">
      <div className="mb-4 flex items-center gap-2 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-deep text-sm font-bold text-white">
          X<sup className="text-[10px]">4</sup>
        </div>
        <div>
          <div className="text-sm font-bold leading-tight text-text">
            Xperts<sup className="text-[10px]">4</sup> Recruit
          </div>
          <div className="text-[11px] leading-tight text-text-3">Backoffice</div>
        </div>
      </div>
      {nav.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-brand-soft text-brand-deep" : "text-text-2 hover:bg-surface-3"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </aside>
  );
}
