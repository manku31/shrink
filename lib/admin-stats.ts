import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import {
  DAY_MS,
  fillDays,
  isoDay,
  likeEscape,
  type DayRow,
} from "./stats";
import {
  LINKS_PAGE_SIZE,
  USERS_PAGE_SIZE,
  type LinkFilter,
  type LinkSort,
  type UserFilter,
  type UserSort,
} from "./link-options";

/** Only links that are active and whose owner is active count towards platform numbers. */
const liveLinks = { isActive: true, user: { isActive: true } } as const;

export async function getAdminOverview(days = 14) {
  const since = new Date(Date.parse(isoDay(new Date())) - (days - 1) * DAY_MS);
  const weekAgo = new Date(Date.now() - 7 * DAY_MS);

  const [userCount, adminCount, newUsers, linkAgg, rows, topLinks, recentUsers] =
    await Promise.all([
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isActive: true, role: "admin" } }),
      prisma.user.count({ where: { isActive: true, createdAt: { gte: weekAgo } } }),
      prisma.link.aggregate({ where: liveLinks, _count: { _all: true }, _sum: { clicks: true } }),
      prisma.$queryRaw<DayRow[]>`
        select to_char(c.clicked_at at time zone 'UTC', 'YYYY-MM-DD') as day, count(*)::int as n
        from link_clicks c
        join links l on l.id = c.link_id
        join users u on u.id = l.user_id
        where l.is_active and u.is_active and c.clicked_at >= ${since}
        group by 1`,
      prisma.link.findMany({
        where: { ...liveLinks, clicks: { gt: 0 } },
        select: { id: true, name: true, slug: true, clicks: true, user: { select: { username: true } } },
        orderBy: [{ clicks: "desc" }, { createdAt: "desc" }],
        take: 5,
      }),
      prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, username: true, email: true, role: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

  const series = fillDays(rows, days);
  return {
    days,
    series,
    userCount,
    adminCount,
    newUsers,
    linkCount: linkAgg._count._all,
    totalClicks: linkAgg._sum.clicks ?? 0,
    periodClicks: series.reduce((n, p) => n + p.clicks, 0),
    topLinks: topLinks.map(({ user, ...l }) => ({ ...l, owner: user.username })),
    recentUsers,
  };
}

/** Runs `fetchPage`, and if the requested page is past the end, retries on the last real page. */
async function paged<T extends { matching: number }>(
  requested: number,
  pageSize: number,
  fetchPage: (page: number) => Promise<T[]>,
) {
  let page = Math.max(1, requested);
  let rows = await fetchPage(page);
  if (rows.length === 0 && page > 1) {
    // Page is past the end; page 1 tells us how many matches there really are.
    const first = await fetchPage(1);
    const last = Math.max(1, Math.ceil((first[0]?.matching ?? 0) / pageSize));
    page = Math.min(page, last);
    rows = page === 1 ? first : await fetchPage(page);
  }
  const matching = rows[0]?.matching ?? 0;
  return { rows, page, matching, pages: Math.max(1, Math.ceil(matching / pageSize)) };
}

// ---------------------------------------------------------------- users

const USER_ORDER: Record<UserSort, Prisma.Sql> = {
  newest: Prisma.sql`u.created_at desc`,
  oldest: Prisma.sql`u.created_at asc`,
  az: Prisma.sql`lower(u.username) asc`,
  links: Prisma.sql`links desc, u.created_at desc`,
  clicks: Prisma.sql`clicks desc, u.created_at desc`,
};

type UserRow = {
  id: string;
  username: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
  links: number;
  clicks: number;
  matching: number;
};

export async function searchUsers(opts: { q: string; sort: UserSort; filter: UserFilter; page: number }) {
  const q = opts.q.trim().slice(0, 100);
  const pattern = `%${likeEscape(q)}%`;
  const conditions = [Prisma.sql`u.is_active`];
  if (q) conditions.push(Prisma.sql`(u.username ilike ${pattern} or u.email ilike ${pattern})`);
  if (opts.filter === "admin") conditions.push(Prisma.sql`u.role = 'admin'`);
  if (opts.filter === "user") conditions.push(Prisma.sql`u.role = 'user'`);
  const where = Prisma.join(conditions, " and ");
  const orderBy = USER_ORDER[opts.sort];

  const [result, total] = await Promise.all([
    paged(opts.page, USERS_PAGE_SIZE, (page) =>
      prisma.$queryRaw<UserRow[]>`
        select u.id, u.username, u.email, u.role::text as role, u.created_at as "createdAt",
               (select count(*) from links l where l.user_id = u.id and l.is_active)::int as links,
               (select coalesce(sum(l.clicks), 0) from links l where l.user_id = u.id and l.is_active)::int as clicks,
               count(*) over ()::int as matching
        from users u
        where ${where}
        order by ${orderBy}
        limit ${USERS_PAGE_SIZE} offset ${(page - 1) * USERS_PAGE_SIZE}`,
    ),
    prisma.user.groupBy({ by: ["role"], where: { isActive: true }, _count: { _all: true } }),
  ]);
  const count = (role: string) => total.find((t) => t.role === role)?._count._all ?? 0;
  return {
    rows: result.rows.map((r) => ({ id: r.id, username: r.username, email: r.email, role: r.role, createdAt: r.createdAt, links: r.links, clicks: r.clicks })),
    matching: result.matching,
    page: result.page,
    pages: result.pages,
    total: count("user") + count("admin"),
    admins: count("admin"),
  };
}

// ---------------------------------------------------------------- links

const LINK_ORDER: Record<LinkSort | "owner", Prisma.Sql> = {
  newest: Prisma.sql`l.created_at desc`,
  oldest: Prisma.sql`l.created_at asc`,
  most: Prisma.sql`l.clicks desc, l.created_at desc`,
  least: Prisma.sql`l.clicks asc, l.created_at desc`,
  az: Prisma.sql`lower(coalesce(l.name, l.slug)) asc`,
  owner: Prisma.sql`lower(u.username) asc, l.created_at desc`,
};

type AdminLinkRow = {
  id: string;
  name: string | null;
  slug: string;
  targetUrl: string;
  clicks: number;
  createdAt: Date;
  owner: string;
  lastClickedAt: Date | null;
  matching: number;
};

export async function searchAdminLinks(opts: { q: string; sort: LinkSort | "owner"; filter: LinkFilter; page: number }) {
  const q = opts.q.trim().slice(0, 100);
  const pattern = `%${likeEscape(q)}%`;
  const conditions = [Prisma.sql`l.is_active`, Prisma.sql`u.is_active`];
  if (q) {
    conditions.push(
      Prisma.sql`(l.name ilike ${pattern} or l.slug ilike ${pattern} or l.target_url ilike ${pattern} or u.username ilike ${pattern})`,
    );
  }
  if (opts.filter === "clicked") conditions.push(Prisma.sql`l.clicks > 0`);
  if (opts.filter === "unclicked") conditions.push(Prisma.sql`l.clicks = 0`);
  const where = Prisma.join(conditions, " and ");
  const orderBy = LINK_ORDER[opts.sort];

  const [result, all] = await Promise.all([
    paged(opts.page, LINKS_PAGE_SIZE, (page) =>
      prisma.$queryRaw<AdminLinkRow[]>`
        select l.id, l.name, l.slug, l.target_url as "targetUrl", l.clicks, l.created_at as "createdAt",
               u.username as owner,
               (select max(clicked_at) from link_clicks where link_id = l.id) as "lastClickedAt",
               count(*) over ()::int as matching
        from links l
        join users u on u.id = l.user_id
        where ${where}
        order by ${orderBy}
        limit ${LINKS_PAGE_SIZE} offset ${(page - 1) * LINKS_PAGE_SIZE}`,
    ),
    prisma.link.aggregate({ where: liveLinks, _count: { _all: true }, _sum: { clicks: true } }),
  ]);
  return {
    rows: result.rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, targetUrl: r.targetUrl, clicks: r.clicks, createdAt: r.createdAt, owner: r.owner, lastClickedAt: r.lastClickedAt })),
    matching: result.matching,
    page: result.page,
    pages: result.pages,
    total: all._count._all,
    totalClicks: all._sum.clicks ?? 0,
  };
}
