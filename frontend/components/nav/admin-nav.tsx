"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

export type AdminDestination = { href: string; label: string };

export function AdminNav({ destinations }: { destinations: AdminDestination[] }) {
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <nav aria-label="Navegación del gestor" onKeyDown={(event) => {
      if (event.key === "Escape" && open && trigger.current?.getClientRects().length) {
        event.preventDefault();
        setOpenedAt(null);
        trigger.current.focus();
      }
    }}>
      <button type="button" ref={trigger} aria-expanded={open} aria-controls="admin-nav-links"
        className="min-h-touch rounded border border-cms-border px-3 md:hidden"
        onClick={() => setOpenedAt(open ? null : pathname)}>
        Menú
      </button>
      <ul id="admin-nav-links" className={`${open ? "grid" : "hidden"} mt-2 gap-1 md:mt-0 md:flex md:flex-wrap`}>
        {destinations.map(({ href, label }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} onClick={() => {
                if (open) trigger.current?.focus();
                setOpenedAt(null);
              }} className={`inline-flex min-h-touch items-center rounded px-3 ${active ? "bg-cms-action text-white" : "underline"}`}>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
