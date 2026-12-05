import type {
  Customer,
  Deal,
  FeedbackEntry,
  ServiceVisit,
  TestDrive,
  Vehicle,
} from '../types/crm';

export type CustomerRatingTier = 'Platinum' | 'Gold' | 'Silver' | 'Developing';

export type BuyingPatternSegment =
  | 'EV & Tech Pioneer'
  | 'Premium SUV Loyalist'
  | 'Multi-Vehicle / Fleet Buyer'
  | 'Executive Sedan Buyer'
  | 'Value & Fuel-Economy Buyer'
  | 'After-Sales Service Regular';

export interface CustomerSpendPoint {
  label: string;
  vehicleSpend: number;
  serviceSpend: number;
}

export interface CustomerProfileAnalytics {
  customerId: string;
  fullName: string;
  city: string;
  preferredFuel: string;
  kycVerified: boolean;
  vehiclesOwnedCount: number;
  wonDealsCount: number;
  openDealsCount: number;
  serviceVisitsCount: number;
  testDrivesCount: number;
  avgCsat: number;
  vehicleSpend: number;
  serviceSpend: number;
  historicalSpend: number;
  projectedFiveYearValue: number;
  totalClv: number;
  recencyScore: number; // 0-25
  frequencyScore: number; // 0-25
  monetaryScore: number; // 0-30
  engagementScore: number; // 0-20
  overallScore: number; // 0-100
  starRating: number; // 1.0 - 5.0
  tier: CustomerRatingTier;
  buyingPattern: BuyingPatternSegment;
  financingStyle: 'Auto Loan / Finance' | 'Self-Funded / Cash' | 'Unrecorded';
  upgradeReadiness: 'Upgrade Window Open' | 'Mid-Cycle Owner' | 'New Delivery';
  churnRisk: 'Low' | 'Moderate' | 'High';
  nextBestOffer: string;
  spendTimeline: CustomerSpendPoint[];
}

export function computeCustomerAnalytics(
  customer: Customer,
  deals: Deal[],
  serviceVisits: ServiceVisit[],
  testDrives: TestDrive[],
  feedbacks: FeedbackEntry[],
  vehicles: Vehicle[]
): CustomerProfileAnalytics {
  const now = new Date();
  const custDeals = deals.filter((d) => d.customerId === customer.id);
  const wonDeals = custDeals.filter((d) => d.stage === 'Closed Won' || d.stage === 'Booking');
  const openDeals = custDeals.filter(
    (d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost' && d.stage !== 'Booking'
  );
  const custServices = serviceVisits.filter((s) => s.customerId === customer.id);
  const custTestDrives = testDrives.filter((t) => t.customerId === customer.id);
  const custFeedbacks = feedbacks.filter(
    (f) => f.recordType === 'customer' && f.recordId === customer.id
  );

  // Owned vehicles info
  const ownedVehicles = customer.ownedVehicleIds
    .map((id) => vehicles.find((v) => v.id === id))
    .filter((v): v is Vehicle => Boolean(v));

  const wonSpend = wonDeals.reduce((sum, d) => sum + d.finalValue, 0);
  const catalogFallbackSpend =
    wonSpend > 0 ? 0 : ownedVehicles.reduce((sum, v) => sum + v.exShowroomPrice, 0);
  const vehicleSpend = wonSpend > 0 ? wonSpend : catalogFallbackSpend;

  const serviceSpend = custServices.reduce((sum, s) => sum + s.cost, 0);
  const historicalSpend = vehicleSpend + serviceSpend;

  // Tenure in years
  const sinceDate = new Date(customer.customerSince);
  const tenureYears = Number.isNaN(sinceDate.getTime())
    ? 0.5
    : Math.max(0.25, (now.getTime() - sinceDate.getTime()) / (1000 * 60 * 60 * 24 * 365));

  // CSAT average across services + feedbacks + test drives
  const ratings: number[] = [
    ...custServices.map((s) => s.csatRating).filter((r): r is number => typeof r === 'number'),
    ...custFeedbacks.map((f) => f.rating),
    ...custTestDrives.map((t) => t.rating).filter((r): r is number => typeof r === 'number'),
  ];
  const avgCsat =
    ratings.length > 0
      ? Number((ratings.reduce((s, r) => s + r, 0) / ratings.length).toFixed(1))
      : customer.kycVerified
        ? 4.2
        : 3.5;

  // Projected 5-year CLV: annual maintenance run-rate + upgrade/repeat likelihood
  const annualServiceRunRate =
    custServices.length > 0
      ? Math.max(14000, Math.round(serviceSpend / Math.max(1, tenureYears)))
      : ownedVehicles.length > 0 || wonDeals.length > 0
        ? 16000
        : 8000;

  const avgOwnedPrice =
    ownedVehicles.length > 0
      ? ownedVehicles.reduce((s, v) => s + v.exShowroomPrice, 0) / ownedVehicles.length
      : wonDeals.length > 0
        ? vehicleSpend / wonDeals.length
        : 1050000;

  const csatMultiplier = avgCsat >= 4.3 ? 1.15 : avgCsat >= 3.5 ? 1.0 : 0.72;
  const upgradeProbability = Math.min(
    0.78,
    (tenureYears >= 2 ? 0.42 : 0.24) +
      (custServices.length >= 2 ? 0.14 : 0) +
      (customer.kycVerified ? 0.08 : 0)
  );
  const projectedFiveYearValue = Math.round(
    (annualServiceRunRate * 5 + avgOwnedPrice * upgradeProbability) * csatMultiplier
  );
  const totalClv = historicalSpend + projectedFiveYearValue;

  // Recency (0-25): latest activity date among deals, services, test drives, customerSince
  const activityDates = [
    ...custDeals.map((d) => new Date(d.updatedAt).getTime()),
    ...custServices.map((s) => new Date(s.visitDate).getTime()),
    ...custTestDrives.map((t) => new Date(t.scheduledAt).getTime()),
    sinceDate.getTime(),
  ].filter((t) => !Number.isNaN(t));

  const latestTs = activityDates.length > 0 ? Math.max(...activityDates) : now.getTime();
  const daysSinceTouch = Math.max(0, (now.getTime() - latestTs) / (1000 * 60 * 60 * 24));
  const recencyScore =
    daysSinceTouch <= 30
      ? 25
      : daysSinceTouch <= 60
        ? 21
        : daysSinceTouch <= 120
          ? 16
          : daysSinceTouch <= 240
            ? 11
            : 6;

  // Frequency (0-25)
  const ownedCount = Math.max(ownedVehicles.length, wonDeals.length);
  const frequencyScore = Math.min(
    25,
    ownedCount * 8 + custServices.length * 4 + custTestDrives.length * 3
  );

  // Monetary (0-30): scaled up to Rs. 35L total CLV ceiling
  const monetaryScore = Math.min(30, Math.round((totalClv / 3500000) * 30));

  // Engagement & Advocacy (0-20)
  const kycPts = customer.kycVerified ? 8 : 2;
  const csatPts = Math.round((avgCsat / 5) * 12);
  const engagementScore = Math.min(20, kycPts + csatPts);

  const overallScore = Math.min(
    100,
    recencyScore + frequencyScore + monetaryScore + engagementScore
  );

  const tier: CustomerRatingTier =
    overallScore >= 80
      ? 'Platinum'
      : overallScore >= 62
        ? 'Gold'
        : overallScore >= 42
          ? 'Silver'
          : 'Developing';

  const starRating = Number((Math.max(1, (overallScore / 100) * 5)).toFixed(1));

  // Buying Pattern classification
  const hasEv =
    customer.preferredFuel === 'EV' || ownedVehicles.some((v) => v.fuelType === 'EV');
  const hasSuv = ownedVehicles.some((v) => v.bodyType === 'SUV') || avgOwnedPrice >= 1300000;
  const hasSedan = ownedVehicles.some((v) => v.bodyType === 'Sedan');
  const hasCngOrHatch =
    customer.preferredFuel === 'CNG' || ownedVehicles.some((v) => v.bodyType === 'Hatchback');

  let buyingPattern: BuyingPatternSegment = 'Value & Fuel-Economy Buyer';
  if (ownedCount >= 2 || wonDeals.length >= 2) {
    buyingPattern = 'Multi-Vehicle / Fleet Buyer';
  } else if (hasEv) {
    buyingPattern = 'EV & Tech Pioneer';
  } else if (hasSuv) {
    buyingPattern = 'Premium SUV Loyalist';
  } else if (custServices.length >= 3) {
    buyingPattern = 'After-Sales Service Regular';
  } else if (hasSedan) {
    buyingPattern = 'Executive Sedan Buyer';
  } else if (hasCngOrHatch) {
    buyingPattern = 'Value & Fuel-Economy Buyer';
  }

  const financedCount = custDeals.filter((d) => d.financeRequired).length;
  const cashCount = custDeals.filter((d) => !d.financeRequired).length;
  const financingStyle =
    custDeals.length === 0
      ? 'Unrecorded'
      : financedCount >= cashCount
        ? 'Auto Loan / Finance'
        : 'Self-Funded / Cash';

  const upgradeReadiness =
    tenureYears >= 2 || openDeals.length > 0
      ? 'Upgrade Window Open'
      : tenureYears >= 0.8
        ? 'Mid-Cycle Owner'
        : 'New Delivery';

  const churnRisk =
    daysSinceTouch > 180 || avgCsat < 3.4
      ? 'High'
      : daysSinceTouch > 90 || !customer.kycVerified
        ? 'Moderate'
        : 'Low';

  let nextBestOffer = 'Schedule annual vehicle health check & accessory consultation.';
  if (openDeals.length > 0) {
    nextBestOffer = 'Prioritize active quotation follow-up & lock financing pre-approval.';
  } else if (buyingPattern === 'EV & Tech Pioneer') {
    nextBestOffer = 'Invite for Nova Volt EV software & home fast-charger upgrade briefing.';
  } else if (buyingPattern === 'Multi-Vehicle / Fleet Buyer') {
    nextBestOffer = 'Offer corporate fleet loyalty rebate & priority service bay pass.';
  } else if (upgradeReadiness === 'Upgrade Window Open') {
    nextBestOffer = 'Pitch Rs. 35,000 loyalty exchange valuation toward SUV/EV upgrade.';
  } else if (!customer.kycVerified) {
    nextBestOffer = 'Complete digital KYC verification to unlock instant finance & AMC perks.';
  }

  // Spend timeline aggregated by month-year
  const timelineMap = new Map<string, { sortTs: number; label: string; vehicleSpend: number; serviceSpend: number }>();
  const addPoint = (iso: string, vSpend: number, sSpend: number) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    const prev = timelineMap.get(key) ?? {
      sortTs: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
      label,
      vehicleSpend: 0,
      serviceSpend: 0,
    };
    prev.vehicleSpend += vSpend;
    prev.serviceSpend += sSpend;
    timelineMap.set(key, prev);
  };

  wonDeals.forEach((d) => addPoint(d.createdAt, d.finalValue, 0));
  if (wonDeals.length === 0 && catalogFallbackSpend > 0) {
    addPoint(customer.customerSince, catalogFallbackSpend, 0);
  }
  custServices.forEach((s) => addPoint(s.visitDate, 0, s.cost));

  const spendTimeline = Array.from(timelineMap.values())
    .sort((a, b) => a.sortTs - b.sortTs)
    .map(({ label, vehicleSpend: vs, serviceSpend: ss }) => ({
      label,
      vehicleSpend: vs,
      serviceSpend: ss,
    }));

  return {
    customerId: customer.id,
    fullName: `${customer.firstName} ${customer.lastName}`.trim(),
    city: customer.city,
    preferredFuel: customer.preferredFuel,
    kycVerified: customer.kycVerified,
    vehiclesOwnedCount: ownedCount,
    wonDealsCount: wonDeals.length,
    openDealsCount: openDeals.length,
    serviceVisitsCount: custServices.length,
    testDrivesCount: custTestDrives.length,
    avgCsat,
    vehicleSpend,
    serviceSpend,
    historicalSpend,
    projectedFiveYearValue,
    totalClv,
    recencyScore,
    frequencyScore,
    monetaryScore,
    engagementScore,
    overallScore,
    starRating,
    tier,
    buyingPattern,
    financingStyle,
    upgradeReadiness,
    churnRisk,
    nextBestOffer,
    spendTimeline,
  };
}
