import { auth } from '../firebase';

async function authFetch<T>(url: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google before using DriveIQ AI features.');
  }

  const idToken = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body),
  });

  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || `AI request failed (${res.status})`);
  }
  return payload;
}

export interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function askAICopilot(
  messages: CopilotMessage[],
  crmContext: Record<string, unknown>
): Promise<string> {
  const data = await authFetch<{ reply: string }>('/api/ai/copilot', {
    messages,
    crmContext,
  });
  return data.reply;
}

export interface ParsedLeadFields {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  city?: string;
  source?: string;
  interestedModelId?: string;
  budgetRange?: string;
  fuelPreference?: string;
  purchaseTimeline?: string;
  exchangeVehicle?: boolean;
  financeNeeded?: boolean;
  notes?: string;
}

export async function parseLeadWithAI(
  rawText: string,
  availableModels: Array<{ id: string; name: string; fuelType: string; exShowroomPrice: number }>
): Promise<ParsedLeadFields> {
  const data = await authFetch<{ extracted: ParsedLeadFields }>('/api/ai/parse-lead', {
    rawText,
    availableModels,
  });
  return data.extracted;
}

export interface RecordAIAnalysis {
  conversionScore: number;
  priorityTier: string;
  nextBestAction: string;
  rationale: string;
  suggestedMessage: string;
}

export async function analyzeRecordWithAI(
  recordType: 'lead' | 'deal',
  record: Record<string, unknown>,
  relatedSummary: Record<string, unknown>
): Promise<RecordAIAnalysis> {
  const data = await authFetch<{ analysis: RecordAIAnalysis }>('/api/ai/analyze-record', {
    recordType,
    record,
    relatedSummary,
  });
  return data.analysis;
}

export interface ReportAIInsights {
  headline: string;
  insights: string[];
  recommendedAction: string;
}

export async function getReportInsightsWithAI(
  reportTab: string,
  metrics: unknown
): Promise<ReportAIInsights> {
  const data = await authFetch<{ insights: ReportAIInsights }>('/api/ai/report-insights', {
    reportTab,
    metrics,
  });
  return data.insights;
}

export interface PredictiveStrategyPlay {
  horizon: string;
  action: string;
  expectedImpact: string;
}

export interface PredictiveAIStrategy {
  strategyHeadline: string;
  projectedLiftSummary: string;
  discountGuardrail: string;
  prioritySegment: string;
  actionPlays: PredictiveStrategyPlay[];
}

export async function getPredictiveStrategyWithAI(payload: {
  regressionSummary: Record<string, unknown>;
  confusionSummary: Record<string, unknown>;
  scenarioForecast: Record<string, unknown>;
  topFeatures: Array<Record<string, unknown>>;
}): Promise<PredictiveAIStrategy> {
  const data = await authFetch<{ strategy: PredictiveAIStrategy }>(
    '/api/ai/predictive-strategy',
    payload
  );
  return data.strategy;
}

export interface GroundedSourceLink {
  title: string;
  uri: string;
}

export interface LiveAutoNewsResponse {
  articles: Array<{
    id: string;
    title: string;
    summary: string;
    category: 'Market & EV' | 'New Launch' | 'Policy & Finance';
    sourceName: string;
    sourceUrl?: string;
    publishedAt: string;
    impactTag: string;
  }>;
  upcomingCars: Array<{
    id: string;
    modelName: string;
    brand: string;
    bodyType: string;
    powertrain: 'Petrol' | 'CNG' | 'Diesel' | 'EV' | 'Hybrid';
    expectedLaunch: string;
    estimatedPriceRange: string;
    highlights: string;
    watchlistCount: number;
    sourceUrl?: string;
  }>;
  groundedSources: GroundedSourceLink[];
}

export async function fetchLiveAutoNewsWithAI(topic?: string): Promise<LiveAutoNewsResponse> {
  return authFetch<LiveAutoNewsResponse>('/api/ai/auto-news', { topic });
}

