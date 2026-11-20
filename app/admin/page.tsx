import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/dal";
import { getAdminOverview } from "@/lib/admin-stats";
import { getOrigin } from "@/lib/origin";
import { UserShell } from "../components/user-shell";
import { StatCard } from "../components/stat-card";
import { ClickChart } from "../components/click-chart";
import { Avatar, RoleBadge } from "../components/users-table";

// Auth redirects (not signed in / wrong role) must be real HTTP redirects, sent before
// any content streams. Opt out of instant-navigation validation for these gated pages.
export const instant = false;

export const metadata: Metadata = { title: "Admin – Shrink" };

const card = "min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5";
const viewAll = "text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400";
const pl = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function AdminOverviewPage() {
  await connection(); // request-time page: opt out of prerendering before touching the clock/DB
  // Auth check and data run in parallel; requireAdmin() redirects if it fails.
  const [admin, data, { host }] = await Promise.all([requireAdmin(), getAdminOverview(14), getOrigin()]);
  const maxTop = data.topLinks[0]?.clicks ?? 1;

  return (
    <UserShell user={admin} scope="admin">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Everything happening across Shrink.</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Users" value={data.userCount} hint={`${pl(data.newUsers, "new user")} this week`} />
        <StatCard label="Short links" value={data.linkCount} hint={`${pl(data.adminCount, "admin")}`} />
        <StatCard label="Total clicks" value={data.totalClicks} hint="All time" />
        <StatCard label={`Clicks, ${data.days} days`} value={data.periodClicks} />
      </div>

      <section className={`${card} mt-4 sm:mt-6`}>
        <h2 className="font-semibold">Clicks, last {data.days} days</h2>
        <div className="mt-3"><ClickChart data={data.series} label={`Clicks per day across all links, last ${data.days} days`} /></div>
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Top links</h2>
            <Link href="/admin/links?sort=most" className={viewAll}>View all</Link>
          </div>
          {data.topLinks.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Links will show up here once they get clicks.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.topLinks.map((l) => (
                <li key={l.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="font-medium text-indigo-600 dark:text-indigo-400">{l.name || `${host}/${l.slug}`}</span>
                      <span className="text-zinc-500"> · {l.owner}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-zinc-600 dark:text-zinc-400">{l.clicks}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(4, (l.clicks / maxTop) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Recent signups</h2>
            <Link href="/admin/users" className={viewAll}>View all</Link>
          </div>
          <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
            {data.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={u.username} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{u.username}</span>
                  <span className="block truncate text-xs text-zinc-500">{u.email}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <RoleBadge role={u.role} />
                  <span className="text-xs text-zinc-500">{u.createdAt.toISOString().slice(0, 10)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </UserShell>
  );
}
