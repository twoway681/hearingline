import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap">
      <div className="prose">
        <h1>That page does not exist</h1>
        <p>
          A clinic page exists only for a location we hold a record for. A town page exists only where
          at least three clinics are listed, and an aid page only where ten or more clinics publish a
          price for that model.
        </p>
        <p>
          <Link href="/search">Search every clinic</Link> or <Link href="/">start from the home page</Link>.
        </p>
      </div>
    </div>
  );
}
