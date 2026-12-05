import React, { useMemo, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  GitCompare,
  Sliders,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../context/CRMContext';
import {
  getPredictiveStrategyWithAI,
  type PredictiveAIStrategy,
} from '../services/aiClient';
import { formatCompactINR, formatINR } from '../utils/formatters';
import {
  buildMonthlyLiveSeries,
  buildScenarioForecastSeries,
  evaluateConfusionMatrix,
  extractLiveClassificationSamples,
  getCalibrationBenchmarkData,
  predictBuyerProbability,
  trainLogisticClassifier,
  trainRegressionForecaster,
  type ClassifierRecordFeature,
  type WhatIfForecastInputs,
} from '../utils/mlEngine';

type MLTab = 'regression' | 'confusion' | 'simulator';
type MatrixQuadrant = 'tp' | 'fp' | 'fn' | 'tn';

export const PredictiveAnalyticsView: React.FC = () => {
  const { leads, testDrives, deals, vehicles, openNavToLeads } = (() => {
    const crm = useCRM();
    return {
      leads: crm.leads,
      testDrives: crm.testDrives,
      deals: crm.deals,
      vehicles: crm.vehicles,
      openNavToLeads: () => crm.setActiveNav('leads'),
    };
  })();

  const liveMonthlySeries = useMemo(
    () => buildMonthlyLiveSeries(leads, testDrives, deals),
    [leads, testDrives, deals]
  );
  const liveClassSamples = useMemo(
    () => extractLiveClassificationSamples(leads, deals, testDrives, vehicles),
    [leads, deals, testDrives, vehicles]
  );

  const hasEnoughLiveRegression = liveMonthlySeries.length >= 2;
  const hasEnoughLiveClassifier =
    liveClassSamples.filter((s) => s.actualWon === 1).length >= 1 &&
    liveClassSamples.filter((s) => s.actualWon === 0).length >= 1 &&
    liveClassSamples.length >= 4;

  const [datasetMode, setDatasetMode] = useState<'auto' | 'live' | 'benchmark'>('auto');
  const [activeTab, setActiveTab] = useState<MLTab>('regression');

  const benchmark = useMemo(() => getCalibrationBenchmarkData(), []);

  const usingLiveRegression =
    datasetMode === 'live' || (datasetMode === 'auto' && hasEnoughLiveRegression);
  const usingLiveClassifier =
    datasetMode === 'live' || (datasetMode === 'auto' && hasEnoughLiveClassifier);

  const activeMonthlySeries = usingLiveRegression
    ? liveMonthlySeries
    : benchmark.monthlySeries;
  const activeClassSamples = usingLiveClassifier
    ? liveClassSamples
    : benchmark.classificationSamples;

  const regression = useMemo(
    () => trainRegressionForecaster(activeMonthlySeries, vehicles),
    [activeMonthlySeries, vehicles]
  );

  const [whatIf, setWhatIf] = useState<WhatIfForecastInputs>({
    monthlyLeads: 45,
    tdConversionPct: 55,
    avgDiscountPct: 2.5,
    evMixPct: 20,
  });

  const scenario = useMemo(
    () => buildScenarioForecastSeries(regression, whatIf),
    [regression, whatIf]
  );

  const logisticModel = useMemo(
    () => trainLogisticClassifier(activeClassSamples),
    [activeClassSamples]
  );

  const [threshold, setThreshold] = useState(0.5);
  const confusion = useMemo(
    () => evaluateConfusionMatrix(logisticModel.records, threshold),
    [logisticModel.records, threshold]
  );

  const [selectedQuadrant, setSelectedQuadrant] = useState<MatrixQuadrant>('tp');

  // Simulator controls
  const [simHasTd, setSimHasTd] = useState(true);
  const [simFastTimeline, setSimFastTimeline] = useState<'30d' | '1-3m' | 'later'>('30d');
  const [simExchange, setSimExchange] = useState(true);
  const [simFinance, setSimFinance] = useState(true);
  const [simDiscountPct, setSimDiscountPct] = useState(2);
  const [simVehicleId, setSimVehicleId] = useState(vehicles[3]?.id ?? vehicles[0]?.id ?? '');

  const simVehicle = vehicles.find((v) => v.id === simVehicleId) ?? vehicles[0];
  const simResult = useMemo(() => {
    const timelineVal = simFastTimeline === '30d' ? 1 : simFastTimeline === '1-3m' ? 0.5 : 0;
    const budgetFit = simVehicle && simVehicle.exShowroomPrice >= 1000000 ? 0.92 : 0.7;
    return predictBuyerProbability(logisticModel, {
      hasTestDrive: simHasTd ? 1 : 0,
      fastTimeline: timelineVal,
      hasExchange: simExchange ? 1 : 0,
      hasFinance: simFinance ? 1 : 0,
      discountRatio: Math.min(1, simDiscountPct / 10),
      highBudgetFit: budgetFit,
    });
  }, [logisticModel, simDiscountPct, simExchange, simFastTimeline, simFinance, simHasTd, simVehicle]);

  // AI Predictive Strategy state
  const [aiStrategy, setAiStrategy] = useState<PredictiveAIStrategy | null>(null);
  const [strategyLoading, setStrategyLoading] = useState(false);
  const [strategyError, setStrategyError] = useState('');

  const handleGenerateStrategy = async () => {
    setStrategyLoading(true);
    setStrategyError('');
    try {
      const strategy = await getPredictiveStrategyWithAI({
        regressionSummary: {
          mode: usingLiveRegression ? 'Live CRM' : 'Calibration Benchmark',
          rSquared: regression.rSquared,
          adjustedRSquared: regression.adjustedRSquared,
          slopeRevenuePerTestDrive: regression.slopeRevenuePerTD,
          rmseRevenue: regression.rmseRevenue,
          sampleMonths: regression.sampleCount,
        },
        confusionSummary: {
          threshold: confusion.threshold,
          tp: confusion.tp,
          fp: confusion.fp,
          fn: confusion.fn,
          tn: confusion.tn,
          accuracyPct: confusion.accuracy,
          precisionPct: confusion.precision,
          recallPct: confusion.recall,
          f1ScorePct: confusion.f1Score,
          rocAuc: logisticModel.auc,
        },
        scenarioForecast: {
          ...whatIf,
          monthlyProjectedUnits: scenario.monthlyProjectedUnits,
          monthlyProjectedRevenue: scenario.monthlyProjectedRevenue,
          nextQuarterUnits: scenario.nextQuarterUnits,
          nextQuarterRevenue: scenario.nextQuarterRevenue,
        },
        topFeatures: logisticModel.weights.map((w) => ({
          feature: w.label,
          weight: w.weight,
          direction: w.direction,
        })),
      });
      setAiStrategy(strategy);
    } catch (err) {
      setStrategyError(
        err instanceof Error ? err.message : 'Could not generate predictive strategy.'
      );
    } finally {
      setStrategyLoading(false);
    }
  };

  const quadrantList: ClassifierRecordFeature[] =
    selectedQuadrant === 'tp'
      ? confusion.tpRecords
      : selectedQuadrant === 'fp'
        ? confusion.fpRecords
        : selectedQuadrant === 'fn'
          ? confusion.fnRecords
          : confusion.tnRecords;

  const quadrantTitle =
    selectedQuadrant === 'tp'
      ? 'True Positives (Predicted Won · Actually Won)'
      : selectedQuadrant === 'fp'
        ? 'False Positives (Predicted Won · Actually Lost)'
        : selectedQuadrant === 'fn'
          ? 'False Negatives (Predicted Lost · Actually Won)'
          : 'True Negatives (Predicted Lost · Actually Lost)';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Predictive ML &amp; Sales Forecasting Studio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            OLS Linear Regression, Logistic Conversion Classifier, Live Confusion Matrix, ROC-AUC &amp; Strategy Engine
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-blue-100 p-1">
            {(
              [
                ['auto', 'Auto Source'],
                ['live', `Live CRM (${deals.length} deals)`],
                ['benchmark', 'Calibration Benchmark'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDatasetMode(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  datasetMode === mode
                    ? 'bg-[#0B5FFF] text-white'
                    : 'text-slate-600 hover:bg-[#F4F8FF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={strategyLoading}
            onClick={() => {
              setActiveTab('simulator');
              void handleGenerateStrategy();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-semibold hover:bg-[#0B5FFF] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {strategyLoading ? 'Building Strategy...' : 'AI Predictive Strategy'}
          </button>
        </div>
      </div>

      {/* Training Source Callout when Live Workspace is still sparse */}
      {(!usingLiveRegression || !usingLiveClassifier) && (
        <div className="bg-white rounded-2xl border border-blue-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#0A2540]">
            <span className="font-semibold text-[#0B5FFF]">Calibration Benchmark Active: </span>
            Your live CRM workspace currently has {leads.length} lead(s) and {deals.length} deal(s). In-memory benchmark samples power the regression and confusion matrix preview until you log 4+ closed deals, without adding any dummy records to your database.
          </div>
          <button
            type="button"
            onClick={openNavToLeads}
            className="px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Add Real Leads
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white rounded-2xl border border-blue-100 p-1.5 flex flex-wrap gap-1">
        {(
          [
            ['regression', 'Linear Regression & Sales Forecast', TrendingUp],
            ['confusion', 'Confusion Matrix & ROC Classifier', GitCompare],
            ['simulator', 'Buyer Win Simulator & Strategy', BrainCircuit],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === id
                ? 'bg-[#0B5FFF] text-white'
                : 'text-slate-600 hover:bg-[#F4F8FF]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: LINEAR REGRESSION & FORECAST */}
      {activeTab === 'regression' && (
        <div className="space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="text-xs font-medium text-slate-500">OLS Fit (R² / Adj R²)</div>
              <div className="mt-1.5 text-2xl font-bold text-[#0B5FFF] font-mono-num">
                {(regression.rSquared * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono-num">
                Adj R² {(regression.adjustedRSquared * 100).toFixed(1)}% · r = {regression.correlationR}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="text-xs font-medium text-slate-500">Regression Error (RMSE)</div>
              <div className="mt-1.5 text-2xl font-bold text-[#0A2540] font-mono-num">
                {formatINR(regression.rmseRevenue)}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono-num">
                MAE: {formatINR(regression.maeRevenue)} across {regression.sampleCount} periods
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="text-xs font-medium text-slate-500">Predicted Monthly Revenue</div>
              <div className="mt-1.5 text-2xl font-bold text-[#0A2540] font-mono-num">
                {formatINR(scenario.monthlyProjectedRevenue)}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono-num">
                Est. {scenario.monthlyProjectedUnits} vehicle deliveries / mo
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="text-xs font-medium text-slate-500">90-Day Sales Forecast</div>
              <div className="mt-1.5 text-2xl font-bold text-[#0B5FFF] font-mono-num">
                {formatINR(scenario.nextQuarterRevenue)}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono-num">
                {scenario.nextQuarterUnits} projected units (Q+1)
              </div>
            </div>
          </div>

          {/* Interactive What-If Sliders */}
          <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#0B5FFF]" />
                <h2 className="text-sm font-bold text-[#0A2540]">
                  Interactive Forecast Simulator (What-If Regression Inputs)
                </h2>
              </div>
              <div className="text-xs font-mono-num text-slate-500">
                Revenue Formula: ŷ = {formatCompactINR(regression.interceptRevenue)} +{' '}
                {formatCompactINR(regression.slopeRevenuePerTD)} × (Test Drives)
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="flex justify-between text-xs font-semibold text-[#0A2540] mb-2">
                  <span>Monthly New Leads</span>
                  <span className="font-mono-num text-[#0B5FFF]">{whatIf.monthlyLeads}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={140}
                  step={1}
                  value={whatIf.monthlyLeads}
                  onChange={(e) =>
                    setWhatIf((p) => ({ ...p, monthlyLeads: Number(e.target.value) }))
                  }
                  className="w-full accent-[#0B5FFF] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="flex justify-between text-xs font-semibold text-[#0A2540] mb-2">
                  <span>Test Drive Rate</span>
                  <span className="font-mono-num text-[#0B5FFF]">{whatIf.tdConversionPct}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={90}
                  step={1}
                  value={whatIf.tdConversionPct}
                  onChange={(e) =>
                    setWhatIf((p) => ({ ...p, tdConversionPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#0B5FFF] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="flex justify-between text-xs font-semibold text-[#0A2540] mb-2">
                  <span>Avg Discount Offer</span>
                  <span className="font-mono-num text-[#0B5FFF]">
                    {whatIf.avgDiscountPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={whatIf.avgDiscountPct}
                  onChange={(e) =>
                    setWhatIf((p) => ({ ...p, avgDiscountPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#0B5FFF] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                <div className="flex justify-between text-xs font-semibold text-[#0A2540] mb-2">
                  <span>EV / Top-Trim Mix</span>
                  <span className="font-mono-num text-[#0B5FFF]">{whatIf.evMixPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={65}
                  step={5}
                  value={whatIf.evMixPct}
                  onChange={(e) =>
                    setWhatIf((p) => ({ ...p, evMixPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#0B5FFF] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Two Interactive Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Historical vs 3-Month Predicted Forecast */}
            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  Monthly Sales Trajectory &amp; 3-Month Forecast
                </h3>
                <p className="text-xs text-slate-500">
                  Actual booked revenue vs OLS regression fit and simulated Q+1 forecast
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={scenario.combinedSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v) => formatCompactINR(Number(v))}
                    />
                    <Tooltip formatter={(val) => formatINR(Number(val))} />
                    <Bar
                      dataKey="actualRevenue"
                      name="Actual Revenue"
                      fill="#0A2540"
                      radius={[5, 5, 0, 0]}
                    />
                    <Line
                      type="monotone"
                      dataKey="predictedRevenue"
                      name="Regression / Forecast"
                      stroke="#0B5FFF"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#0B5FFF' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Scatter Plot + OLS Fit Line */}
            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  OLS Regression Fit: Test Drives vs Revenue
                </h3>
                <p className="text-xs text-slate-500">
                  Observed showroom periods (dots) plotted against linear least-squares fit
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={regression.scatterPoints}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                    <XAxis
                      dataKey="testDrives"
                      type="number"
                      name="Test Drives"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{
                        value: 'Monthly Test Drives',
                        position: 'insideBottom',
                        offset: -2,
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v) => formatCompactINR(Number(v))}
                    />
                    <Tooltip
                      formatter={(val, name) => [
                        formatINR(Number(val)),
                        String(name),
                      ]}
                    />
                    <Scatter
                      dataKey="actualRevenue"
                      name="Observed Revenue"
                      fill="#0A2540"
                    />
                    <Line
                      type="linear"
                      dataKey="fittedRevenue"
                      name="OLS Fit Line"
                      stroke="#0B5FFF"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONFUSION MATRIX & ROC CLASSIFIER */}
      {activeTab === 'confusion' && (
        <div className="space-y-5">
          {/* Threshold Slider & Evaluation Metrics */}
          <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-[#0A2540]">
                  Logistic Regression Classifier &amp; Interactive Decision Threshold
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Trained over {logisticModel.trainingEpochs} gradient-descent epochs on{' '}
                  {confusion.total} deal/lead outcomes · ROC-AUC = {logisticModel.auc}
                </p>
              </div>
              <div className="flex items-center gap-3 bg-[#F4F8FF] px-4 py-2.5 rounded-xl border border-blue-100">
                <span className="text-xs font-semibold text-[#0A2540] whitespace-nowrap">
                  Probability Cutoff (τ):
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={0.85}
                  step={0.05}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-32 accent-[#0B5FFF] cursor-pointer"
                />
                <span className="font-mono-num text-sm font-bold text-[#0B5FFF] w-12 text-right">
                  {Math.round(threshold * 100)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                ['Accuracy', `${confusion.accuracy}%`, 'Overall correct'],
                ['Precision', `${confusion.precision}%`, 'TP / (TP + FP)'],
                ['Recall (TPR)', `${confusion.recall}%`, 'TP / (TP + FN)'],
                ['Specificity', `${confusion.specificity}%`, 'TN / (TN + FP)'],
                ['F1-Score', `${confusion.f1Score}%`, 'Harmonic mean'],
                ['ROC-AUC', `${logisticModel.auc}`, 'Separability'],
              ].map(([label, val, sub]) => (
                <div key={label} className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                  <div className="text-[11px] font-medium text-slate-500">{label}</div>
                  <div className="text-xl font-bold text-[#0A2540] font-mono-num mt-0.5">
                    {val}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 2x2 Confusion Matrix + Quadrant Drilldown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 p-5">
              <div className="mb-4">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  2×2 Confusion Matrix (Click any cell to inspect records)
                </h3>
                <p className="text-xs text-slate-500">
                  Rows = Actual Outcome · Columns = Model Prediction at ≥{' '}
                  {Math.round(threshold * 100)}%
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div />
                <div className="py-2 font-semibold text-[#0A2540] bg-[#F4F8FF] rounded-lg">
                  Predicted: WON
                </div>
                <div className="py-2 font-semibold text-[#0A2540] bg-[#F4F8FF] rounded-lg">
                  Predicted: LOST
                </div>

                <div className="flex items-center justify-center font-semibold text-[#0A2540] bg-[#F4F8FF] rounded-lg px-2">
                  Actual: WON
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQuadrant('tp')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedQuadrant === 'tp'
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">True Positive (TP)</div>
                  <div className="text-2xl font-bold font-mono-num mt-1">{confusion.tp}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">Hits</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedQuadrant('fn')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedQuadrant === 'fn'
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">False Negative (FN)</div>
                  <div className="text-2xl font-bold font-mono-num mt-1">{confusion.fn}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">Missed wins</div>
                </button>

                <div className="flex items-center justify-center font-semibold text-[#0A2540] bg-[#F4F8FF] rounded-lg px-2">
                  Actual: LOST
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQuadrant('fp')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedQuadrant === 'fp'
                      ? 'bg-red-600 text-white border-red-700 shadow-sm'
                      : 'bg-red-50 text-red-900 border-red-200 hover:bg-red-100'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">False Positive (FP)</div>
                  <div className="text-2xl font-bold font-mono-num mt-1">{confusion.fp}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">False alarms</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedQuadrant('tn')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedQuadrant === 'tn'
                      ? 'bg-[#0B5FFF] text-white border-[#0B5FFF] shadow-sm'
                      : 'bg-[#E8F1FF] text-[#0A2540] border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">True Negative (TN)</div>
                  <div className="text-2xl font-bold font-mono-num mt-1">{confusion.tn}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">Correct rejections</div>
                </button>
              </div>
            </div>

            {/* Drilldown List */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 p-5 flex flex-col">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#0A2540]">{quadrantTitle}</h3>
                <p className="text-xs text-slate-500">
                  {quadrantList.length} record(s) classified into this quadrant
                </p>
              </div>
              <div className="flex-1 max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {quadrantList.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No records fall into this quadrant at the current threshold.
                  </div>
                ) : (
                  quadrantList.map((rec) => (
                    <div
                      key={rec.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0A2540] truncate">{rec.label}</div>
                        <div className="text-[11px] text-slate-500 truncate">{rec.subtitle}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num font-bold text-[#0B5FFF]">
                          {Math.round(rec.predictedProb * 100)}% prob
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Actual: {rec.actualWon === 1 ? 'Won' : 'Lost'}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* ROC Curve & Feature Importance Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  ROC Curve (AUC = {logisticModel.auc})
                </h3>
                <p className="text-xs text-slate-500">
                  True Positive Rate vs False Positive Rate across all probability cutoffs
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={logisticModel.rocCurve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                    <XAxis
                      dataKey="fpr"
                      type="number"
                      domain={[0, 1]}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      label={{
                        value: 'False Positive Rate (FPR)',
                        position: 'insideBottom',
                        offset: -2,
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <YAxis
                      domain={[0, 1]}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip
                      formatter={(val, name) => [Number(val).toFixed(2), String(name)]}
                    />
                    <ReferenceLine
                      segment={[
                        { x: 0, y: 0 },
                        { x: 1, y: 1 },
                      ]}
                      stroke="#94A3B8"
                      strokeDasharray="4 4"
                    />
                    <Area
                      type="monotone"
                      dataKey="tpr"
                      name="True Positive Rate"
                      stroke="#0B5FFF"
                      fill="#E8F1FF"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-blue-100 p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  Logistic Feature Impact Weights
                </h3>
                <p className="text-xs text-slate-500">
                  Positive weights boost conversion; negative weights indicate friction/churn drivers
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={logisticModel.weights}
                    layout="vertical"
                    margin={{ left: 20, right: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={145}
                      tick={{ fontSize: 11, fill: '#0A2540' }}
                    />
                    <Tooltip />
                    <ReferenceLine x={0} stroke="#0A2540" />
                    <Bar dataKey="weight" name="Logistic Weight" radius={[4, 4, 4, 4]}>
                      {logisticModel.weights.map((fw, idx) => (
                        <Cell
                          key={idx}
                          fill={fw.weight >= 0 ? '#0B5FFF' : '#DC2626'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEAL WIN SIMULATOR & PREDICTIVE STRATEGY */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Buyer Scenario Predictor */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-blue-100 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-bold text-[#0A2540]">
                Single-Buyer Deal Win Predictor
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Showroom Vehicle</label>
                <select
                  value={simVehicleId}
                  onChange={(e) => setSimVehicleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-[#F4F8FF] text-[#0A2540] font-medium"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({formatINR(v.exShowroomPrice)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Purchase Timeline</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['30d', 'Within 30d'],
                      ['1-3m', '1–3 Months'],
                      ['later', 'Later'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSimFastTimeline(val)}
                      className={`py-2 rounded-lg font-semibold cursor-pointer ${
                        simFastTimeline === val
                          ? 'bg-[#0B5FFF] text-white'
                          : 'bg-[#F4F8FF] text-[#0A2540]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="flex items-center gap-1.5 p-2.5 rounded-lg bg-[#F4F8FF] border border-blue-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simHasTd}
                    onChange={(e) => setSimHasTd(e.target.checked)}
                  />
                  <span className="font-medium text-[#0A2540]">Test Drive</span>
                </label>
                <label className="flex items-center gap-1.5 p-2.5 rounded-lg bg-[#F4F8FF] border border-blue-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simExchange}
                    onChange={(e) => setSimExchange(e.target.checked)}
                  />
                  <span className="font-medium text-[#0A2540]">Exchange</span>
                </label>
                <label className="flex items-center gap-1.5 p-2.5 rounded-lg bg-[#F4F8FF] border border-blue-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simFinance}
                    onChange={(e) => setSimFinance(e.target.checked)}
                  />
                  <span className="font-medium text-[#0A2540]">Finance</span>
                </label>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-600 mb-1">
                  <span>Discount Demanded (%)</span>
                  <span className="font-mono-num text-[#0B5FFF]">{simDiscountPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={simDiscountPct}
                  onChange={(e) => setSimDiscountPct(Number(e.target.value))}
                  className="w-full accent-[#0B5FFF] cursor-pointer"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Predicted Conversion Score
                  </div>
                  <div className="text-3xl font-bold text-[#0B5FFF] font-mono-num mt-0.5">
                    {simResult.probabilityPct}%
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    simResult.tier === 'Hot Commit'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : simResult.tier === 'Likely Close'
                        ? 'bg-[#E8F1FF] text-[#0B5FFF] border border-blue-200'
                        : simResult.tier === 'Needs Nurturing'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {simResult.tier}
                </span>
              </div>

              <div className="text-xs text-slate-600 font-mono-num">
                Expected Revenue Contribution:{' '}
                <span className="font-bold text-[#0A2540]">
                  {formatINR(
                    Math.round(
                      (simVehicle?.exShowroomPrice ?? 1000000) *
                        (1 - simDiscountPct / 100) *
                        (simResult.probabilityPct / 100)
                    )
                  )}
                </span>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-blue-100">
                {simResult.contributions.slice(0, 4).map((c) => (
                  <div key={c.label} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600">{c.label}</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        c.impact >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {c.impact >= 0 ? `+${c.impact}` : c.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Predictive Sales Strategy Playbook */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-blue-100 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#0B5FFF]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0A2540]">
                    AI Predictive Sales Strategy Playbook
                  </h2>
                  <p className="text-xs text-slate-500">
                    Synthesizes your OLS regression slope, confusion matrix error profile, and What-If forecast
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={strategyLoading}
                onClick={() => void handleGenerateStrategy()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {strategyLoading
                  ? 'Synthesizing...'
                  : aiStrategy
                    ? 'Regenerate Strategy'
                    : 'Generate Strategy'}
              </button>
            </div>

            {strategyError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {strategyError}
              </div>
            )}

            {!aiStrategy ? (
              <div className="p-8 rounded-xl bg-[#F4F8FF] border border-blue-100 text-center space-y-2">
                <BrainCircuit className="w-8 h-8 text-[#0B5FFF] mx-auto" />
                <div className="text-sm font-semibold text-[#0A2540]">
                  Ready to compute your 30 / 60 / 90-day predictive sales strategy
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Click Generate Strategy to turn your regression R² ({(regression.rSquared * 100).toFixed(0)}%), confusion matrix F1 ({confusion.f1Score}%), and forecast sliders into a concrete showroom execution plan.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#E8F1FF]/60 border border-blue-200">
                  <div className="text-sm font-bold text-[#0A2540]">
                    {aiStrategy.strategyHeadline}
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{aiStrategy.projectedLiftSummary}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Priority Target Segment
                    </div>
                    <div className="font-semibold text-[#0A2540] mt-1">
                      {aiStrategy.prioritySegment}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Discount &amp; Margin Guardrail
                    </div>
                    <div className="font-semibold text-[#0A2540] mt-1">
                      {aiStrategy.discountGuardrail}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {aiStrategy.actionPlays.map((play, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-100 bg-white flex items-start gap-3"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0B5FFF] shrink-0 mt-0.5" />
                      <div className="text-xs space-y-0.5">
                        <div className="font-bold text-[#0A2540]">
                          {play.horizon} — {play.action}
                        </div>
                        <div className="text-slate-500">Expected Impact: {play.expectedImpact}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
