/**
 * FAQ answers, built from the same records as the pages they sit on.
 * Every number in an answer is counted from the dataset at request time, and
 * every answer carries the date the prices behind it were checked. Nothing is
 * written as an average, a typical figure or a guess: where we hold nothing,
 * the answer says so.
 */
import type { ClinicRecord, Dataset, TownIndex } from './types';
import type { ChainView } from './chains';
import { chainsInTown } from './chains';
import { formatDate, money } from './format';

export interface FaqItem {
  q: string;
  a: string;
}

function dateRange(from: string | null, to: string | null): string {
  if (!from && !to) return '';
  if (from && to && from !== to) return `checked ${formatDate(from)} to ${formatDate(to)}`;
  return `checked ${formatDate(to ?? from)}`;
}

/** The entry and top rungs of a chain's own ladder, in its own wording. */
function ownRungs(view: ChainView) {
  const own = view.def.ladder.filter((r) => r.kind === 'own');
  if (!own.length) return null;
  return { entry: own[0], top: own[own.length - 1] };
}

export function chainFaq(view: ChainView, others: ChainView[]): FaqItem[] {
  const { def } = view;
  const items: FaqItem[] = [];
  const when = dateRange(view.checkedFrom, view.checkedTo);

  // 1. hearing test price
  if (view.freeTestCount > 0) {
    const paid = view.paidTestCount > 0 ? ` ${view.paidTestCount} publish a fee instead.` : '';
    items.push({
      q: `How much does ${def.short} charge for a hearing test?`,
      a: `Nothing, where the branch publishes a price. ${view.freeTestCount} of the ${view.branchCount} ${def.short} branches we list advertise a free hearing test.${paid} We hold no test price at ${view.branchCount - view.freeTestCount - view.paidTestCount} of those branches, either because nobody has read the page yet or because the page we read shows no test price. Branch prices ${when}.`,
    });
  } else if (view.paidTestCount > 0) {
    items.push({
      q: `How much does ${def.short} charge for a hearing test?`,
      a: `${view.paidTestCount} of the ${view.branchCount} ${def.short} branches we list publish a test fee, and none of them advertises a free test. The fees we hold are listed on this page with the branch and the date each was checked. Branch prices ${when}.`,
    });
  } else {
    items.push({
      q: `How much does ${def.short} charge for a hearing test?`,
      a: `We hold no hearing test price for ${def.short}. ${view.branchCount} branches are listed and ${view.uncheckedCount} of them have not been checked yet, so this page cannot answer it without inventing a figure.`,
    });
  }

  // 2. hearing aid price
  const rungs = ownRungs(view);
  if (def.publishesLadder && rungs && view.fromPair != null && view.toPair != null) {
    const branded = def.ladder.filter((r) => r.kind === 'branded');
    const topBranded = branded.length ? Math.max(...branded.map((r) => r.amount)) : null;
    const lowCount = view.lowestCounts.get(rungs.entry.amount) ?? 0;
    const highCount = view.highestCounts.get(view.toPair) ?? 0;
    const spread =
      view.toPair > rungs.top.amount
        ? ` Its own tiers stop at ${money(rungs.top.amount)} (${rungs.top.tier}); the ${money(view.toPair)} top comes from branded models.`
        : '';
    items.push({
      q: `How much do ${def.short} hearing aids cost?`,
      a: `The ladder ${def.short} publishes runs from ${money(rungs.entry.amount)} (${rungs.entry.tier}) to ${money(rungs.top.amount)} (${rungs.top.tier}) per pair${topBranded ? `, with branded models up to ${money(topBranded)}` : ''}.${spread} Of the ${view.aidPriceCount} branches where we hold an aid price, ${lowCount} list ${money(rungs.entry.amount)} as their lowest pair price and ${highCount} list ${money(view.toPair)} as their highest. Ladder ${dateRange(def.ladderSource?.checkedAt ?? null, def.ladderSource?.checkedAt ?? null)}.`,
    });
  } else if (!def.publishesLadder) {
    items.push({
      q: `How much do ${def.short} hearing aids cost?`,
      a: `${def.short} publishes no hearing aid price list, so we hold no pair price to give you. ${def.noLadderNote ?? ''} We list ${view.branchCount} ${def.short} branches; the ones with a published price appear on their own clinic pages.`,
    });
  } else {
    items.push({
      q: `How much do ${def.short} hearing aids cost?`,
      a: `We hold no hearing aid price for ${def.short}.`,
    });
  }

  // 3. head-to-head with another chain we hold a ladder for
  const rival = others.find(
    (o) => o.def.slug !== def.slug && o.def.publishesLadder && o.fromPair != null && o.toPair != null,
  );
  if (rival && def.publishesLadder && view.fromPair != null && view.toPair != null) {
    const cheaper = view.fromPair < rival.fromPair! ? def.short : rival.def.short;
    items.push({
      q: `Are ${def.short} hearing aids cheaper than ${rival.def.short}?`,
      a: `At the bottom of the range, ${cheaper} is cheaper: ${def.short} starts at ${money(view.fromPair)} per pair and ${rival.def.short} at ${money(rival.fromPair!)}. At the top, ${def.short} goes to ${money(view.toPair)} and ${rival.def.short} to ${money(rival.toPair!)}. Both are the chains\u2019 own published ladders, not a quote for your hearing, and both are dated on this page.`,
    });
  }

  // 4. age, which the sheet keeps asking about
  if (view.freeTestCount > 0) {
    items.push({
      q: `Do over 70s pay for a hearing test at ${def.short}?`,
      a: `We hold no separate price for older customers. Where a ${def.short} branch publishes its test price it publishes it as free, with no age condition recorded in the price we hold, and the hearing aid prices on this page are the same ladder for every branch we list. If a branch applies an age condition, it is not in the price we read, so check with the branch. Prices ${when}.`,
    });
  }

  return items;
}

export function townFaq(town: TownIndex): FaqItem[] {
  const clinics = town.clinics;
  const items: FaqItem[] = [];

  const freeTests = clinics.filter((c) => c.priceSummary.testIsFree).length;
  const paidTests = clinics.filter((c) => c.priceSummary.testAmount != null && c.priceSummary.testAmount > 0);
  const unchecked = clinics.filter((c) => c.priceCheck === 'unchecked').length;
  const dates = clinics
    .map((c) => c.checked.prices?.checkedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  const when = dates.length ? dateRange(dates[0], dates[dates.length - 1]) : '';

  // 1. test price in this town
  if (freeTests > 0 || paidTests.length > 0) {
    const feePart = paidTests.length
      ? ` ${paidTests.length} publish a fee, from ${money(Math.min(...paidTests.map((c) => c.priceSummary.testAmount!)))}.`
      : '';
    const noTest = clinics.length - freeTests - paidTests.length;
    const checkedNoFee = noTest - unchecked;
    const rest = noTest
      ? ` At the other ${noTest} we hold no test price: ${unchecked} have not been checked yet${checkedNoFee > 0 ? ` and ${checkedNoFee} were checked and publish no test fee` : ''}.`
      : '';
    items.push({
      q: `How much does a hearing test cost in ${town.town}?`,
      a: `Of the ${clinics.length} clinics we list in ${town.town}, ${freeTests} advertise a free hearing test.${feePart}${rest} ${when ? `Prices ${when}.` : ''}`,
    });
  }

  // 2. aid prices in this town
  const pairs = clinics.filter((c) => c.priceSummary.fromPair != null);
  if (pairs.length) {
    const lo = Math.min(...pairs.map((c) => c.priceSummary.fromPair!));
    const hi = Math.max(...pairs.map((c) => c.priceSummary.toPair ?? c.priceSummary.fromPair!));
    const cheapest = pairs.filter((c) => c.priceSummary.fromPair === lo).slice(0, 3);
    items.push({
      q: `How much are hearing aids in ${town.town}?`,
      a: `${pairs.length} of the ${clinics.length} clinics we list in ${town.town} publish a pair price. The lowest is ${money(lo)}, at ${cheapest.map((c) => c.name).join(', ')}${pairs.length > cheapest.length ? ' among others' : ''}, and the highest is ${money(hi)}. ${when ? `Prices ${when}.` : ''} Each clinic\u2019s own page carries its source and the date we checked it.`,
    });
  }

  // 3. which chains are here
  const chains = chainsInTown(clinics);
  if (chains.length) {
    items.push({
      q: `Which hearing aid chains have a branch in ${town.town}?`,
      a: `${chains.map((c) => `${c.def.name} (${c.count} ${c.count === 1 ? 'branch' : 'branches'})`).join(', ')}. We list what each chain publishes for a hearing test and a pair of hearing aids, with the date we checked it, on its own page.`,
    });
  }

  // 4. the chain question people actually type, when we can answer it locally
  const specsavers = clinics.filter((c) => c.organisation.group === 'Specsavers');
  if (specsavers.length) {
    const free = specsavers.filter((c) => c.priceSummary.testIsFree).length;
    const branches = `${specsavers.length} ${specsavers.length === 1 ? 'branch' : 'branches'}`;
    const body =
      free === 0
        ? `We hold no hearing test price for the ${branches} Specsavers lists in ${town.town}, so this page cannot confirm the local price.`
        : free === specsavers.length
          ? `Yes. All ${branches} we list in ${town.town} advertise a free hearing test.`
          : `${free} of the ${branches} we list in ${town.town} advertise a free hearing test; at the others we hold no test price.`;
    items.push({
      q: `Is the hearing test at Specsavers in ${town.town} free?`,
      a: `${body} Specsavers publishes the test as free nationally, so a branch should not charge for it. ${when ? `Prices ${when}.` : ''}`,
    });
  }

  return items;
}

/** Towns get an FAQ block only where there is enough priced data to answer one. */
export const MIN_TOWN_FAQ_CHAINS = 2;
export const MIN_TOWN_FAQ_PRICED = 4;

export function townHasFaq(town: TownIndex): boolean {
  if (!town.hasHub) return false;
  const priced = town.clinics.filter(
    (c: ClinicRecord) => c.priceSummary.fromPair != null || c.priceSummary.testAmount != null || c.priceSummary.testIsFree,
  ).length;
  return chainsInTown(town.clinics).length >= MIN_TOWN_FAQ_CHAINS && priced >= MIN_TOWN_FAQ_PRICED;
}

export function townFaqCount(ds: Dataset): number {
  return ds.towns.filter(townHasFaq).length;
}
