import type { Metadata } from "next";
import { requireAdmin } from "@/lib/dal";
import { searchAdminLinks } from "@/lib/admin-stats";
import { getOrigin } from "@/lib/origin";
import { ADMIN_LINK_SORTS, LINK_FILTERS, type LinkFilter, type LinkSort } from "@/lib/link-options";
import { UserShell } from "../../components/user-shell";
import { LinksTable } from "../../components/links-table";
import { LinksToolbar } from "../../components/links-toolbar";
import { Pagination } from "../../components/pagination";

export const instant = false;

export const metadata: Metadata = { title: "Links – Shrink Admin" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const empty = "rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 sm:p-10";

export default async function AdminLinksPage({ searchParams }: PageProps<"/admin/links">) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 100);
  const sort = (ADMIN_LINK_SORTS.some((o) => o.value === first(sp.sort)) ? first(sp.sort) : "newest") as LinkSort | "owner";
  const filter = (LINK_FILTERS.some((o) => o.value === first(sp.filter)) ? first(sp.filter) : "all") as LinkFilter;
  const page = Math.max(1, parseInt(first(sp.page), 10) || 1);

  const [admin, result, { host, proto }] = await Promise.all([
    requireAdmin(),
    searchAdminLinks({ q, sort, filter, page }),
    getOrigin(),
  ]);
  const { rows, matching, total, totalClicks, page: current, pages } = result;
  const filtered = Boolean(q.trim()) || filter !== "all";

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (filter !== "all") params.set("filter", filter);
    if (sort !== "newest") params.set("sort", sort);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/links?${qs}` : "/admin/links";
  };

  return (
    <UserShell user={admin} scope="admin">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Links</h1>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
        {total} {total === 1 ? "link" : "links"} · {totalClicks} total {totalClicks === 1 ? "click" : "clicks"}
      </p>

      <div className="mt-5 space-y-5 sm:mt-6 sm:space-y-6">
        <LinksToolbar
          q={q} sort={sort} filter={filter}
          basePath="/admin/links"
          placeholder="Search link, destination or owner"
          sorts={ADMIN_LINK_SORTS}
        />

        {filtered && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">
            Showing {matching} of {total} {total === 1 ? "link" : "links"}
          </p>
        )}

        {rows.length === 0 ? (
          <div className={empty}>{total === 0 ? "No links have been created yet." : "No links match your search."}</div>
        ) : (
          <LinksTable rows={rows} host={host} proto={proto} editable />
        )}

        <Pagination page={current} pages={pages} href={pageHref} />
      </div>
    </UserShell>
  );
}
