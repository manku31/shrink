import Link from "next/link";

const btn =
  "rounded-lg border border-zinc-300 px-4 py-2.5 font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800";

/** Previous / Next links. `href(p)` builds the URL for page `p`. Renders nothing for a single page. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-sm">
      {page > 1 ? <Link href={href(page - 1)} className={btn}>← Previous</Link> : <span />}
      <span className="text-zinc-600 dark:text-zinc-400">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={btn}>Next →</Link> : <span />}
    </nav>
  );
}
