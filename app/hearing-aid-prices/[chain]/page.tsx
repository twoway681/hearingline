import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDataset } from '@/lib/dataset';
import { chainBySlug } from '@/lib/chain-defs';
import { allChainViews, chainViewBySlug } from '@/lib/chains';
import { chainFaq } from '@/lib/faq';
import { clinicHref, formatDate, money } from '@/lib/format';
import { faqJsonLd, socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ chain: string }> }): Promise<Metadata> {
  const { chain } = await params;
  const def = chainBySlug(chain);
  if (!def) return { title: 'Chain not found' };
  const view = chainViewBySlug(getDataset(), chain);
  if (!view) return { title: 'Chain not found' };

  const title = `${def.name} hearing test and hearing aid prices`;
  const testLine =
    view.freeTestCount > 0
      ? 'a free hearing test'
      : view.paidTestCount > 0
        ? 'a paid hearing test'
        : 'no published test price';
  const aidLine =
    def.publishesLadder && view.fromPair != null
      ? `hearing aids from ${money(view.fromPair)} to ${money(view.toPair ?? view.fromPair)} a pair`
      : 'no published hearing aid price list';
  const description = `What ${def.name} publishes for a hearing test and hearing aids: ${testLine} and ${aidLine}, counted across ${view.branchCount} branches, with the date each price was checked.`;
  return {
    title,
    description,
    ...socialMetadata({
      title,
      description,
      path: `/hearing-aid-prices/${def.slug}`,
      card: {
        title: `${def.name}: what it charges`,
        sub: aidLine,
        meta: `Across ${view.branchCount} branches`,
        kind: 'page',
      },
    }),
    robots: { index: true, follow: true },
  };
}

export default async function ChainPage({ params }: { params: Promise<{ chain: string }> }) {
  const { chain } = await params;
  const def = chainBySlug(chain);
  if (!def) notFound();
  const ds = getDataset();
  const view = chainViewBySlug(ds, chain);
  if (!view) notFound();

  const others = allChainViews(ds).filter((v) => v.def.slug !== def.slug);
  const faq = chainFaq(view, others);
  const when = view.checkedFrom && view.checkedTo && view.checkedFrom !== view.checkedTo
    ? `${formatDate(view.checkedFrom)} to ${formatDate(view.checkedTo)}`
    : formatDate(view.checkedTo ?? view.checkedFrom);

  const own = def.ladder.filter((r) => r.kind === 'own');
  const brandedByAmount = new Map<number, string[]>();
  for (const r of def.ladder.filter((x) => x.kind === 'branded')) {
    brandedByAmount.set(r.amount, [...(brandedByAmount.get(r.amount) ?? []), r.tier]);
  }
  const branded = [...brandedByAmount.entries()]
    .map(([amount, tiers]) => ({ amount, tiers }))
    .sort((a, b) => a.amount - b.amount);
  const townsWithHub = view.towns.filter((t) => t.hasHub);

  const byTown = new Map<string, typeof view.branches>();
  for (const b of view.branches) {
    const key = b.town.trim();
    const arr = byTown.get(key) ?? [];
    arr.push(b);
    byTown.set(key, arr);
  }
  const townGroups = [...byTown.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  const answer =
    def.publishesLadder && view.fromPair != null
      ? `${view.freeTestCount > 0 ? 'The hearing test is free' : 'The hearing test is priced'} at ${view.freeTestCount > 0 ? `${view.freeTestCount} of the ${view.branchCount}` : view.paidTestCount} branches we list, and hearing aids run from ${money(view.fromPair)} to ${money(view.toPair ?? view.fromPair)} a pair.`
      : `We hold a free hearing test at ${view.freeTestCount} of the ${view.branchCount} ${def.short} branches we list, and no published hearing aid price list.`;

  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faq, `/hearing-aid-prices/${def.slug}`)) }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/hearing-aid-prices">Chain prices</Link>
        <span>/</span>
        <span>{def.name}</span>
      </nav>

      <div className="profile">
        <div style={{ paddingBottom: 22, borderBottom: '1px solid var(--line)' }}>
          <h1>{`${def.name} hearing test and hearing aid prices`}</h1>
          <p className="lede" style={{ marginTop: 10 }}>
            {answer} {when ? `Prices checked ${when}.` : ''}
          </p>
          <dl className="profile-facts">
            <div>
              <dt>Hearing test</dt>
              <dd>
                {view.freeTestCount > 0
                  ? `Free at ${view.freeTestCount} branches`
                  : view.paidTestCount > 0
                    ? `Fee published at ${view.paidTestCount} branches`
                    : 'No price held'}
              </dd>
            </div>
            <div>
              <dt>Hearing aids, a pair</dt>
              <dd>
                {view.fromPair != null
                  ? `${money(view.fromPair)} to ${money(view.toPair ?? view.fromPair)}`
                  : 'No price list published'}
              </dd>
            </div>
            <div>
              <dt>Branches we list</dt>
              <dd>{view.branchCount.toLocaleString('en-GB')}</dd>
            </div>
            <div>
              <dt>Prices last checked</dt>
              <dd>{when || 'Not recorded'}</dd>
            </div>
          </dl>
        </div>

        {def.testSource && (
          <section className="panel">
            <h2>What {def.short} charges for a hearing test</h2>
            {view.testLabels.length ? (
              <table className="prices">
                <thead>
                  <tr>
                    <th>As the branch publishes it</th>
                    <th>Branches</th>
                    <th>Checked</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {view.testLabels.map((t) => (
                    <tr key={t.label}>
                      <td>{t.label}</td>
                      <td className="amount">{t.count}</td>
                      <td className="note">{when}</td>
                      <td className="note">
                        <a href={def.testSource!.url} target="_blank" rel="noopener noreferrer">
                          {def.short} hearing test page
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">
                We hold no hearing test price for {def.short}. {view.uncheckedCount} branches have not been
                checked yet.
              </p>
            )}
          </section>
        )}

        <section className="panel">
          <h2>
            What {def.short} charges for hearing aids
            {def.publishesLadder && own.length > 0 && (
              <span className="count">
                {money(own[0].amount)} to {money(view.toPair ?? own[own.length - 1].amount)} a pair
              </span>
            )}
          </h2>

          {def.publishesLadder ? (
            <>
              <table className="prices">
                <thead>
                  <tr>
                    <th>Tier, as {def.short} publishes it</th>
                    <th>Per pair</th>
                    <th>Branches listing it as their lowest price</th>
                    <th>Branches listing it as their highest</th>
                  </tr>
                </thead>
                <tbody>
                  {own.map((r) => (
                    <tr key={`own-${r.tier}`}>
                      <td>{r.tier}</td>
                      <td className="amount">{money(r.amount)}</td>
                      <td className="amount">{view.lowestCounts.get(r.amount) ?? 0}</td>
                      <td className="amount">{view.highestCounts.get(r.amount) ?? 0}</td>
                    </tr>
                  ))}
                  {branded.length > 0 && (
                    <tr>
                      <td colSpan={4} className="note" style={{ paddingTop: 18 }}>
                        Branded models, priced per pair
                      </td>
                    </tr>
                  )}
                  {branded.map((r) => (
                    <tr key={`brand-${r.amount}`}>
                      <td>
                        {r.tiers.join(', ')}
                        <span className="muted" style={{ fontSize: 12.5 }}> · model not recorded per branch</span>
                      </td>
                      <td className="amount">{money(r.amount)}</td>
                      <td className="amount">{view.lowestCounts.get(r.amount) ?? 0}</td>
                      <td className="amount">{view.highestCounts.get(r.amount) ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small muted" style={{ marginTop: 10 }}>
                This is the table {def.short} publishes itself, and it applies to every branch. The counts are
                how many of the {view.aidPriceCount} branches where we hold an aid price give that figure as their
                lowest or highest, so a branch whose top price disagrees with the table shows up on the rung it
                actually published. Where several models share one price, the branch records the price but not
                which model, so they are counted once.
                {def.ladderSource && (
                  <>
                    {' '}
                    Read from the{' '}
                    <a href={def.ladderSource.url} target="_blank" rel="noopener noreferrer">
                      {def.short} price page
                    </a>{' '}
                    on {formatDate(def.ladderSource.checkedAt)}.
                  </>
                )}
              </p>
              {def.disagreement && <div className="note-box">{def.disagreement}</div>}
            </>
          ) : (
            <div>
              <p className="muted" style={{ maxWidth: '68ch' }}>
                {def.noLadderNote}
              </p>
              {def.ladderSource && (
                <p className="small muted" style={{ marginTop: 10 }}>
                  <a href={def.ladderSource.url} target="_blank" rel="noopener noreferrer">
                    {def.short}&rsquo;s price page
                  </a>
                </p>
              )}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>What we do not hold</h2>
          <ul className="checklist">
            <li>
              <span className="no">·</span>
              <span>
                {view.uncheckedCount} of {view.branchCount} branches have never been checked for prices.
              </span>
            </li>
            {view.noTestPriceCount > 0 && (
              <li>
                <span className="no">·</span>
                <span>{view.noTestPriceCount} branches were checked and published no hearing test price.</span>
              </li>
            )}
            <li>
              <span className="no">·</span>
              <span>
                {view.branchCount - view.aidPriceCount} branches publish no hearing aid pair price we could read.
              </span>
            </li>
            {def.publishesLadder && (
              <li>
                <span className="no">·</span>
                <span>
                  We hold the chain&rsquo;s national ladder, not a quote for one person&rsquo;s hearing. A fitting,
                  aftercare plan or accessories may be charged on top, and we do not hold those.
                </span>
              </li>
            )}
          </ul>
          {def.notes?.map((n) => (
            <p key={n} className="small muted" style={{ marginTop: 12, maxWidth: '72ch' }}>
              {n}
            </p>
          ))}
        </section>

        {faq.length > 0 && (
          <section className="panel">
            <h2>Questions people ask about {def.short} prices</h2>
            <dl className="faq">
              {faq.map((item) => (
                <div key={item.q}>
                  <dt>{item.q}</dt>
                  <dd>{item.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {townsWithHub.length > 0 && (
          <section className="panel">
            <h2>
              Towns with a {def.short} branch <span className="count">{view.towns.length} towns</span>
            </h2>
            <div className="town-grid">
              {townsWithHub.slice(0, 24).map((t) => (
                <Link key={t.town} href={`/hearing-tests/${t.slug}`}>
                  <span>{t.town}</span>
                  <span>{t.count}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="panel">
          <h2>
            Every {def.short} branch we list <span className="count">{view.branchCount}</span>
          </h2>
          {townGroups.map(([town, list]) => (
            <div key={town} style={{ marginBottom: 18 }}>
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>
                {town}
                <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}> · {list.length}</span>
              </h3>
              <ul className="branch-list">
                {list.map((b) => (
                  <li key={b.locationId}>
                    <Link href={clinicHref(b)}>{b.name}</Link>
                    <span className="miles">
                      {b.priceSummary.fromPair != null
                        ? `${money(b.priceSummary.fromPair)}–${money(b.priceSummary.toPair ?? b.priceSummary.fromPair)} a pair`
                        : b.priceCheck === 'unchecked'
                          ? 'not checked'
                          : 'no price'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Other chains</h2>
          <div className="chips">
            {others.map((o) => (
              <Link key={o.def.slug} className="chip" href={`/hearing-aid-prices/${o.def.slug}`}>
                {o.def.name}
              </Link>
            ))}
            <Link className="chip" href="/hearing-aid-prices">
              All chains
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
