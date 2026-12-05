import type { Deal, Lead, TestDrive, Vehicle } from '../types/crm';

export interface MonthlyRegressionPoint {
  period: string;
  leadsCount: number;
  testDrivesCount: number;
  actualUnits: number;
  actualRevenue: number;
  predictedRevenue: number;
  predictedUnits: number;
  residual: number;
  isForecast?: boolean;
}

export interface RegressionModelSummary {
  slopeRevenuePerTD: number;
  interceptRevenue: number;
  slopeUnitsPerTD: number;
  interceptUnits: number;
  rSquared: number;
  adjustedRSquared: number;
  rmseRevenue: number;
  maeRevenue: number;
  correlationR: number;
  sampleCount: number;
  avgDealValue: number;
  tdCompletionRatePct: number;
  points: MonthlyRegressionPoint[];
  scatterPoints: Array<{
    period: string;
    testDrives: number;
    actualRevenue: number;
    fittedRevenue: number;
    residual: number;
  }>;
}

export interface ClassifierRecordFeature {
  id: string;
  label: string;
  subtitle: string;
  actualWon: number; // 1 = won/qualified, 0 = lost
  predictedProb: number;
  hasTestDrive: number;
  fastTimeline: number;
  hasExchange: number;
  hasFinance: number;
  discountRatio: number;
  highBudgetFit: number;
}

export interface FeatureWeight {
  feature: string;
  label: string;
  weight: number;
  absWeight: number;
  direction: 'Positive' | 'Negative';
}

export interface ConfusionMatrixResult {
  threshold: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  total: number;
  accuracy: number;
  precision: number;
  recall: number;
  specificity: number;
  f1Score: number;
  tpRecords: ClassifierRecordFeature[];
  fpRecords: ClassifierRecordFeature[];
  fnRecords: ClassifierRecordFeature[];
  tnRecords: ClassifierRecordFeature[];
}

export interface RocPoint {
  threshold: number;
  fpr: number;
  tpr: number;
}

export interface LogisticModelSummary {
  records: ClassifierRecordFeature[];
  weights: FeatureWeight[];
  bias: number;
  rocCurve: RocPoint[];
  auc: number;
  trainingEpochs: number;
}

export interface WhatIfForecastInputs {
  monthlyLeads: number;
  tdConversionPct: number;
  avgDiscountPct: number;
  evMixPct: number;
}

function sigmoid(z: number): number {
  const clamped = Math.max(-20, Math.min(20, z));
  return 1 / (1 + Math.exp(-clamped));
}

function formatMonthKey(date: Date): string {
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

/**
 * Generates an in-memory historical benchmark cohort strictly for ML Lab previewing
 * when the live workspace has too few closed deals/months to fit regression or confusion matrix.
 * Never written to CRM tables or localStorage.
 */
export function getCalibrationBenchmarkData(): {
  monthlySeries: Array<{
    period: string;
    leadsCount: number;
    testDrivesCount: number;
    actualUnits: number;
    actualRevenue: number;
  }>;
  classificationSamples: Array<{
    id: string;
    label: string;
    subtitle: string;
    actualWon: number;
    hasTestDrive: number;
    fastTimeline: number;
    hasExchange: number;
    hasFinance: number;
    discountRatio: number;
    highBudgetFit: number;
  }>;
} {
  const now = new Date();
  const baseMonths = [
    { offset: -5, leads: 34, tds: 18, units: 7, avgPrice: 1080000 },
    { offset: -4, leads: 41, tds: 23, units: 9, avgPrice: 1120000 },
    { offset: -3, leads: 38, tds: 20, units: 8, avgPrice: 1150000 },
    { offset: -2, leads: 49, tds: 29, units: 12, avgPrice: 1190000 },
    { offset: -1, leads: 55, tds: 34, units: 14, avgPrice: 1220000 },
    { offset: 0, leads: 62, tds: 39, units: 16, avgPrice: 1250000 },
  ];

  const monthlySeries = baseMonths.map((m) => {
    const d = new Date(now.getFullYear(), now.getMonth() + m.offset, 1);
    return {
      period: formatMonthKey(d),
      leadsCount: m.leads,
      testDrivesCount: m.tds,
      actualUnits: m.units,
      actualRevenue: m.units * m.avgPrice,
    };
  });

  const classificationSamples = [
    { id: 'cal_1', label: 'Cohort Deal #01', subtitle: 'Nova Terra ZX · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 1, hasFinance: 1, discountRatio: 0.25, highBudgetFit: 1 },
    { id: 'cal_2', label: 'Cohort Deal #02', subtitle: 'Nova Volt EV · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 0, hasFinance: 1, discountRatio: 0.15, highBudgetFit: 1 },
    { id: 'cal_3', label: 'Cohort Deal #03', subtitle: 'Nova Aria VXi · TD Done · 1-3m', actualWon: 1, hasTestDrive: 1, fastTimeline: 0.5, hasExchange: 1, hasFinance: 1, discountRatio: 0.3, highBudgetFit: 1 },
    { id: 'cal_4', label: 'Cohort Deal #04', subtitle: 'Nova Spark CNG · No TD · Later', actualWon: 0, hasTestDrive: 0, fastTimeline: 0, hasExchange: 0, hasFinance: 0, discountRatio: 0.65, highBudgetFit: 0.3 },
    { id: 'cal_5', label: 'Cohort Deal #05', subtitle: 'Nova Terra Diesel · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 1, hasFinance: 1, discountRatio: 0.2, highBudgetFit: 1 },
    { id: 'cal_6', label: 'Cohort Deal #06', subtitle: 'Nova Spark Petrol · No TD · 1-3m', actualWon: 0, hasTestDrive: 0, fastTimeline: 0.5, hasExchange: 0, hasFinance: 0, discountRatio: 0.8, highBudgetFit: 0.4 },
    { id: 'cal_7', label: 'Cohort Deal #07', subtitle: 'Nova Terra ZX · TD Done · 1-3m', actualWon: 1, hasTestDrive: 1, fastTimeline: 0.5, hasExchange: 0, hasFinance: 1, discountRatio: 0.35, highBudgetFit: 0.85 },
    { id: 'cal_8', label: 'Cohort Deal #08', subtitle: 'Nova Aria VXi · No TD · Later', actualWon: 0, hasTestDrive: 0, fastTimeline: 0, hasExchange: 0, hasFinance: 1, discountRatio: 0.7, highBudgetFit: 0.2 },
    { id: 'cal_9', label: 'Cohort Deal #09', subtitle: 'Nova Volt EV · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 1, hasFinance: 0, discountRatio: 0.1, highBudgetFit: 1 },
    { id: 'cal_10', label: 'Cohort Deal #10', subtitle: 'Nova Spark CNG · TD Done · Later', actualWon: 0, hasTestDrive: 1, fastTimeline: 0, hasExchange: 0, hasFinance: 0, discountRatio: 0.75, highBudgetFit: 0.4 },
    { id: 'cal_11', label: 'Cohort Deal #11', subtitle: 'Nova Terra ZX · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 0, hasFinance: 1, discountRatio: 0.28, highBudgetFit: 0.9 },
    { id: 'cal_12', label: 'Cohort Deal #12', subtitle: 'Nova Spark Petrol · TD Done · 1-3m', actualWon: 1, hasTestDrive: 1, fastTimeline: 0.5, hasExchange: 1, hasFinance: 1, discountRatio: 0.22, highBudgetFit: 0.8 },
    { id: 'cal_13', label: 'Cohort Deal #13', subtitle: 'Nova Terra Diesel · No TD · 30d', actualWon: 0, hasTestDrive: 0, fastTimeline: 1, hasExchange: 0, hasFinance: 0, discountRatio: 0.55, highBudgetFit: 0.5 },
    { id: 'cal_14', label: 'Cohort Deal #14', subtitle: 'Nova Aria VXi · TD Done · 1-3m', actualWon: 0, hasTestDrive: 1, fastTimeline: 0.5, hasExchange: 0, hasFinance: 0, discountRatio: 0.85, highBudgetFit: 0.3 },
    { id: 'cal_15', label: 'Cohort Deal #15', subtitle: 'Nova Volt EV · TD Done · 1-3m', actualWon: 1, hasTestDrive: 1, fastTimeline: 0.5, hasExchange: 1, hasFinance: 1, discountRatio: 0.18, highBudgetFit: 0.95 },
    { id: 'cal_16', label: 'Cohort Deal #16', subtitle: 'Nova Spark Petrol · No TD · Later', actualWon: 0, hasTestDrive: 0, fastTimeline: 0, hasExchange: 0, hasFinance: 1, discountRatio: 0.6, highBudgetFit: 0.25 },
    { id: 'cal_17', label: 'Cohort Deal #17', subtitle: 'Nova Terra ZX · TD Done · 30d', actualWon: 1, hasTestDrive: 1, fastTimeline: 1, hasExchange: 1, hasFinance: 1, discountRatio: 0.12, highBudgetFit: 1 },
    { id: 'cal_18', label: 'Cohort Deal #18', subtitle: 'Nova Spark CNG · No TD · 1-3m', actualWon: 0, hasTestDrive: 0, fastTimeline: 0.5, hasExchange: 1, hasFinance: 0, discountRatio: 0.5, highBudgetFit: 0.5 },
  ];

  return { monthlySeries, classificationSamples };
}

export function buildMonthlyLiveSeries(
  leads: Lead[],
  testDrives: TestDrive[],
  deals: Deal[]
): Array<{
  period: string;
  leadsCount: number;
  testDrivesCount: number;
  actualUnits: number;
  actualRevenue: number;
}> {
  const bucketMap = new Map<
    string,
    {
      sortTs: number;
      period: string;
      leadsCount: number;
      testDrivesCount: number;
      actualUnits: number;
      actualRevenue: number;
    }
  >();

  const ensureBucket = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let existing = bucketMap.get(key);
    if (!existing) {
      existing = {
        sortTs: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
        period: formatMonthKey(d),
        leadsCount: 0,
        testDrivesCount: 0,
        actualUnits: 0,
        actualRevenue: 0,
      };
      bucketMap.set(key, existing);
    }
    return existing;
  };

  leads.forEach((l) => {
    const b = ensureBucket(l.createdAt);
    if (b) b.leadsCount += 1;
  });

  testDrives.forEach((td) => {
    const b = ensureBucket(td.scheduledAt);
    if (b) b.testDrivesCount += 1;
  });

  deals.forEach((d) => {
    const b = ensureBucket(d.createdAt);
    if (b && (d.stage === 'Closed Won' || d.stage === 'Booking')) {
      b.actualUnits += 1;
      b.actualRevenue += d.finalValue;
    }
  });

  return Array.from(bucketMap.values())
    .sort((a, b) => a.sortTs - b.sortTs)
    .map(({ period, leadsCount, testDrivesCount, actualUnits, actualRevenue }) => ({
      period,
      leadsCount,
      testDrivesCount,
      actualUnits,
      actualRevenue,
    }));
}

function fitOLS(xs: number[], ys: number[]): { slope: number; intercept: number; rSquared: number; r: number } {
  const n = xs.length;
  if (n === 0) return { slope: 0, intercept: 0, rSquared: 0, r: 0 };
  if (n === 1) return { slope: 0, intercept: ys[0], rSquared: 1, r: 1 };

  const meanX = xs.reduce((s, v) => s + v, 0) / n;
  const meanY = ys.reduce((s, v) => s + v, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const slope = denX > 0 ? num / denX : 0;
  const intercept = meanY - slope * meanX;
  const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;
  const rSquared = Math.max(0, Math.min(1, r * r));

  return { slope, intercept, rSquared, r };
}

export function trainRegressionForecaster(
  monthlySeries: Array<{
    period: string;
    leadsCount: number;
    testDrivesCount: number;
    actualUnits: number;
    actualRevenue: number;
  }>,
  vehicles: Vehicle[]
): RegressionModelSummary {
  const avgCatalogPrice =
    vehicles.length > 0
      ? vehicles.reduce((s, v) => s + v.exShowroomPrice, 0) / vehicles.length
      : 1150000;

  if (monthlySeries.length === 0) {
    return {
      slopeRevenuePerTD: 0,
      interceptRevenue: 0,
      slopeUnitsPerTD: 0,
      interceptUnits: 0,
      rSquared: 0,
      adjustedRSquared: 0,
      rmseRevenue: 0,
      maeRevenue: 0,
      correlationR: 0,
      sampleCount: 0,
      avgDealValue: avgCatalogPrice,
      tdCompletionRatePct: 0,
      points: [],
      scatterPoints: [],
    };
  }

  const xs = monthlySeries.map((m) => m.testDrivesCount);
  const ysRev = monthlySeries.map((m) => m.actualRevenue);
  const ysUnits = monthlySeries.map((m) => m.actualUnits);

  const revFit = fitOLS(xs, ysRev);
  const unitFit = fitOLS(xs, ysUnits);

  let sse = 0;
  let sae = 0;
  const points: MonthlyRegressionPoint[] = monthlySeries.map((m) => {
    const predRev = Math.max(0, Math.round(revFit.intercept + revFit.slope * m.testDrivesCount));
    const predUnits = Math.max(0, Number((unitFit.intercept + unitFit.slope * m.testDrivesCount).toFixed(1)));
    const residual = m.actualRevenue - predRev;
    sse += residual * residual;
    sae += Math.abs(residual);
    return {
      ...m,
      predictedRevenue: predRev,
      predictedUnits: predUnits,
      residual,
    };
  });

  const n = monthlySeries.length;
  const rmseRevenue = Math.round(Math.sqrt(sse / n));
  const maeRevenue = Math.round(sae / n);
  const adjustedRSquared =
    n > 2 ? Math.max(0, 1 - ((1 - revFit.rSquared) * (n - 1)) / (n - 2)) : revFit.rSquared;

  const totalLeads = monthlySeries.reduce((s, m) => s + m.leadsCount, 0);
  const totalTDs = monthlySeries.reduce((s, m) => s + m.testDrivesCount, 0);
  const totalUnits = monthlySeries.reduce((s, m) => s + m.actualUnits, 0);
  const totalRev = monthlySeries.reduce((s, m) => s + m.actualRevenue, 0);

  const avgDealValue = totalUnits > 0 ? Math.round(totalRev / totalUnits) : Math.round(avgCatalogPrice);
  const tdCompletionRatePct =
    totalLeads > 0 ? Math.min(95, Math.round((totalTDs / totalLeads) * 100)) : 52;

  const scatterPoints = points
    .map((p) => ({
      period: p.period,
      testDrives: p.testDrivesCount,
      actualRevenue: p.actualRevenue,
      fittedRevenue: p.predictedRevenue,
      residual: p.residual,
    }))
    .sort((a, b) => a.testDrives - b.testDrives);

  return {
    slopeRevenuePerTD: Math.round(revFit.slope),
    interceptRevenue: Math.round(revFit.intercept),
    slopeUnitsPerTD: Number(unitFit.slope.toFixed(3)),
    interceptUnits: Number(unitFit.intercept.toFixed(2)),
    rSquared: Number(revFit.rSquared.toFixed(3)),
    adjustedRSquared: Number(adjustedRSquared.toFixed(3)),
    rmseRevenue,
    maeRevenue,
    correlationR: Number(revFit.r.toFixed(3)),
    sampleCount: n,
    avgDealValue,
    tdCompletionRatePct,
    points,
    scatterPoints,
  };
}

export function buildScenarioForecastSeries(
  regression: RegressionModelSummary,
  whatIf: WhatIfForecastInputs
): {
  combinedSeries: MonthlyRegressionPoint[];
  nextQuarterUnits: number;
  nextQuarterRevenue: number;
  monthlyProjectedUnits: number;
  monthlyProjectedRevenue: number;
} {
  const projectedMonthlyTDs = (whatIf.monthlyLeads * whatIf.tdConversionPct) / 100;
  const discountFactor = Math.max(0.85, 1 - whatIf.avgDiscountPct / 100);
  // EV mix raises average selling price toward Nova Volt (17.5L) vs baseline ~11.5L
  const evPriceLiftFactor = 1 + (whatIf.evMixPct - 15) * 0.0042;
  // Higher discounts slightly lift close volume elasticity (+1.8% units per 1% discount)
  const discountVolumeLift = 1 + whatIf.avgDiscountPct * 0.018;

  const rawUnits =
    regression.sampleCount > 1 && regression.slopeUnitsPerTD > 0
      ? Math.max(0.5, regression.interceptUnits + regression.slopeUnitsPerTD * projectedMonthlyTDs)
      : projectedMonthlyTDs * 0.36;

  const rawRevenue =
    regression.sampleCount > 1 && regression.slopeRevenuePerTD > 0
      ? Math.max(
          rawUnits * regression.avgDealValue,
          regression.interceptRevenue + regression.slopeRevenuePerTD * projectedMonthlyTDs
        )
      : rawUnits * regression.avgDealValue;

  const baseMonthlyUnits = Math.max(0, rawUnits * discountVolumeLift);
  const baseMonthlyRevenue = Math.max(0, rawRevenue * discountFactor * evPriceLiftFactor * discountVolumeLift);

  const now = new Date();
  const seasonality = [1.0, 1.06, 1.12];
  const forecastPoints: MonthlyRegressionPoint[] = seasonality.map((mult, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() + idx + 1, 1);
    const predRev = Math.round(baseMonthlyRevenue * mult);
    const predUnits = Number((baseMonthlyUnits * mult).toFixed(1));
    return {
      period: `${formatMonthKey(d)} (Est)`,
      leadsCount: Math.round(whatIf.monthlyLeads * (1 + idx * 0.04)),
      testDrivesCount: Math.round(projectedMonthlyTDs * (1 + idx * 0.04)),
      actualUnits: 0,
      actualRevenue: 0,
      predictedRevenue: predRev,
      predictedUnits: predUnits,
      residual: 0,
      isForecast: true,
    };
  });

  const nextQuarterUnits = Math.round(forecastPoints.reduce((s, p) => s + p.predictedUnits, 0));
  const nextQuarterRevenue = forecastPoints.reduce((s, p) => s + p.predictedRevenue, 0);

  return {
    combinedSeries: [...regression.points, ...forecastPoints],
    nextQuarterUnits,
    nextQuarterRevenue,
    monthlyProjectedUnits: Number(baseMonthlyUnits.toFixed(1)),
    monthlyProjectedRevenue: Math.round(baseMonthlyRevenue),
  };
}

export function extractLiveClassificationSamples(
  leads: Lead[],
  deals: Deal[],
  testDrives: TestDrive[],
  vehicles: Vehicle[]
): Array<{
  id: string;
  label: string;
  subtitle: string;
  actualWon: number;
  hasTestDrive: number;
  fastTimeline: number;
  hasExchange: number;
  hasFinance: number;
  discountRatio: number;
  highBudgetFit: number;
}> {
  const samples: Array<{
    id: string;
    label: string;
    subtitle: string;
    actualWon: number;
    hasTestDrive: number;
    fastTimeline: number;
    hasExchange: number;
    hasFinance: number;
    discountRatio: number;
    highBudgetFit: number;
  }> = [];

  // Use closed/booked deals first
  deals
    .filter((d) => d.stage === 'Closed Won' || d.stage === 'Booking' || d.stage === 'Closed Lost')
    .forEach((d) => {
      const linkedLead = leads.find((l) => l.id === d.leadId);
      const tdExists = testDrives.some(
        (td) =>
          (d.leadId && td.leadId === d.leadId && td.status === 'Completed') ||
          (d.customerId && td.customerId === d.customerId && td.status === 'Completed')
      );
      const veh = vehicles.find((v) => v.id === d.vehicleId);
      const discRatio =
        d.exShowroomPrice > 0 ? Math.min(1, (d.discountRequested / d.exShowroomPrice) * 10) : 0.2;
      samples.push({
        id: d.id,
        label: d.dealName,
        subtitle: `${veh?.name ?? 'Vehicle'} · ${d.stage}`,
        actualWon: d.stage === 'Closed Lost' ? 0 : 1,
        hasTestDrive: tdExists ? 1 : 0,
        fastTimeline:
          linkedLead?.purchaseTimeline === 'within 30 days'
            ? 1
            : linkedLead?.purchaseTimeline === '1-3 months'
              ? 0.5
              : 0.2,
        hasExchange: d.exchangeBonus > 0 || linkedLead?.exchangeVehicle ? 1 : 0,
        hasFinance: d.financeRequired ? 1 : 0,
        discountRatio: discRatio,
        highBudgetFit: d.finalValue >= 1000000 ? 0.9 : 0.6,
      });
    });

  // Supplement with Qualified / Lost leads that don't already have a closed deal
  leads
    .filter((l) => (l.status === 'Qualified' || l.status === 'Lost') && !deals.some((d) => d.leadId === l.id))
    .forEach((l) => {
      const tdDone = testDrives.some((td) => td.leadId === l.id && td.status === 'Completed');
      samples.push({
        id: l.id,
        label: `${l.firstName} ${l.lastName}`,
        subtitle: `Lead · ${l.status}`,
        actualWon: l.status === 'Qualified' ? 1 : 0,
        hasTestDrive: tdDone || l.status === 'Test Drive Booked' ? 1 : 0,
        fastTimeline:
          l.purchaseTimeline === 'within 30 days' ? 1 : l.purchaseTimeline === '1-3 months' ? 0.5 : 0,
        hasExchange: l.exchangeVehicle ? 1 : 0,
        hasFinance: l.financeNeeded ? 1 : 0,
        discountRatio: l.status === 'Lost' ? 0.55 : 0.2,
        highBudgetFit: l.budgetRange.includes('12L') || l.budgetRange.includes('16L') ? 0.9 : 0.55,
      });
    });

  return samples;
}

const FEATURE_META: Array<{ key: keyof Pick<
  ClassifierRecordFeature,
  'hasTestDrive' | 'fastTimeline' | 'hasExchange' | 'hasFinance' | 'discountRatio' | 'highBudgetFit'
>; label: string }> = [
  { key: 'hasTestDrive', label: 'Test Drive Completed' },
  { key: 'fastTimeline', label: '30-Day Purchase Urgency' },
  { key: 'hasExchange', label: 'Trade-In / Exchange Vehicle' },
  { key: 'hasFinance', label: 'Pre-Qualified Auto Finance' },
  { key: 'discountRatio', label: 'Heavy Discount Sensitivity' },
  { key: 'highBudgetFit', label: 'Segment Budget Alignment' },
];

export function trainLogisticClassifier(
  rawSamples: Array<{
    id: string;
    label: string;
    subtitle: string;
    actualWon: number;
    hasTestDrive: number;
    fastTimeline: number;
    hasExchange: number;
    hasFinance: number;
    discountRatio: number;
    highBudgetFit: number;
  }>
): LogisticModelSummary {
  const n = rawSamples.length;
  if (n === 0) {
    return {
      records: [],
      weights: FEATURE_META.map((f) => ({
        feature: f.key,
        label: f.label,
        weight: 0,
        absWeight: 0,
        direction: 'Positive',
      })),
      bias: 0,
      rocCurve: [
        { threshold: 1, fpr: 0, tpr: 0 },
        { threshold: 0, fpr: 1, tpr: 1 },
      ],
      auc: 0.5,
      trainingEpochs: 0,
    };
  }

  const w = [0.4, 0.3, 0.1, 0.1, -0.2, 0.2];
  let bias = -0.3;
  const lr = 0.28;
  const reg = 0.015;
  const epochs = 240;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = [0, 0, 0, 0, 0, 0];
    let gradB = 0;

    for (let i = 0; i < n; i++) {
      const s = rawSamples[i];
      const x = [
        s.hasTestDrive,
        s.fastTimeline,
        s.hasExchange,
        s.hasFinance,
        s.discountRatio,
        s.highBudgetFit,
      ];
      const z = bias + x.reduce((sum, xi, idx) => sum + xi * w[idx], 0);
      const pred = sigmoid(z);
      const err = pred - s.actualWon;
      gradB += err;
      for (let j = 0; j < w.length; j++) {
        gradW[j] += err * x[j];
      }
    }

    bias -= (lr * gradB) / n;
    for (let j = 0; j < w.length; j++) {
      w[j] -= lr * (gradW[j] / n + reg * w[j]);
    }
  }

  const scored: ClassifierRecordFeature[] = rawSamples.map((s) => {
    const x = [
      s.hasTestDrive,
      s.fastTimeline,
      s.hasExchange,
      s.hasFinance,
      s.discountRatio,
      s.highBudgetFit,
    ];
    const z = bias + x.reduce((sum, xi, idx) => sum + xi * w[idx], 0);
    return {
      ...s,
      predictedProb: Number(sigmoid(z).toFixed(3)),
    };
  });

  // Compute ROC Curve across thresholds 1.0 down to 0.0
  const totalPos = scored.filter((r) => r.actualWon === 1).length;
  const totalNeg = scored.filter((r) => r.actualWon === 0).length;
  const rocCurve: RocPoint[] = [];

  for (let step = 20; step >= 0; step--) {
    const t = Number((step / 20).toFixed(2));
    let tp = 0;
    let fp = 0;
    scored.forEach((r) => {
      const predPos = r.predictedProb >= t;
      if (predPos && r.actualWon === 1) tp += 1;
      if (predPos && r.actualWon === 0) fp += 1;
    });
    const tpr = totalPos > 0 ? Number((tp / totalPos).toFixed(3)) : 0;
    const fpr = totalNeg > 0 ? Number((fp / totalNeg).toFixed(3)) : 0;
    rocCurve.push({ threshold: t, fpr, tpr });
  }

  // Trapezoidal AUC
  const sortedRoc = [...rocCurve].sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);
  let auc = 0;
  for (let i = 1; i < sortedRoc.length; i++) {
    const dx = sortedRoc[i].fpr - sortedRoc[i - 1].fpr;
    const avgY = (sortedRoc[i].tpr + sortedRoc[i - 1].tpr) / 2;
    auc += dx * avgY;
  }

  const weights: FeatureWeight[] = FEATURE_META.map((meta, idx): FeatureWeight => ({
    feature: meta.key,
    label: meta.label,
    weight: Number(w[idx].toFixed(3)),
    absWeight: Number(Math.abs(w[idx]).toFixed(3)),
    direction: w[idx] >= 0 ? 'Positive' : 'Negative',
  })).sort((a, b) => b.absWeight - a.absWeight);

  return {
    records: scored,
    weights,
    bias: Number(bias.toFixed(3)),
    rocCurve: sortedRoc,
    auc: Number(Math.max(0.5, Math.min(0.99, auc)).toFixed(3)),
    trainingEpochs: epochs,
  };
}

export function evaluateConfusionMatrix(
  records: ClassifierRecordFeature[],
  threshold: number
): ConfusionMatrixResult {
  const tpRecords: ClassifierRecordFeature[] = [];
  const fpRecords: ClassifierRecordFeature[] = [];
  const fnRecords: ClassifierRecordFeature[] = [];
  const tnRecords: ClassifierRecordFeature[] = [];

  records.forEach((r) => {
    const predPos = r.predictedProb >= threshold;
    if (predPos && r.actualWon === 1) tpRecords.push(r);
    else if (predPos && r.actualWon === 0) fpRecords.push(r);
    else if (!predPos && r.actualWon === 1) fnRecords.push(r);
    else tnRecords.push(r);
  });

  const tp = tpRecords.length;
  const fp = fpRecords.length;
  const fn = fnRecords.length;
  const tn = tnRecords.length;
  const total = records.length;

  const accuracy = total > 0 ? Math.round(((tp + tn) / total) * 100) : 0;
  const precision = tp + fp > 0 ? Math.round((tp / (tp + fp)) * 100) : 0;
  const recall = tp + fn > 0 ? Math.round((tp / (tp + fn)) * 100) : 0;
  const specificity = tn + fp > 0 ? Math.round((tn / (tn + fp)) * 100) : 0;
  const f1Score =
    precision + recall > 0 ? Math.round((2 * precision * recall) / (precision + recall)) : 0;

  return {
    threshold,
    tp,
    fp,
    fn,
    tn,
    total,
    accuracy,
    precision,
    recall,
    specificity,
    f1Score,
    tpRecords,
    fpRecords,
    fnRecords,
    tnRecords,
  };
}

export function predictBuyerProbability(
  model: LogisticModelSummary,
  features: {
    hasTestDrive: number;
    fastTimeline: number;
    hasExchange: number;
    hasFinance: number;
    discountRatio: number;
    highBudgetFit: number;
  }
): {
  probabilityPct: number;
  tier: 'Hot Commit' | 'Likely Close' | 'Needs Nurturing' | 'At Risk';
  contributions: Array<{ label: string; impact: number }>;
} {
  if (model.records.length === 0) {
    // Baseline fallback weights if zero training samples
    const heuristic =
      -0.35 +
      features.hasTestDrive * 1.45 +
      features.fastTimeline * 1.05 +
      features.hasExchange * 0.5 +
      features.hasFinance * 0.45 -
      features.discountRatio * 0.9 +
      features.highBudgetFit * 0.7;
    const pct = Math.round(sigmoid(heuristic) * 100);
    return {
      probabilityPct: pct,
      tier:
        pct >= 75
          ? 'Hot Commit'
          : pct >= 55
            ? 'Likely Close'
            : pct >= 35
              ? 'Needs Nurturing'
              : 'At Risk',
      contributions: [
        { label: 'Test Drive Completed', impact: Number((features.hasTestDrive * 1.45).toFixed(2)) },
        { label: '30-Day Purchase Urgency', impact: Number((features.fastTimeline * 1.05).toFixed(2)) },
        { label: 'Segment Budget Alignment', impact: Number((features.highBudgetFit * 0.7).toFixed(2)) },
        { label: 'Heavy Discount Sensitivity', impact: Number((-features.discountRatio * 0.9).toFixed(2)) },
      ],
    };
  }

  let z = model.bias;
  const contributions = model.weights.map((fw) => {
    const val = features[fw.feature as keyof typeof features] ?? 0;
    const impact = Number((fw.weight * val).toFixed(2));
    z += impact;
    return { label: fw.label, impact };
  });

  const pct = Math.round(sigmoid(z) * 100);
  const tier =
    pct >= 75
      ? 'Hot Commit'
      : pct >= 55
        ? 'Likely Close'
        : pct >= 35
          ? 'Needs Nurturing'
          : 'At Risk';

  return {
    probabilityPct: pct,
    tier,
    contributions: contributions.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
  };
}
