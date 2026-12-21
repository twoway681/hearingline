/**
 * Directory record contract.
 * ---------------------------------------------------------------------------
 * Everything in the app reads this interface and nothing else. The loader
 * (`lib/dataset.ts`) adapts a source into `ClinicRecord[]`; today that source
 * is the interim collected dataset (`lib/adapters/legacy.ts`). When the
 * official CQC / NHS spine lands, only the adapter and its data file change.
 *
 * Rules the contract encodes:
 *  - one record per physical location, keyed on `locationId` (the CQC location
 *    id once we hold it), so one registered location is one URL;
 *  - lat/lng belong to us, never to Google;
 *  - every price carries its own source URL and checked date;
 *  - checked dates are per field group, because prices, hours and regulator
 *    status go stale at different rates;
 *  - anything not yet collected is `null`, never guessed. Null means "we have
 *    not checked", and the UI says so.
 */

export type ServiceType =
  | 'hearing-test'
  | 'hearing-aids'
  | 'ear-wax-removal'
  | 'tinnitus'
  | 'paediatric'
  | 'home-visit';

export type PriceBasis = 'pair' | 'aid' | 'unknown';

/**
 * What we know about a record's prices.
 *  - 'complete'  test, entry and premium prices all published
 *  - 'partial'   something published, not a full set
 *  - 'none'      we looked at the clinic's own page and it publishes no price
 *  - 'unchecked' nobody has looked yet (open-data rows, and sites whose prices
 *                only render by script). This is not the same as 'none'.
 */
export type PriceCheck = 'complete' | 'partial' | 'none' | 'unchecked';

export interface PricePoint {
  kind: 'test' | 'aid';
  /** Tier label as the clinic publishes it, e.g. "Essentials", "Platinum Plus". */
  tier: string | null;
  brand: string | null;
  model: string | null;
  /** Pounds sterling. */
  amount: number;
  basis: PriceBasis;
  /** The clinic's own wording, kept verbatim for the price table. */
  label: string;
}

export interface FieldStamp {
  /** ISO date (YYYY-MM-DD) the fact was last checked against the source. */
  checkedAt: string;
  sourceUrl: string | null;
  /** Where the fact came from: 'clinic website', 'CQC', 'NHS England'. */
  publisher: string;
}

export interface Organisation {
  id: string;
  tradingName: string;
  /** Brand or group the location trades under, e.g. "Specsavers", "Independent". */
  group: string;
}

export interface RegulatorStatus {
  /** Which register verified this record, when one has. Null means unverified. */
  regulator: 'CQC' | null;
  /** Registration status as the register publishes it. */
  registrationStatus: 'Registered' | 'Deregistered' | null;
  cqcLocationId: string | null;
  rating: 'Outstanding' | 'Good' | 'Requires improvement' | 'Inadequate' | null;
  ratingDate: string | null;
  /** Number of HCPC-registered hearing aid dispensers we could confirm. */
  hcpcDispensers: number | null;
  hcpcCheckedAt: string | null;
  /** Date the register was read for this location. */
  verifiedAt: string | null;
}

/**
 * A record may only carry a regulator line when the register itself confirms a
 * registration. Absence is never rendered as a negative badge: a public
 * "not CQC registered" label on a legitimate high-street shop would be its own
 * kind of wrong, and many hearing aid retailers are not registered because they
 * do not carry on a regulated activity.
 */
export function isVerifiedRegistration(r: RegulatorStatus): boolean {
  return r.regulator === 'CQC' && r.registrationStatus === 'Registered' && r.cqcLocationId != null;
}

export interface ClinicRecord {
  /** Canonical location id. CQC location id when known, otherwise the interim id. */
  locationId: string;
  /** URL-safe name slug; the profile URL is /clinic/<slug>-<locationId>. */
  slug: string;
  name: string;
  organisation: Organisation;

  addressLines: string[];
  town: string;
  county: string | null;
  postcode: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  /** Opening hours keyed by weekday, 'HH:MM' local. Null when not yet collected. */
  openingHours: Record<string, { open: string; close: string }> | null;
  stepFree: boolean | null;
  parking: boolean | null;

  regulator: RegulatorStatus;
  services: ServiceType[];

  prices: PricePoint[];
  priceCheck: PriceCheck;
  /** Why a record is unchecked, or what a checked record's page said. */
  priceCheckNote: string | null;
  priceSummary: {
    testAmount: number | null;
    testIsFree: boolean;
    testLabel: string | null;
    fromPair: number | null;
    toPair: number | null;
    fromAid: number | null;
    toAid: number | null;
    /** Aid price points whose basis the clinic did not state. */
    unstatedBasis: number[];
    aidPricePoints: number;
    modelPricePoints: number;
    /** A test price, an entry aid price and a premium aid price all published. */
    completeSet: boolean;
  };

  nhs: {
    /** True only where the clinic's own site publishes NHS hearing care. */
    available: boolean | null;
    rightToChoose: boolean | null;
    sourceUrl: string | null;
  };
  /** Next bookable appointment, ISO date. Null when the clinic has not told us. */
  nextAppointment: string | null;

  checked: {
    prices: FieldStamp | null;
    contact: FieldStamp | null;
    hours: FieldStamp | null;
    regulator: FieldStamp | null;
  };
  sources: string[];
  /** Where an open-data record came from, when it did not come from the clinic. */
  provenance: {
    dataset: string | null;
    release: string | null;
    licence: string | null;
  };
  claimed: { claimed: boolean; verifiedAt: string | null };
  status: 'open' | 'closed';

  dataQuality: {
    /** 0-100, how much of the decision data this record holds. */
    completeness: number;
    missing: string[];
  };
}

export interface Capabilities {
  availability: boolean;
  stepFree: boolean;
  cqc: boolean;
  brand: boolean;
  nhs: boolean;
  pricesPublished: boolean;
}

export interface Dataset {
  clinics: ClinicRecord[];
  byId: Map<string, ClinicRecord>;
  bySlug: Map<string, ClinicRecord>;
  towns: TownIndex[];
  counties: CountyIndex[];
  brands: { slug: string; label: string; clinics: number }[];
  aidModels: { slug: string; brand: string; model: string; pricePoints: number }[];
  stats: {
    total: number;
    withPrices: number;
    completeSets: number;
    partialPrices: number;
    checkedNoPrices: number;
    unchecked: number;
    checkedRecords: number;
    withNhs: number;
    withCoordinates: number;
    townHubs: number;
    counties: number;
    lastChecked: string | null;
    snapshot: string;
  };
  capabilities: Capabilities;
}

export interface TownIndex {
  slug: string;
  town: string;
  county: string | null;
  clinics: ClinicRecord[];
  hasHub: boolean;
}

export interface CountyIndex {
  slug: string;
  county: string;
  towns: TownIndex[];
  clinicCount: number;
}
