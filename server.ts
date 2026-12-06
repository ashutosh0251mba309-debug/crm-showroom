import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function loadFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { apiKey?: string };
      return parsed.apiKey ?? '';
    }
  } catch {
    // Ignore read error
  }
  return '';
}

const FIREBASE_WEB_API_KEY = loadFirebaseApiKey();

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE')
  );
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config?: Record<string, unknown>;
  }
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: MODEL_NAME, delayMs: 0 },
    { model: FALLBACK_MODEL_NAME, delayMs: 900 },
    { model: FALLBACK_MODEL_NAME, delayMs: 2000 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: params.config,
      });
    } catch (err) {
      lastErr = err;
      if (!isQuotaOrRateLimitError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

async function requireVerifiedGoogleUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  if (!FIREBASE_WEB_API_KEY) {
    res.status(500).json({ error: 'Firebase configuration missing on server.' });
    return;
  }

  try {
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!verifyRes.ok) {
      res.status(401).json({ error: 'Google session expired or invalid. Please sign in again.' });
      return;
    }
    const verifyData = (await verifyRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const userRecord = verifyData.users?.[0];
    if (!userRecord || !userRecord.emailVerified) {
      res.status(403).json({ error: 'Verified Google email is required to use DriveIQ AI.' });
      return;
    }
    next();
  } catch (err) {
    console.warn('Token verification failed:', err instanceof Error ? err.message : 'Unknown error');
    res.status(502).json({ error: 'Unable to verify Google authentication session.' });
  }
}

function handleGeminiError(res: Response, err: unknown): void {
  const msg = err instanceof Error ? err.message : 'AI request failed.';
  if (msg.includes('GEMINI_API_KEY')) {
    console.warn('Gemini configuration warning: GEMINI_API_KEY is missing.');
    res.status(503).json({ error: 'Gemini API key is missing. Add GEMINI_API_KEY in Settings > Secrets.' });
    return;
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    console.warn('Gemini rate limit or quota reached (429 RESOURCE_EXHAUSTED).');
    res.status(429).json({
      error:
        'Gemini API quota limit reached. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.',
    });
    return;
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    console.warn('Gemini API authorization error (403/400).');
    res.status(403).json({ error: 'Gemini API key is invalid or unauthorized. Check Settings > Secrets.' });
    return;
  }
  console.warn('Gemini request error:', msg);
  res.status(500).json({ error: msg });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'DriveIQ CRM API' });
  });

  // 1. Showroom AI Copilot Chat
  app.post('/api/ai/copilot', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { messages, crmContext } = req.body as {
        messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
        crmContext?: Record<string, unknown>;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const lastMsg = messages[messages.length - 1]?.content?.trim() ?? '';
      if (!lastMsg) {
        res.status(400).json({ error: 'Prompt message cannot be empty.' });
        return;
      }

      const ai = getGenAIClient();
      const historyText = messages
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'User' : 'DriveIQ AI'}: ${m.content.slice(0, 1500)}`)
        .join('\n');

      const prompt = `Live CRM Snapshot (JSON):\n${JSON.stringify(crmContext ?? {}).slice(0, 12000)}\n\nConversation:\n${historyText}\n\nProvide a concise, actionable answer grounded strictly in the CRM snapshot above. Format currency in Indian Rupees like Rs. 13,80,000.`;

      const response = await generateWithRetry(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are DriveIQ AI, a practical Indian automotive showroom CRM copilot. Help sales executives, managers, customer relations advisors, and admins prioritize leads, manage test drives, evaluate deal discounts, optimize inventory, and draft polite customer messages. Keep responses concise (under 180 words), structured with short bullets, and strictly grounded in the provided CRM data.',
        },
      });

      res.json({ reply: response.text ?? 'I could not generate a response right now.' });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. Smart Natural-Language Lead Parser
  app.post('/api/ai/parse-lead', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { rawText, availableModels } = req.body as {
        rawText?: string;
        availableModels?: Array<{ id: string; name: string; fuelType: string; exShowroomPrice: number }>;
      };

      if (!rawText || typeof rawText !== 'string' || rawText.trim().length < 5) {
        res.status(400).json({ error: 'Please paste an enquiry note or WhatsApp message to extract.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Available showroom models:\n${JSON.stringify(availableModels ?? [])}\n\nEnquiry text:\n"${rawText.slice(0, 2000)}"`,
        config: {
          systemInstruction:
            'Extract structured automotive showroom lead fields from the enquiry text. Match the closest interestedModelId from availableModels. Normalize phone to 10 digits if present. Choose budgetRange from: "Rs. 6L - 8L", "Rs. 8L - 12L", "Rs. 12L - 16L", "Rs. 16L - 20L". Choose purchaseTimeline from: "within 30 days", "1-3 months", "later". Choose source from: "Walk-in", "Website", "Phone", "Referral", "Social Media", "Auto Expo".',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              firstName: { type: Type.STRING },
              lastName: { type: Type.STRING },
              phone: { type: Type.STRING },
              email: { type: Type.STRING },
              city: { type: Type.STRING },
              source: { type: Type.STRING },
              interestedModelId: { type: Type.STRING },
              budgetRange: { type: Type.STRING },
              fuelPreference: { type: Type.STRING },
              purchaseTimeline: { type: Type.STRING },
              exchangeVehicle: { type: Type.BOOLEAN },
              financeNeeded: { type: Type.BOOLEAN },
              notes: { type: Type.STRING },
            },
            required: ['firstName', 'notes'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ extracted: parsed });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. Lead / Deal Record AI Coach & Follow-Up Generator
  app.post('/api/ai/analyze-record', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { recordType, record, relatedSummary } = req.body as {
        recordType?: string;
        record?: Record<string, unknown>;
        relatedSummary?: Record<string, unknown>;
      };

      if (!recordType || !record) {
        res.status(400).json({ error: 'Record payload is required.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Record Type: ${recordType}\nRecord Data: ${JSON.stringify(record).slice(0, 6000)}\nRelated Context: ${JSON.stringify(relatedSummary ?? {}).slice(0, 4000)}`,
        config: {
          systemInstruction:
            'You are an automotive showroom sales strategist. Analyze the Lead or Deal record and return conversion score (0-100), priorityTier (Hot, Warm, or Nurture), nextBestAction (1 concise sentence), rationale (2 short insights), and a ready-to-send polite WhatsApp/Email follow-up message tailored to Indian car buyers using Rs. formatting.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conversionScore: { type: Type.INTEGER },
              priorityTier: { type: Type.STRING },
              nextBestAction: { type: Type.STRING },
              rationale: { type: Type.STRING },
              suggestedMessage: { type: Type.STRING },
            },
            required: ['conversionScore', 'priorityTier', 'nextBestAction', 'rationale', 'suggestedMessage'],
          },
        },
      });

      const analysis = JSON.parse((response.text ?? '{}').trim());
      res.json({ analysis });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4. Reports AI Executive Insights
  app.post('/api/ai/report-insights', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { reportTab, metrics } = req.body as {
        reportTab?: string;
        metrics?: unknown;
      };

      if (!reportTab || !metrics) {
        res.status(400).json({ error: 'Report metrics are required.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Report Section: ${reportTab}\nMetrics Data: ${JSON.stringify(metrics).slice(0, 8000)}`,
        config: {
          systemInstruction:
            'Analyze these Indian car showroom analytics metrics and return 3 concise, high-impact executive insights and 1 immediate recommended action. Use Indian Rupee formatting (Rs. X,XX,XXX).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              insights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedAction: { type: Type.STRING },
            },
            required: ['headline', 'insights', 'recommendedAction'],
          },
        },
      });

      const result = JSON.parse((response.text ?? '{}').trim());
      res.json({ insights: result });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Predictive Sales Strategy Generator (ML + Regression + Confusion Matrix Advisor)
  app.post('/api/ai/predictive-strategy', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { regressionSummary, confusionSummary, scenarioForecast, topFeatures } = req.body as {
        regressionSummary?: Record<string, unknown>;
        confusionSummary?: Record<string, unknown>;
        scenarioForecast?: Record<string, unknown>;
        topFeatures?: Array<Record<string, unknown>>;
      };

      if (!regressionSummary || !confusionSummary) {
        res.status(400).json({ error: 'Predictive analytics summary is required.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Regression Metrics: ${JSON.stringify(regressionSummary)}\nConfusion Matrix Metrics: ${JSON.stringify(confusionSummary)}\nScenario Forecast: ${JSON.stringify(scenarioForecast ?? {})}\nTop Logistic Weights: ${JSON.stringify(topFeatures ?? [])}`,
        config: {
          systemInstruction:
            'You are a senior automotive retail data scientist and dealership strategist. Based strictly on the provided OLS regression fit, confusion matrix (TP/FP/FN/TN), logistic feature weights, and what-if forecast, create an actionable Indian car showroom predictive sales strategy. Format currency in Indian Rupees (Rs. X,XX,XXX).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategyHeadline: { type: Type.STRING },
              projectedLiftSummary: { type: Type.STRING },
              discountGuardrail: { type: Type.STRING },
              prioritySegment: { type: Type.STRING },
              actionPlays: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    horizon: { type: Type.STRING },
                    action: { type: Type.STRING },
                    expectedImpact: { type: Type.STRING },
                  },
                  required: ['horizon', 'action', 'expectedImpact'],
                },
              },
            },
            required: [
              'strategyHeadline',
              'projectedLiftSummary',
              'discountGuardrail',
              'prioritySegment',
              'actionPlays',
            ],
          },
        },
      });

      const strategy = JSON.parse((response.text ?? '{}').trim());
      res.json({ strategy });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 6. Live Automotive News & Upcoming Cars Radar (Google Search Grounded)
  app.post('/api/ai/auto-news', requireVerifiedGoogleUser, async (req: Request, res: Response) => {
    try {
      const { topic } = req.body as { topic?: string };
      const cleanTopic =
        typeof topic === 'string' && topic.trim().length > 0
          ? topic.trim().slice(0, 200)
          : 'latest Indian and global car launches, upcoming cars coming soon, EV updates, and auto loan / showroom market news';

      const todayStr = new Date().toISOString().slice(0, 10);
      const ai = getGenAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Today is ${todayStr}. Search the web for current automotive news and upcoming new car launches focused on: ${cleanTopic}.

Return ONLY valid JSON (no markdown fences, no commentary) matching this exact structure:
{
  "articles": [
    {
      "title": "Headline",
      "summary": "2-3 concise sentences explaining the update and what it means for car buyers or showrooms.",
      "category": "Market & EV" | "New Launch" | "Policy & Finance",
      "sourceName": "Publisher name",
      "publishedAt": "YYYY-MM-DD or Month Year",
      "impactTag": "Short 2-4 word showroom takeaway"
    }
  ],
  "upcomingCars": [
    {
      "modelName": "Car Name",
      "brand": "Brand",
      "bodyType": "SUV | Sedan | Hatchback | EV Crossover | MPV",
      "powertrain": "Petrol | Diesel | CNG | EV | Hybrid",
      "expectedLaunch": "e.g. Q1 2027 or March 2027",
      "estimatedPriceRange": "e.g. Rs. 12.5L - 18.0L",
      "highlights": "Key battery/engine, range, and standout tech in 1 sentence"
    }
  ]
}
Include 5 recent news articles and 4 upcoming cars coming soon.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = (response.text ?? '').trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      let parsed: {
        articles?: Array<Record<string, unknown>>;
        upcomingCars?: Array<Record<string, unknown>>;
      } = {};

      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]) as typeof parsed;
        } catch {
          parsed = {};
        }
      }

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundedSources = chunks
        .map((c) => {
          const web = (c as { web?: { uri?: string; title?: string } }).web;
          if (!web?.uri) return null;
          return {
            title: web.title || web.uri,
            uri: web.uri,
          };
        })
        .filter((s): s is { title: string; uri: string } => Boolean(s))
        .slice(0, 8);

      const articles = Array.isArray(parsed.articles)
        ? parsed.articles.slice(0, 8).map((a, idx) => ({
            id: `news_live_${Date.now()}_${idx}`,
            title: String(a.title ?? 'Automotive Market Update'),
            summary: String(a.summary ?? ''),
            category: (['Market & EV', 'New Launch', 'Policy & Finance'].includes(String(a.category))
              ? String(a.category)
              : 'Market & EV') as 'Market & EV' | 'New Launch' | 'Policy & Finance',
            sourceName: String(a.sourceName ?? groundedSources[idx]?.title ?? 'Web Search'),
            sourceUrl: groundedSources[idx]?.uri ?? groundedSources[0]?.uri,
            publishedAt: String(a.publishedAt ?? todayStr),
            impactTag: String(a.impactTag ?? 'Market Briefing'),
          }))
        : rawText
          ? [
              {
                id: `news_live_${Date.now()}_0`,
                title: `Automotive Briefing: ${cleanTopic}`,
                summary: rawText.slice(0, 480),
                category: 'Market & EV' as const,
                sourceName: groundedSources[0]?.title ?? 'Google Search Grounding',
                sourceUrl: groundedSources[0]?.uri,
                publishedAt: todayStr,
                impactTag: 'Live Search Summary',
              },
            ]
          : [];

      const upcomingCars = Array.isArray(parsed.upcomingCars)
        ? parsed.upcomingCars.slice(0, 6).map((c, idx) => ({
            id: `upc_live_${Date.now()}_${idx}`,
            modelName: String(c.modelName ?? 'Upcoming Model'),
            brand: String(c.brand ?? 'OEM'),
            bodyType: String(c.bodyType ?? 'SUV'),
            powertrain: (['Petrol', 'CNG', 'Diesel', 'EV', 'Hybrid'].includes(String(c.powertrain))
              ? String(c.powertrain)
              : 'EV') as 'Petrol' | 'CNG' | 'Diesel' | 'EV' | 'Hybrid',
            expectedLaunch: String(c.expectedLaunch ?? 'Coming Soon'),
            estimatedPriceRange: String(c.estimatedPriceRange ?? 'TBD'),
            highlights: String(c.highlights ?? ''),
            watchlistCount: 0,
            sourceUrl: groundedSources[idx]?.uri ?? groundedSources[0]?.uri,
          }))
        : [];

      res.json({ articles, upcomingCars, groundedSources });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });


  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DriveIQ CRM server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
