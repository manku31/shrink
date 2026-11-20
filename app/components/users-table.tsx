import { DeleteUserButton } from "./delete-user-button";

export type UserRow = {
  id: string;
  username: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
  links: number;
  clicks: number;
};

const day = (d: Date) => d.toISOString().slice(0, 10);

export function RoleBadge({ role }: { role: UserRow["role"] }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        role === "admin"
          ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
      }`}
    >
      {role === "admin" ? "Admin" : "User"}
    </span>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold uppercase text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
      {name.slice(0, 1)}
    </span>
  );
}

const you = <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800">You</span>;

export function UsersTable({ rows, currentUserId }: { rows: UserRow[]; currentUserId: string }) {
  return (
    <>
      {/* Mobile: stacked cards */}
      <ul className="space-y-3 md:hidden">
        {rows.map((u) => (
          <li key={u.id} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <Avatar name={u.username} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.username}{u.id === currentUserId && you}</p>
                <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">{u.email}</p>
              </div>
              <RoleBadge role={u.role} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
                <span className="tabular-nums">{u.links} {u.links === 1 ? "link" : "links"}</span>
                <span className="tabular-nums">{u.clicks} {u.clicks === 1 ? "click" : "clicks"}</span>
                <span>Joined {day(u.createdAt)}</span>
              </p>
              {u.id !== currentUserId && <DeleteUserButton id={u.id} username={u.username} links={u.links} />}
            </div>
          </li>
        ))}
      </ul>

      {/* Tablet / desktop: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/40">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">User</th>
              <th scope="col" className="px-4 py-3 font-medium">Role</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Links</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Clicks</th>
              <th scope="col" className="px-4 py-3 font-medium">Joined</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.username} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{u.username}{u.id === currentUserId && you}</p>
                      <p className="truncate text-xs text-zinc-500">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                <td className="px-4 py-3 text-right tabular-nums">{u.links}</td>
                <td className="px-4 py-3 text-right tabular-nums">{u.clicks}</td>
                <td className="whitespace-nowrap px-4 py-3 text-zinc-600 dark:text-zinc-400">{day(u.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  {u.id !== currentUserId && <DeleteUserButton id={u.id} username={u.username} links={u.links} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
