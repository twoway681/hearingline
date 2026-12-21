/**
 * Chain price index, built from the same ClinicRecord[] every other page reads.
 * Nothing here is a stored figure: the branch counts, the cheapest and dearest
 * pair price and the dates are all computed from the master dataset at request
 * time, so a chain page cannot drift from the clinic pages it links to.
 */
import type { ClinicRecord, Dataset, TownIndex } from './types';
import { CHAINS, type ChainDef } from './chain-defs';

export interface ChainTown {
  town: string;
  slug: string;
  count: number;
  hasHub: boolean;
}

export interface ChainView {
  def: ChainDef;
  branches: ClinicRecord[];
  /** Open branches we list for this chain. */
  branchCount: number;
  completeCount: number;
  /** Branches advertising a free hearing test. */
  freeTestCount: number;
  /** Branches publishing a hearing test fee above zero. */
  paidTestCount: number;
  /** Branches where nobody has read the prices yet. */
  uncheckedCount: number;
  /** Branches checked, but the page we read published no test price. */
  noTestPriceCount: number;
  /** Branches publishing at least one aid price. */
  aidPriceCount: number;
  testLabels: { label: string; count: number; free: boolean }[];
  /** Branch counts by the lowest pair price that branch publishes. */
  lowestCounts: Map<number, number>;
  /** Branch counts by the highest pair price that branch publishes. */
  highestCounts: Map<number, number>;
  fromPair: number | null;
  toPair: number | null;
  checkedFrom: string | null;
  checkedTo: string | null;
  towns: ChainTown[];
}

function byGroup(ds: Dataset, groups: string[]): ClinicRecord[] {
  const set = new Set(groups);
  return ds.clinics.filter((c) => c.status === 'open' && set.has(c.organisation.group));
}

function bump(map: Map<number, number>, n: number) {
  map.set(n, (map.get(n) ?? 0) + 1);
}

export function chainView(ds: Dataset, def: ChainDef): ChainView {
  const branches = byGroup(ds, def.groups).sort((a, b) => a.town.localeCompare(b.town) || a.name.localeCompare(b.name));

  const labelCounts = new Map<string, { count: number; free: boolean }>();
  const lowestCounts = new Map<number, number>();
  const highestCounts = new Map<number, number>();
  const dates: string[] = [];
  const townCounts = new Map<string, number>();

  let completeCount = 0;
  let freeTestCount = 0;
  let paidTestCount = 0;
  let uncheckedCount = 0;
  let noTestPriceCount = 0;
  let aidPriceCount = 0;
  let fromPair: number | null = null;
  let toPair: number | null = null;

  for (const c of branches) {
    if (c.priceCheck === 'complete') completeCount += 1;
    if (c.priceCheck === 'unchecked') uncheckedCount += 1;

    const p = c.priceSummary;
    if (p.testIsFree) freeTestCount += 1;
    else if (p.testAmount != null) paidTestCount += 1;
    else if (c.priceCheck !== 'unchecked') noTestPriceCount += 1;

    if (p.testLabel) {
      const e = labelCounts.get(p.testLabel) ?? { count: 0, free: p.testIsFree };
      e.count += 1;
      labelCounts.set(p.testLabel, e);
    }

    const low = p.fromPair ?? p.fromAid;
    const high = p.toPair ?? p.toAid ?? low;
    if (low != null) {
      aidPriceCount += 1;
      bump(lowestCounts, low);
      if (high != null) bump(highestCounts, high);
      if (fromPair == null || low < fromPair) fromPair = low;
      if (high != null && (toPair == null || high > toPair)) toPair = high;
    }

    const checked = c.checked.prices?.checkedAt;
    if (checked) dates.push(checked);

    const townKey = c.town.trim();
    if (townKey) townCounts.set(townKey, (townCounts.get(townKey) ?? 0) + 1);
  }

  const townSlug = new Map(ds.towns.map((t) => [t.town.toLowerCase(), t] as const));
  const towns: ChainTown[] = [...townCounts.entries()]
    .map(([town, count]) => {
      const idx: TownIndex | undefined = townSlug.get(town.toLowerCase());
      return { town, slug: idx?.slug ?? '', count, hasHub: idx?.hasHub ?? false };
    })
    .sort((a, b) => b.count - a.count || a.town.localeCompare(b.town));

  dates.sort();

  return {
    def,
    branches,
    branchCount: branches.length,
    completeCount,
    freeTestCount,
    paidTestCount,
    uncheckedCount,
    noTestPriceCount,
    aidPriceCount,
    testLabels: [...labelCounts.entries()]
      .map(([label, e]) => ({ label, count: e.count, free: e.free }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    lowestCounts,
    highestCounts,
    fromPair,
    toPair,
    checkedFrom: dates[0] ?? null,
    checkedTo: dates[dates.length - 1] ?? null,
    towns,
  };
}

export function allChainViews(ds: Dataset): ChainView[] {
  return CHAINS.map((def) => chainView(ds, def));
}

export function chainViewBySlug(ds: Dataset, slug: string): ChainView | undefined {
  const def = CHAINS.find((c) => c.slug === slug);
  return def ? chainView(ds, def) : undefined;
}

/** Which chains we hold branches for in one town, and how many branches each has. */
export function chainsInTown(clinics: ClinicRecord[]): { def: ChainDef; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of clinics) {
    const def = CHAINS.find((d) => d.groups.includes(c.organisation.group));
    if (!def) continue;
    counts.set(def.slug, (counts.get(def.slug) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([slug, count]) => ({ def: CHAINS.find((d) => d.slug === slug)!, count }))
    .sort((a, b) => b.count - a.count);
}
