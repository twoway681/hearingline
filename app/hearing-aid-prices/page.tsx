import Link from 'next/link';
import type { Metadata } from 'next';
import { getDataset } from '@/lib/dataset';
import { NO_LADDER_CHAINS } from '@/lib/chain-defs';
import { allChainViews } from '@/lib/chains';
import { formatDate, money } from '@/lib/format';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const title = 'What the UK hearing chains charge: hearing test and hearing aid prices';
const description =
  'What Specsavers, Boots, The Hearing Care Partnership, Leightons and Audika publish for a hearing test and a pair of hearing aids, counted across every branch we hold, with the date each price was checked.';

export const metadata: Metadata = {
  title,
  description,
  ...socialMetadata({
    title,
    description,
    path: '/hearing-aid-prices',
    card: { title: 'What the hearing chains charge', sub: 'Test and aid prices, branch by branch', kind: 'page' },
  }),
  robots: { index: true, follow: true },
};

export default function ChainIndexPage() {
  const ds = getDataset();
  const views = allChainViews(ds);
  const withLadder = views.filter((v) => v.def.publishesLadder);
  const without = views.filter((v) => !v.def.publishesLadder);

  return (
    <div className="wrap">
      <div className="prose">
        <h1>What the big hearing chains charge</h1>
        <p className="lede">
          Five chains publish enough for us to put a price next to their branches. For each one this is
          what it publishes for a hearing test and for a pair of hearing aids, counted across every branch
          we hold, with the date we checked. Where a chain publishes no price list, this page says so
          instead of filling the gap with a range someone guessed.
        </p>

        <table>
          <thead>
            <tr>
              <th>Chain</th>
              <th>Hearing test</th>
              <th>Aids, a pair</th>
              <th>Branches</th>
              <th>Checked</th>
            </tr>
          </thead>
          <tbody>
            {views.map((v) => (
              <tr key={v.def.slug}>
                <td>
                  <Link href={`/hearing-aid-prices/${v.def.slug}`}>{v.def.name}</Link>
                </td>
                <td>
                  {v.freeTestCount > 0
                    ? 'Free'
                    : v.paidTestCount > 0
                      ? 'Fee published'
                      : 'No price published'}
                </td>
                <td>
                  {v.def.publishesLadder && v.fromPair != null
                    ? `${money(v.fromPair)}–${money(v.toPair ?? v.fromPair)}`
                    : 'No price list'}
                </td>
                <td className="num">{v.branchCount.toLocaleString('en-GB')}</td>
                <td>
                  {v.checkedTo ? formatDate(v.checkedTo) : 'Not recorded'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>What each page shows</h2>
        <p>
          The hearing test price as each branch publishes it, the chain&rsquo;s own price ladder from the
          entry tier to the top with the tier names it uses, how many of the branches we hold sit at each
          rung, the source page, and the date. Every branch on a chain page links to its own clinic page,
          which carries the price it publishes and the page we read it from.
        </p>

        {withLadder.length > 1 && (
          <>
            <h2>Entry to top, side by side</h2>
            <table>
              <thead>
                <tr>
                  <th>Chain</th>
                  <th>Entry tier</th>
                  <th>Top of its own tiers</th>
                  <th>Top including branded models</th>
                </tr>
              </thead>
              <tbody>
                {withLadder.map((v) => {
                  const own = v.def.ladder.filter((r) => r.kind === 'own');
                  const branded = v.def.ladder.filter((r) => r.kind === 'branded');
                  const topOwn = own[own.length - 1];
                  const topBranded = branded.length ? Math.max(...branded.map((r) => r.amount)) : null;
                  return (
                    <tr key={v.def.slug}>
                      <td>
                        <Link href={`/hearing-aid-prices/${v.def.slug}`}>{v.def.short}</Link>
                      </td>
                      <td>
                        {own[0] ? `${own[0].tier}, ${money(own[0].amount)}` : '—'}
                      </td>
                      <td>{topOwn ? `${topOwn.tier}, ${money(topOwn.amount)}` : '—'}</td>
                      <td>{topBranded ? money(topBranded) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}

        {without.length > 0 && (
          <>
            <h2>Chains that publish no price list</h2>
            {without.map((v) => (
              <div key={v.def.slug}>
                <h3>
                  <Link href={`/hearing-aid-prices/${v.def.slug}`}>{v.def.name}</Link>
                </h3>
                <p>{v.def.noLadderNote}</p>
              </div>
            ))}
          </>
        )}

        {NO_LADDER_CHAINS.map((c) => (
          <div key={c.name}>
            <h3>{c.name}</h3>
            <p>
              {c.note}{' '}
              <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">
                {c.name} price page
              </a>
              .
            </p>
          </div>
        ))}

        <h2>How these figures are kept</h2>
        <p>
          Every figure on these pages is read from the same dataset the rest of the directory uses, and
          each chain page counts its branches at request time, so the page cannot drift from the clinic
          pages it links to. No price is averaged, estimated or carried over from another chain. Where a
          chain publishes a second figure that disagrees with its own table, we show the table and note
          the difference. <Link href="/how-we-check">How we check prices</Link>.
        </p>
      </div>
    </div>
  );
}
