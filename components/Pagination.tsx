import Link from 'next/link';
import { searchHref, type SearchState } from '@/lib/search';

export function Pagination({ state, page, pages }: { state: SearchState; page: number; pages: number }) {
  if (pages <= 1) return null;
  const nums: (number | 'gap')[] = [];
  const push = (n: number | 'gap') => nums.push(n);
  const span = 1;
  push(1);
  if (page - span > 2) push('gap');
  for (let p = Math.max(2, page - span); p <= Math.min(pages - 1, page + span); p += 1) push(p);
  if (page + span < pages - 1) push('gap');
  if (pages > 1) push(pages);

  return (
    <nav className="pager" aria-label="Result pages">
      {page > 1 && <Link href={searchHref({ ...state, page: page - 1 })}>Previous</Link>}
      {nums.map((n, i) =>
        n === 'gap' ? (
          <span className="gap" key={`gap-${i}`}>…</span>
        ) : n === page ? (
          <span className="current" key={n} aria-current="page">{n}</span>
        ) : (
          <Link key={n} href={searchHref({ ...state, page: n })}>{n}</Link>
        ),
      )}
      {page < pages && <Link href={searchHref({ ...state, page: page + 1 })}>Next</Link>}
    </nav>
  );
}
