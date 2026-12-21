import type { ClinicRecord } from './types';
import { siteUrl } from './format';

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

/** JSON-LD for a clinic with prices: the business, and each price as an offer. */
export function clinicJsonLd(c: ClinicRecord, urlPath: string) {
  const url = canonical(urlPath);
  const address = {
    '@type': 'PostalAddress',
    streetAddress: c.addressLines.join(', ') || undefined,
    addressLocality: c.town,
    postalCode: c.postcode ?? undefined,
    addressCountry: 'GB',
  };
  const offers = c.prices
    .filter((p) => p.amount > 0)
    .map((p) => ({
      '@type': 'Offer',
      name: p.kind === 'test' ? 'Hearing test' : [p.tier, p.brand, p.model].filter(Boolean).join(' ') || 'Hearing aid',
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

  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    name: c.name,
    url,
    telephone: c.phone ?? undefined,
    address,
    ...(c.checked.prices?.checkedAt ? { dateModified: c.checked.prices.checkedAt } : {}),
    ...(c.checked.prices?.sourceUrl ? { isBasedOn: c.checked.prices.sourceUrl } : {}),
    ...(offers.length
      ? { makesOffer: offers, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Published prices', itemListElement: offers } }
      : {}),
  };
}
