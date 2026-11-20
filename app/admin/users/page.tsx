import type { Metadata } from "next";
import { requireAdmin } from "@/lib/dal";
import { searchUsers } from "@/lib/admin-stats";
import { USER_FILTERS, USER_SORTS, type UserFilter, type UserSort } from "@/lib/link-options";
import { UserShell } from "../../components/user-shell";
import { UsersTable } from "../../components/users-table";
import { LinksToolbar } from "../../components/links-toolbar";
import { Pagination } from "../../components/pagination";

export const instant = false;

export const metadata: Metadata = { title: "Users – Shrink Admin" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const empty = "rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 sm:p-10";

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 100);
  const sort = (USER_SORTS.some((o) => o.value === first(sp.sort)) ? first(sp.sort) : "newest") as UserSort;
  const filter = (USER_FILTERS.some((o) => o.value === first(sp.filter)) ? first(sp.filter) : "all") as UserFilter;
  const page = Math.max(1, parseInt(first(sp.page), 10) || 1);

  const [admin, result] = await Promise.all([requireAdmin(), searchUsers({ q, sort, filter, page })]);
  const { rows, matching, total, admins, page: current, pages } = result;
  const filtered = Boolean(q.trim()) || filter !== "all";

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (filter !== "all") params.set("filter", filter);
    if (sort !== "newest") params.set("sort", sort);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  };

  return (
    <UserShell user={admin} scope="admin">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Users</h1>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
        {total} registered {total === 1 ? "user" : "users"} · {admins} {admins === 1 ? "admin" : "admins"}
      </p>

      <div className="mt-5 space-y-5 sm:mt-6 sm:space-y-6">
        <LinksToolbar
          q={q} sort={sort} filter={filter}
          basePath="/admin/users"
          searchLabel="Search users"
          placeholder="Search username or email"
          filters={USER_FILTERS}
          sorts={USER_SORTS}
        />

        {filtered && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">
            Showing {matching} of {total} {total === 1 ? "user" : "users"}
          </p>
        )}

        {rows.length === 0 ? (
          <div className={empty}>No users match your search.</div>
        ) : (
          <UsersTable rows={rows} currentUserId={admin.id} />
        )}

        <Pagination page={current} pages={pages} href={pageHref} />
      </div>
    </UserShell>
  );
}
