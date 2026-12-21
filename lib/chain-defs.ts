/**
 * Chain definitions for the price pages.
 * ---------------------------------------------------------------------------
 * Every figure here is read from the master dataset, not estimated. Each rung
 * carries the chain's own published wording, the page it came from and the day
 * it was checked, and `scripts/check-chains.mjs` fails the build if a rung
 * cannot be found verbatim in the master's price notes.
 *
 * A rung is a row of the chain's own published price table. 'own' rungs are the
 * chain's own technology tiers; 'branded' rungs are named manufacturer models
 * the chain publishes a pair price for.
 */

export interface Rung {
  tier: string;
  /** Pounds sterling for a pair, as published. */
  amount: number;
  kind: 'own' | 'branded';
}

export interface ChainDef {
  slug: string;
  /** How the chain is written on its own site. */
  name: string;
  /** Short name used in sentences. */
  short: string;
  /** organisation.group values in the adapted dataset that belong to this chain. */
  groups: string[];
  /** Does the chain publish a hearing-aid price ladder at all? */
  publishesLadder: boolean;
  ladder: Rung[];
  ladderSource: { url: string; quote: string; checkedAt: string } | null;
  testSource: { url: string; quote: string } | null;
  /** What the chain publishes instead of a ladder, when it publishes none. */
  noLadderNote?: string;
  /** Facts about the chain itself that a reader needs to read the page right. */
  notes?: string[];
  /** A second published figure that disagrees with the tier table, if we hold one. */
  disagreement?: string;
}

export const CHAINS: ChainDef[] = [
  {
    slug: 'specsavers',
    name: 'Specsavers',
    short: 'Specsavers',
    groups: ['Specsavers'],
    publishesLadder: true,
    ladder: [
      { tier: 'Advance Standard', amount: 500, kind: 'own' },
      { tier: 'Advance Plus', amount: 1000, kind: 'own' },
      { tier: 'Advance Premium', amount: 1600, kind: 'own' },
      { tier: 'Advance Super', amount: 1900, kind: 'own' },
      { tier: 'Advance Elite', amount: 2100, kind: 'own' },
      { tier: 'Phonak Eon 90', amount: 2800, kind: 'branded' },
      { tier: 'Signia MaX 7', amount: 3000, kind: 'branded' },
      { tier: 'ReSound Sensia 9', amount: 3000, kind: 'branded' },
      { tier: 'Phonak Eon Sphere 90', amount: 3000, kind: 'branded' },
    ],
    ladderSource: {
      url: 'https://www.specsavers.co.uk/hearing/hearing-aids/hearing-aid-range',
      quote:
        'Advance Standard £500, Advance Plus £1,000, Advance Premium £1,600, Advance Super £1,900, Advance Elite £2,100; branded Signia MaX 7 £3,000, Phonak Eon 90 £2,800, ReSound Sensia 9 £3,000, Phonak Eon Sphere 90 £3,000 per pair.',
      checkedAt: '2026-12-21',
    },
    testSource: {
      url: 'https://www.specsavers.co.uk/hearing/hearing-test',
      quote: 'Hearing tests are free at Specsavers.',
    },
    notes: [
      'The ladder is Specsavers\u2019 national published range. A branch page rarely repeats it, so a branch price here is the chain price, not a price that branch set.',
    ],
  },
  {
    slug: 'boots',
    name: 'Boots Hearingcare',
    short: 'Boots',
    groups: ['Boots Hearingcare'],
    publishesLadder: true,
    ladder: [
      { tier: 'Essentials', amount: 695, kind: 'own' },
      { tier: 'Bronze', amount: 2095, kind: 'own' },
      { tier: 'Silver', amount: 2895, kind: 'own' },
      { tier: 'Gold', amount: 3395, kind: 'own' },
      { tier: 'Platinum', amount: 3695, kind: 'own' },
      { tier: 'Platinum+', amount: 4195, kind: 'own' },
    ],
    ladderSource: {
      url: 'https://www.bootshearingcare.com/hearing-aids/hearing-aid-prices/',
      quote:
        'Essentials from £695, Bronze from £2,095, Silver from £2,895, Gold from £3,395, Platinum from £3,695, Platinum Plus from £4,195 per pair.',
      checkedAt: '2026-12-21',
    },
    testSource: {
      url: 'https://www.bootshearingcare.com/hearing-test/',
      quote: 'At Boots Hearingcare, hearing tests are free with no obligation to buy hearing aids.',
    },
    notes: [
      'Boots publishes tier prices without naming a model inside each tier, so the tier name is all the ladder gives you.',
      'Boots also publishes \u201cprices start from £695 per pair, with rechargeable hearing aids from £995\u201d.',
    ],
  },
  {
    slug: 'the-hearing-care-partnership',
    name: 'The Hearing Care Partnership',
    short: 'The Hearing Care Partnership',
    groups: ['The Hearing Care Partnership'],
    publishesLadder: true,
    ladder: [
      { tier: 'Essential package', amount: 2000, kind: 'own' },
      { tier: 'Essential+ package', amount: 2750, kind: 'own' },
      { tier: 'Advanced package', amount: 3550, kind: 'own' },
      { tier: 'Premium package', amount: 4200, kind: 'own' },
      { tier: 'Platinum package', amount: 4800, kind: 'own' },
      { tier: 'Diamond package', amount: 5450, kind: 'own' },
    ],
    ladderSource: {
      url: 'https://www.thcp.co.uk/hearing-aids/prices-and-packages',
      quote:
        'Essential package from £2,000, Essential+ Package from £2,750, Advanced Package from £3,550, Premium Package from £4,200, Platinum Package from £4,800, Diamond Package from £5,450 (per pair).',
      checkedAt: '2026-12-21',
    },
    testSource: {
      url: 'https://www.thcp.co.uk/services/free-hearing-assessment',
      quote: 'Free hearing assessment.',
    },
    notes: [
      'The Hearing Care Partnership is the hearing brand of Leightons, and publishes the same package ladder.',
    ],
  },
  {
    slug: 'leightons',
    name: 'Leightons',
    short: 'Leightons',
    groups: ['Leightons'],
    publishesLadder: true,
    ladder: [
      { tier: 'Essential', amount: 2000, kind: 'own' },
      { tier: 'Essential+', amount: 2750, kind: 'own' },
      { tier: 'Advanced', amount: 3550, kind: 'own' },
      { tier: 'Premium', amount: 4200, kind: 'own' },
      { tier: 'Platinum', amount: 4800, kind: 'own' },
      { tier: 'Diamond', amount: 5450, kind: 'own' },
    ],
    ladderSource: {
      url: 'https://www.leightons.co.uk/pages/hearing-aid-prices',
      quote:
        'ESSENTIAL From £2,000, ESSENTIAL+ From £2,750, ADVANCED From £3,550, PREMIUM From £4,200, PLATINUM From £4,800, DIAMOND From £5,450.',
      checkedAt: '2026-12-21',
    },
    testSource: {
      url: 'https://www.leightons.co.uk/pages/hearing-aids',
      quote: 'Free hearing test.',
    },
    notes: [
      'Leightons publishes technology levels without naming a hearing aid model inside each level.',
    ],
    disagreement:
      'One Leightons page also states a range of \u201c£1,900 for the Essential package to £5,400 for the Diamond package\u201d, which is £100 below the tier table at both ends. We show the tier table, which is the itemised one, and note the difference here rather than averaging them.',
  },
  {
    slug: 'audika',
    name: 'Audika',
    short: 'Audika',
    groups: ['Audika', 'Hidden Hearing', 'Amplifon'],
    publishesLadder: false,
    ladder: [],
    ladderSource: null,
    testSource: {
      url: 'https://www.audika.co.uk/hearing-test',
      quote: 'Free hearing test.',
    },
    noLadderNote:
      'Audika publishes no hearing aid price list. Its prices page sets out levels (Pathway, Performance, Advanced, Premium, Premium+) with no prices attached and no models named, and says it cannot give an exact price without a test. The only figures we hold are two finance examples naming a model: a pair of Bernafon Alpha 3 ITE hearing aids at £1,698, and an Oticon Intent 4 R at £2,999.',
    notes: [
      'Hidden Hearing Limited was renamed Audika Hearing Care Ltd (Companies House 01990227, name change 26 June 2026), and Hidden Hearing and Amplifon merged under the Audika name from 1 July. hiddenhearing.co.uk now serves Audika content, and we count those branches under Audika here.',
      'Audika\u2019s care plan, Oneplan, is published from £75 a year. That is an aftercare subscription, not a hearing aid price.',
    ],
  },
];

/** Chains we hold branches for but no price ladder from, shown on the index only. */
export const NO_LADDER_CHAINS: { name: string; groups: string[]; note: string; sourceUrl: string }[] = [
  {
    name: 'Scrivens',
    groups: ['Scrivens'],
    note:
      'Scrivens publishes no hearing aid price list and no test fee. The only figure on its price page is that interest-free credit is available on hearing aids from £995 and over, which is a credit threshold, not a price. Its branches advertise a free hearing test or a free online hearing test.',
    sourceUrl: 'https://www.scrivens.com/hearing/hearing-aid-prices/',
  },
];

export function chainBySlug(slug: string): ChainDef | undefined {
  return CHAINS.find((c) => c.slug === slug);
}
