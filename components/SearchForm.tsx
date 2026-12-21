import { RADII } from '@/lib/format';

export function SearchForm({
  postcode = '',
  radius = 5,
  service = '',
  compact = false,
}: {
  postcode?: string;
  radius?: number;
  service?: string;
  compact?: boolean;
}) {
  return (
    <form className="searchbar" action="/search" method="get" role="search">
      <div className="field">
        <label htmlFor={compact ? 'pc-compact' : 'pc'}>Postcode</label>
        <input
          id={compact ? 'pc-compact' : 'pc'}
          type="text"
          name="postcode"
          defaultValue={postcode}
          placeholder="M20 4AB"
          autoComplete="postal-code"
          inputMode="text"
          maxLength={8}
        />
      </div>
      <div className="field">
        <label htmlFor={compact ? 'r-compact' : 'r'}>Within</label>
        <select id={compact ? 'r-compact' : 'r'} name="radius" defaultValue={String(radius)}>
          {RADII.map((r) => (
            <option key={r} value={r}>{r} {r === 1 ? 'mile' : 'miles'}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={compact ? 's-compact' : 's'}>Looking for</label>
        <select id={compact ? 's-compact' : 's'} name="service" defaultValue={service}>
          <option value="">Anything</option>
          <option value="hearing-test">Hearing test</option>
          <option value="free-test">Free hearing test</option>
          <option value="hearing-aids">Hearing aids</option>
          <option value="nhs">NHS hearing aids</option>
        </select>
      </div>
      <button className="btn" type="submit">Search clinics</button>
    </form>
  );
}
