"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const overview = { label: "Overview", exact: true, icon: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" };
const links = { label: "Links", exact: false, icon: "M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1 1M14 11a5 5 0 00-7.07 0l-3 3a5 5 0 007.07 7.07l1-1" };
const users = { label: "Users", exact: false, icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" };

const ITEMS = {
  user: [{ href: "/dashboard", ...overview }, { href: "/dashboard/links", ...links }],
  admin: [{ href: "/admin", ...overview }, { href: "/admin/users", ...users }, { href: "/admin/links", ...links }],
};

/** variant "side": vertical sidebar list (md+). variant "tabs": bottom tab bar (phones). */
export function NavLinks({ variant, scope = "user" }: { variant: "side" | "tabs"; scope?: "user" | "admin" }) {
  const pathname = usePathname();
  const items = ITEMS[scope];
  return (
    <>
      {items.map((it) => {
        const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(`${it.href}/`);
        const icon = (
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={it.icon} />
          </svg>
        );
        return variant === "side" ? (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {icon}
            {it.label}
          </Link>
        ) : (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
              active ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500"
            }`}
          >
            {icon}
            {it.label}
          </Link>
        );
      })}
    </>
  );
}
