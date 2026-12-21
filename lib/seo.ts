import type { Metadata } from 'next';
import type { ClinicRecord, TownIndex } from './types';
import { clinicHref, formatDate, money, siteUrl } from './format';

/**
 * What belongs in the index.
 * A clinic page is indexable only when it carries at least one real published
 * price. Pages that say "prices not checked yet", or that only record that a
 * clinic publishes nothing, are useful to a visitor who arrives from a town page
 * but are not answers to a search, so they are noindex and stay out of the sitemap.
 */
export function isIndexableClinic(c: ClinicRecord): boolean {
  return c.priceSummary.aidPricePoints > 0 || c.priceSummary.testAmount != null;
}

export function canonical(path: string): string {
  return `${siteUrl()}${path}`;
}

/** Price offers for one clinic, in the shape both the clinic and town JSON-LD use. */
function offersFor(c: ClinicRecord, url: string) {
  return c.prices
    .filter((p) => p.amount > 0)
    .map((p) => ({
      '@type': 'Offer',
      name:
        p.kind === 'test'
          ? 'Hearing test'
          : [p.tier, p.brand, p.model].filter(Boolean).join(' ') || 'Hearing aid',
      price: p.amount,
      priceCurrency: 'GBP',
      ...(p.kind === 'aid'
        ? {
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: p.amount,
              priceCurrency: 'GBP',
              unitText: p.basis === 'pair' ? 'per pair' : p.basis === 'aid' ? 'per aid' : 'basis not stated',
            },
          }
        : {}),
      url,
      ...(c.checked.prices?.sourceUrl ? { isBasedOn: c.checked.prices.sourceUrl } : {}),
    }));
}

function postalAddress(c: ClinicRecord) {
  return {
    '@type': 'PostalAddress',
    streetAddress: c.addressLines.join(', ') || undefined,
    addressLocality: c.town,
    postalCode: c.postcode ?? undefined,
    addressCountry: 'GB',
  };
}

/** JSON-LD for a clinic with prices: the business, and each price as an offer. */
export function clinicJsonLd(c: ClinicRecord, urlPath: string) {
  const url = canonical(urlPath);
  const offers = offersFor(c, url);

  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    name: c.name,
    url,
    telephone: c.phone ?? undefined,
    address: postalAddress(c),
    ...(c.checked.prices?.checkedAt ? { dateModified: c.checked.prices.checkedAt } : {}),
    ...(c.checked.prices?.sourceUrl ? { isBasedOn: c.checked.prices.sourceUrl } : {}),
    ...(offers.length
      ? { makesOffer: offers, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Published prices', itemListElement: offers } }
      : {}),
  };
}

/**
 * JSON-LD for a town hub: the clinics in that town as an ItemList, each item
 * pointing at its clinic page and carrying the prices that clinic publishes.
 * A clinic with no recorded price appears without offers rather than with a
 * guessed figure.
 */
export function townJsonLd(town: TownIndex, urlPath: string) {
  const url = canonical(urlPath);
  const items = town.clinics.map((c, i) => {
    const clinicUrl = canonical(clinicHref(c));
    const offers = offersFor(c, clinicUrl);
    return {
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'MedicalBusiness',
        name: c.name,
        url: clinicUrl,
        ...(c.phone ? { telephone: c.phone } : {}),
        address: postalAddress(c),
        areaServed: { '@type': 'City', name: town.town },
        ...(offers.length ? { makesOffer: offers } : {}),
      },
    };
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Hearing clinics in ${town.town}`,
    url,
    numberOfItems: items.length,
    itemListOrder: 'https://schema.org/ItemListUnordered',
    areaServed: { '@type': 'City', name: town.town },
    itemListElement: items,
  };
}

/**
 * FAQPage JSON-LD for a page that carries a Q&A block. The answers are the same
 * sentences rendered on the page, so the markup cannot say more than the page does.
 */
export function faqJsonLd(items: { q: string; a: string }[], urlPath: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: canonical(urlPath),
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}

export type CardKind = 'town' | 'clinic' | 'page';

function clamp(s: string, n: number): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
}

/** URL of the generated 1200x630 share card for a page. */
export function ogImageUrl(card: { title: string; sub?: string | null; meta?: string | null; kind?: CardKind }): string {
  const p = new URLSearchParams();
  p.set('t', clamp(card.title, 80));
  if (card.sub) p.set('s', clamp(card.sub, 64));
  if (card.meta) p.set('m', clamp(card.meta, 80));
  if (card.kind) p.set('k', card.kind);
  return `${siteUrl()}/og?${p.toString()}`;
}

/**
 * Canonical plus the Open Graph and Twitter tags every page needs, so a link
 * pasted into WhatsApp, Instagram or LinkedIn shows the page rather than a bare
 * URL. The image is generated from the same record the page uses.
 */
export function socialMetadata(opts: {
  title: string;
  description: string;
  path: string;
  card: { title: string; sub?: string | null; meta?: string | null; kind?: CardKind };
}): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const url = canonical(opts.path);
  const image = ogImageUrl(opts.card);
  return {
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      siteName: 'hearingline',
      type: 'website',
      locale: 'en_GB',
      images: [{ url: image, width: 1200, height: 630, alt: opts.card.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description,
      images: [image],
    },
  };
}

/**
 * The two lines a clinic card shows: its price range, and the date the prices
 * were checked. Null where we hold no price, so the card says what the page is
 * instead of inventing a figure.
 */
export function clinicCardLines(c: ClinicRecord): { sub: string | null; meta: string } {
  const p = c.priceSummary;
  let sub: string | null = null;
  if (p.fromPair != null) {
    sub =
      p.toPair != null && p.toPair !== p.fromPair
        ? `Hearing aids ${money(p.fromPair)}–${money(p.toPair)} a pair`
        : `Hearing aids from ${money(p.fromPair)} a pair`;
  } else if (p.fromAid != null) {
    sub =
      p.toAid != null && p.toAid !== p.fromAid
        ? `Hearing aids ${money(p.fromAid)}–${money(p.toAid)} per aid`
        : `Hearing aids from ${money(p.fromAid)} per aid`;
  } else if (p.testAmount != null) {
    sub = `Hearing test ${money(p.testAmount)}`;
  } else if (p.testIsFree) {
    sub = 'Hearing test free';
  }

  const checked = c.checked.prices?.checkedAt;
  const meta = checked
    ? `Prices checked ${formatDate(checked)}`
    : c.priceCheck === 'none'
      ? 'No prices published by this clinic'
      : 'Prices not checked yet';
  return { sub, meta };
}

/** The town card's price range: cheapest and dearest published pair price here. */
export function townCardLines(t: TownIndex): { sub: string; meta: string } {
  const pairs = t.clinics.filter((c) => c.priceSummary.fromPair != null);
  const aids = t.clinics.filter((c) => c.priceSummary.fromAid != null);
  let sub: string;
  if (pairs.length) {
    const lo = Math.min(...pairs.map((c) => c.priceSummary.fromPair!));
    const hi = Math.max(...pairs.map((c) => c.priceSummary.toPair ?? c.priceSummary.fromPair!));
    sub = hi > lo ? `Hearing aids ${money(lo)}–${money(hi)} a pair` : `Hearing aids from ${money(lo)} a pair`;
  } else if (aids.length) {
    const lo = Math.min(...aids.map((c) => c.priceSummary.fromAid!));
    const hi = Math.max(...aids.map((c) => c.priceSummary.toAid ?? c.priceSummary.fromAid!));
    sub = hi > lo ? `Hearing aids ${money(lo)}–${money(hi)} per aid` : `Hearing aids from ${money(lo)} per aid`;
  } else {
    sub = `${t.clinics.length} clinics listed`;
  }

  const dates = t.clinics
    .map((c) => c.checked.prices?.checkedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  const meta = dates.length ? `Prices checked ${formatDate(dates[dates.length - 1])}` : 'Prices not checked yet';
  return { sub, meta };
}
