import Link from 'next/link';

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="wordmark" aria-label="hearingline home">
          hearing<span>line</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link href="/search">Find a clinic</Link>
          <Link href="/hearing-aid-prices">Chain prices</Link>
          <Link href="/how-we-check">How we check</Link>
          <Link href="/our-data" className="hide-sm">Our data</Link>
          <Link href="/for-clinics">For clinics</Link>
        </nav>
      </div>
    </header>
  );
}
