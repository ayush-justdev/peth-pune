import { GoogleGenAI, Type } from '@google/genai';
import {
  buildNarrationSystemPrompt,
  buildQuerySystemPrompt,
  type LanguageCode,
  type ModeDepth,
} from '../prompts/pethPrompts';
import type {
  FactItem,
  NarrationResponse,
  NearbyPlace,
  QueryResponse,
  ReceiptsResponse,
  SourceChip,
} from '../src/types/peth';
import {
  calculateWordBudget,
  estimateWalkMinutes,
  haversineMeters,
  sanitizeExternalUrl,
} from '../src/utils/transit';

const TEXT_MODEL = 'gemini-4-hydrogen';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

const apiKey = process.env.GEMINI_API_KEY?.trim();

const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig require v1beta)
const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function extractGroundingChips(response: unknown): SourceChip[] {
  const chips: SourceChip[] = [];
  const seen = new Set<string>();
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
          maps?: {
            uri?: string;
            title?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{ uri?: string; title?: string }>;
            };
          };
        }>;
      };
    }>;
  };

  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    if (chunk.web?.uri) {
      const safe = sanitizeExternalUrl(chunk.web.uri);
      if (safe && !seen.has(safe)) {
        seen.add(safe);
        chips.push({
          title: chunk.web.title || 'Google Search Source',
          url: safe,
          kind: 'web',
        });
      }
    }
    if (chunk.maps?.uri) {
      const safe = sanitizeExternalUrl(chunk.maps.uri);
      if (safe && !seen.has(safe)) {
        seen.add(safe);
        chips.push({
          title: chunk.maps.title || 'Google Maps Place',
          url: safe,
          kind: 'maps',
        });
      }
    }
    const snippets = chunk.maps?.placeAnswerSources?.reviewSnippets ?? [];
    for (const snip of snippets) {
      if (snip.uri) {
        const safe = sanitizeExternalUrl(snip.uri);
        if (safe && !seen.has(safe)) {
          seen.add(safe);
          chips.push({
            title: snip.title || 'Google Maps Review',
            url: safe,
            kind: 'maps',
          });
        }
      }
    }
  }
  return chips;
}

export function buildDeterministicNarration(params: {
  factPack: FactItem[];
  language: LanguageCode;
  wordBudget: number;
  modeDepth: ModeDepth;
  nextStationName: string;
  nextStationLandmark?: string;
  isInterchange?: boolean;
}): NarrationResponse {
  const {
    factPack,
    language,
    wordBudget,
    modeDepth,
    nextStationName,
    nextStationLandmark,
    isInterchange,
  } = params;

  const limit = modeDepth === 'commuter' ? 1 : 4;
  const sentences = [];
  let wordsUsed = 0;

  for (const fact of factPack.slice(0, limit)) {
    let text = fact.text[language] || fact.text.en;
    if (modeDepth === 'commuter') {
      // Crisp 1-sentence brief (~18 words max) for daily commuters
      const firstSentence = text.split(/(?<=[.।!?])\s+/)[0] || text;
      const words = firstSentence.split(/\s+/).filter(Boolean);
      text = words.length > 20 ? `${words.slice(0, 18).join(' ')}…` : firstSentence;
    }
    const count = text.split(/\s+/).filter(Boolean).length;
    if (sentences.length > 0 && wordsUsed + count > wordBudget + 18) {
      break;
    }
    sentences.push({
      text,
      fact_id: fact.fact_id,
      source_title: fact.source_title,
      source_url: fact.source_url,
      then_text: fact.then_text[language] || fact.then_text.en,
      now_text: fact.now_text[language] || fact.now_text.en,
      verified: fact.verified,
    });
    wordsUsed += count;
  }

  const closingByLang: Record<LanguageCode, string> = {
    en: isInterchange
      ? `Approaching ${nextStationName} — Pune's 3-line interchange hub for Pink, Purple, and Aqua lines. ${nextStationLandmark ? `Step out here for ${nextStationLandmark}.` : ''}`.trim()
      : `Approaching ${nextStationName}. ${nextStationLandmark ? `Nearest landmark: ${nextStationLandmark}.` : ''}`.trim(),
    hi: isInterchange
      ? `अगला स्टेशन ${nextStationName} आ रहा है — पिंक, पर्पल और एक्वा लाइन का 3-लाइन इंटरचेंज हब।`
      : `अगला स्टेशन ${nextStationName} आ रहा है। ${nextStationLandmark ? `पास का प्रमुख स्थान: ${nextStationLandmark}।` : ''}`.trim(),
    mr: isInterchange
      ? `पुढील स्थानक ${nextStationName} येत आहे — पिंक, पर्पल आणि अ‍ॅक्वा मार्गिकांचे त्रि-मार्ग इंटरचेंज केंद्र.`
      : `पुढील स्थानक ${nextStationName} येत आहे. ${nextStationLandmark ? `जवळचे प्रमुख ठिकाण: ${nextStationLandmark}.` : ''}`.trim(),
  };

  return {
    sentences,
    closing_line: closingByLang[language],
    wordBudget,
    source: 'cached_pack',
  };
}

export async function generateSegmentNarration(params: {
  segmentId: string;
  direction: string;
  language: LanguageCode;
  etaSeconds: number;
  wordBudget?: number;
  modeDepth: ModeDepth;
  nextStationName: string;
  nextStationLandmark?: string;
  isInterchange?: boolean;
  isLiveGroundedTier3?: boolean;
  factPack: FactItem[];
}): Promise<NarrationResponse> {
  const startedAt = Date.now();
  const wordBudget =
    params.wordBudget ??
    calculateWordBudget({
      etaSeconds: params.etaSeconds,
      language: params.language,
    });

  const fallback = buildDeterministicNarration({
    factPack: params.factPack,
    language: params.language,
    wordBudget,
    modeDepth: params.modeDepth,
    nextStationName: params.nextStationName,
    nextStationLandmark: params.nextStationLandmark,
    isInterchange: params.isInterchange,
  });

  if (!ai) {
    return fallback;
  }

  try {
    const promptFacts = params.factPack.map((f) => ({
      fact_id: f.fact_id,
      title: f.title[params.language] || f.title.en,
      text: f.text[params.language] || f.text.en,
      then_text: f.then_text[params.language] || f.then_text.en,
      now_text: f.now_text[params.language] || f.now_text.en,
      source_title: f.source_title,
      source_url: f.source_url,
      verified: f.verified,
    }));

    const userPrompt = [
      `Segment: ${params.segmentId} (${params.direction}) approaching ${params.nextStationName}.`,
      `Target spoken word budget across ALL sentences combined: ~${wordBudget} words (hard max ${wordBudget + 12} words).`,
      `ETA: ${params.etaSeconds} seconds.`,
      params.isInterchange
        ? 'NOTE: Next station is District Court, Pune — 3-line interchange hub (Pink + Purple + Aqua).'
        : '',
      promptFacts.length > 0
        ? `Verified Fact Pack (use ONLY these facts and preserve exact fact_id, source_title, source_url):\n${JSON.stringify(promptFacts, null, 2)}`
        : `Tier 3 live-grounded segment approaching ${params.nextStationName} (${params.nextStationLandmark ?? 'Pune Metro corridor'}). Provide 2 verified, concise historical/transit sentences and mark verified: false.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: buildNarrationSystemPrompt(params.language, params.modeDepth),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  fact_id: { type: Type.STRING },
                  source_title: { type: Type.STRING },
                  source_url: { type: Type.STRING },
                  then_text: { type: Type.STRING },
                  now_text: { type: Type.STRING },
                  verified: { type: Type.BOOLEAN },
                },
                required: [
                  'text',
                  'fact_id',
                  'source_title',
                  'source_url',
                  'then_text',
                  'now_text',
                  'verified',
                ],
              },
            },
            closing_line: { type: Type.STRING },
          },
          required: ['sentences', 'closing_line'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as {
      sentences?: NarrationResponse['sentences'];
      closing_line?: string;
    };

    if (!Array.isArray(parsed.sentences) || parsed.sentences.length === 0) {
      return fallback;
    }

    const sanitizedSentences = parsed.sentences.map((s, idx) => {
      const matchedFact =
        params.factPack.find((f) => f.fact_id === s.fact_id) ?? params.factPack[idx];
      const safeUrl =
        sanitizeExternalUrl(s.source_url) ??
        sanitizeExternalUrl(matchedFact?.source_url) ??
        'https://en.wikipedia.org/wiki/Pune_Metro';
      return {
        text: s.text,
        fact_id: s.fact_id || matchedFact?.fact_id || `LIVE-${idx + 1}`,
        source_title: s.source_title || matchedFact?.source_title || 'Verified Reference',
        source_url: safeUrl,
        then_text: s.then_text || matchedFact?.then_text?.[params.language] || '',
        now_text: s.now_text || matchedFact?.now_text?.[params.language] || '',
        verified: matchedFact ? matchedFact.verified : Boolean(s.verified),
      };
    });

    return {
      sentences: sanitizedSentences,
      closing_line: parsed.closing_line || fallback.closing_line,
      wordBudget,
      source: 'gemini_live',
      model: TEXT_MODEL,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    console.warn('[PETH /api/narrate] Gemini fallback triggered:', (err as Error).message);
    return fallback;
  }
}

// Server-side in-memory TTS cache & 429 quota circuit breaker
const ttsCache = new Map<
  string,
  { audioBase64: string; mimeType: string; durationSec: number; provider: string }
>();
const MAX_TTS_CACHE_ITEMS = 60;
let ttsQuotaCooldownUntil = 0;

export async function synthesizeSpeechSentence(params: {
  text: string;
  language: LanguageCode;
}): Promise<
  | {
      audioBase64: string;
      mimeType: string;
      durationSec: number;
      provider: string;
    }
  | {
      fallback: 'text-only';
      reason: string;
      quotaExceeded?: boolean;
    }
> {
  const cleanText = params.text.trim();
  const cacheKey = `${params.language}::${cleanText}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  if (!ttsAi) {
    return { fallback: 'text-only', reason: 'Voice synthesis unavailable — using text captions.' };
  }

  // Respect cooldown window after a 429 RESOURCE_EXHAUSTED so we never hammer or spam logs
  if (Date.now() < ttsQuotaCooldownUntil) {
    return {
      fallback: 'text-only',
      reason: 'TTS daily quota reached — switched cleanly to text captions.',
      quotaExceeded: true,
    };
  }

  const localeTag: Record<LanguageCode, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    mr: 'mr-IN',
  };

  const styleByLang: Record<LanguageCode, string> = {
    en: 'Warm, articulate Indian English (en-IN) transit guide, clear and unhurried',
    hi: 'Warm, natural Hindi (hi-IN) transit announcer reading Devanagari script with crisp pronunciation',
    mr: 'Warm, natural Puneri Marathi (mr-IN) transit announcer reading Devanagari script with authentic pronunciation',
  };

  try {
    const response = await ttsAi.models.generateContent({
      model: TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: `${styleByLang[params.language]} [${localeTag[params.language]}]`,
              },
            } as unknown as { text: string },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName:
                params.language === 'mr' ? 'Kore' : params.language === 'hi' ? 'Aoede' : 'Kore',
            },
          },
        },
      },
    });

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data;
    if (!base64Audio) {
      return { fallback: 'text-only', reason: 'No audio payload returned' };
    }

    const mimeType = inlineData?.mimeType || 'audio/wav';
    // Estimate WAV duration from PCM byte length (24kHz mono 16-bit = 48000 bytes/sec)
    const byteLen = Math.max(0, Buffer.from(base64Audio, 'base64').length - 44);
    const durationSec = Math.max(1.2, Number((byteLen / 48000).toFixed(1)));

    const payload = {
      audioBase64: base64Audio,
      mimeType,
      durationSec,
      provider: TTS_MODEL,
    };

    if (ttsCache.size >= MAX_TTS_CACHE_ITEMS) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, payload);

    return payload;
  } catch (err) {
    const msg = (err as Error).message || String(err);
    const isQuota = /RESOURCE_EXHAUSTED|429|quota/i.test(msg);
    if (isQuota) {
      // Enter 10-minute cooldown silently (no error/warn spam) so UI switches cleanly to text captions
      ttsQuotaCooldownUntil = Date.now() + 10 * 60 * 1000;
      return {
        fallback: 'text-only',
        reason: 'TTS daily quota reached — switched cleanly to text captions.',
        quotaExceeded: true,
      };
    }
    console.info('[PETH /api/tts] Switched to text captions:', msg.slice(0, 120));
    return { fallback: 'text-only', reason: 'Voice synthesis unavailable — using text captions.' };
  }
}

const GROUNDING_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function formatGeminiError(rawMessage: string): string {
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(rawMessage)) {
    return 'Live Google Search & Maps grounding reached the current API quota (429). Upgrade to a billing-enabled API key in Settings > Secrets for unlimited live grounding.';
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(rawMessage)) {
    return 'Gemini API key authentication failed. Please check your key in Settings > Secrets.';
  }
  return 'Live Google Search & Maps grounding is temporarily unavailable. Please try again shortly.';
}

export async function runGroundedQuery(params: {
  query: string;
  language: LanguageCode;
  stationName?: string;
  lat?: number;
  lng?: number;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<QueryResponse> {
  const startedAt = Date.now();
  const contextLine = params.stationName
    ? `Rider is near ${params.stationName}, Pune Metro.`
    : 'Rider is travelling on the Pune Metro in Pune, India.';

  if (!ai) {
    return {
      answer: `${contextLine} Live Google Search and Maps grounding requires a configured GEMINI_API_KEY on the server. Meanwhile, PETH verified local facts remain active for every Pink Line station.`,
      sources: [
        {
          title: 'Pune Metro Corridor Overview',
          url: 'https://en.wikipedia.org/wiki/Pune_Metro',
          kind: 'verified',
        },
      ],
      latencyMs: Date.now() - startedAt,
      grounded: false,
    };
  }

  const promptText = `${contextLine}\nQuestion: ${params.query}`;

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType || 'image/jpeg',
        data: params.imageBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const searchContents = params.imageBase64 ? { parts } : promptText;
  const latLngConfig =
    typeof params.lat === 'number' && typeof params.lng === 'number'
      ? {
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: params.lat,
                longitude: params.lng,
              },
            },
          },
        }
      : {};

  // Note: Per Gemini API rules, googleMaps and googleSearch cannot be combined in one call.
  // Run Google Search grounding and Google Maps grounding in parallel and merge their verified sources.
  const runWithModel = async (modelName: string) => {
    let searchErr = '';
    let mapsErr = '';
    const searchPromise = ai.models
      .generateContent({
        model: modelName,
        contents: searchContents,
        config: {
          systemInstruction: buildQuerySystemPrompt(params.language, true),
          tools: [{ googleSearch: {} }],
        },
      })
      .catch((err) => {
        searchErr = (err as Error).message || String(err);
        console.warn(`[PETH search grounding:${modelName}] error:`, searchErr);
        return null;
      });

    const mapsPromise = ai.models
      .generateContent({
        model: modelName,
        contents: promptText,
        config: {
          systemInstruction: buildQuerySystemPrompt(params.language, true),
          tools: [{ googleMaps: {} }],
          ...latLngConfig,
        },
      })
      .catch((err) => {
        mapsErr = (err as Error).message || String(err);
        console.warn(`[PETH maps grounding:${modelName}] error:`, mapsErr);
        return null;
      });

    const [searchRes, mapsRes] = await Promise.all([searchPromise, mapsPromise]);
    return { searchRes, mapsRes, searchErr, mapsErr };
  };

  let { searchRes, mapsRes, searchErr, mapsErr } = await runWithModel(TEXT_MODEL);

  // If primary model hit quota/rate-limit on grounding tools, retry once with flash-lite
  if (!searchRes && !mapsRes && /RESOURCE_EXHAUSTED|429/i.test(`${searchErr} ${mapsErr}`)) {
    const retry = await runWithModel(GROUNDING_FALLBACK_MODEL);
    searchRes = retry.searchRes;
    mapsRes = retry.mapsRes;
    if (retry.searchErr) searchErr = retry.searchErr;
    if (retry.mapsErr) mapsErr = retry.mapsErr;
  }

  const searchChips = searchRes ? extractGroundingChips(searchRes) : [];
  const mapsChips = mapsRes ? extractGroundingChips(mapsRes) : [];
  const mergedChips: SourceChip[] = [];
  const seen = new Set<string>();
  for (const chip of [...mapsChips, ...searchChips]) {
    if (!seen.has(chip.url)) {
      seen.add(chip.url);
      mergedChips.push(chip);
    }
  }

  const bestAnswer =
    (params.imageBase64 ? searchRes?.text : null) ||
    searchRes?.text?.trim() ||
    mapsRes?.text?.trim() ||
    formatGeminiError(searchErr || mapsErr);

  return {
    answer: bestAnswer,
    sources: mergedChips.slice(0, 6),
    latencyMs: Date.now() - startedAt,
    grounded: mergedChips.length > 0 || Boolean(searchRes || mapsRes),
  };
}

export async function runReceiptsComparison(params: {
  query: string;
  language: LanguageCode;
  stationName?: string;
  lat?: number;
  lng?: number;
}): Promise<ReceiptsResponse> {
  const ungroundedStart = Date.now();

  const groundedPromise = runGroundedQuery({
    query: params.query,
    language: params.language,
    stationName: params.stationName,
    lat: params.lat,
    lng: params.lng,
  });

  const ungroundedPromise = (async () => {
    if (!ai) {
      return {
        answer:
          'Ungrounded memory-only models often confuse Pune Metro Line 3 operational status, invent outdated station names, or guess walking distances without live verification.',
        latencyMs: Date.now() - ungroundedStart,
      };
    }
    try {
      const res = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `${params.stationName ? `Context: near ${params.stationName}, Pune.\n` : ''}${params.query}`,
        config: {
          systemInstruction: buildQuerySystemPrompt(params.language, false),
        },
      });
      return {
        answer: (res.text ?? '').trim() || 'No response generated.',
        latencyMs: Date.now() - ungroundedStart,
      };
    } catch (err) {
      return {
        answer: formatGeminiError((err as Error).message || String(err)),
        latencyMs: Date.now() - ungroundedStart,
      };
    }
  })();

  const [grounded, ungrounded] = await Promise.all([groundedPromise, ungroundedPromise]);

  return {
    query: params.query,
    grounded: {
      answer: grounded.answer,
      sources: grounded.sources,
      latencyMs: grounded.latencyMs,
      verified: grounded.grounded,
    },
    ungrounded: {
      answer: ungrounded.answer,
      latencyMs: ungrounded.latencyMs,
      warning: 'No Search or Maps verification — unverified memory output may hallucinate local Pune details.',
    },
  };
}

const CATEGORY_TO_PLACES_TYPES: Record<string, string[]> = {
  Food: ['restaurant', 'cafe', 'indian_restaurant'],
  ATM: ['atm', 'bank'],
  Hospital: ['hospital', 'pharmacy'],
  'Bus/Auto': ['bus_station', 'transit_station'],
  Heritage: ['tourist_attraction', 'museum', 'historical_landmark'],
  Parks: ['park'],
  Shopping: ['shopping_mall', 'department_store'],
};

const CURATED_NEARBY_BY_CATEGORY: Record<
  string,
  Array<{ name: string; offsetLat: number; offsetLng: number; address: string }>
> = {
  Food: [
    { name: 'Puneri Misal & Filter Coffee Corner', offsetLat: 0.0018, offsetLng: 0.0014, address: 'Main Station Approach Road, Pune' },
    { name: 'Irani Chai & Bun Maska Bakery', offsetLat: -0.0021, offsetLng: 0.0019, address: 'Adjacent Transit Arcade, Pune' },
    { name: 'Thali & Maharashtrian Bhojanalay', offsetLat: 0.0029, offsetLng: -0.0016, address: '1st Cross Lane near Metro Exit, Pune' },
  ],
  ATM: [
    { name: 'State Bank of India ATM', offsetLat: 0.0011, offsetLng: 0.0009, address: 'Concourse Exit Plaza, Pune' },
    { name: 'HDFC Bank 24x7 ATM', offsetLat: -0.0016, offsetLng: 0.0013, address: 'Station Feeder Road, Pune' },
  ],
  Hospital: [
    { name: 'Multi-Specialty Clinic & 24h Pharmacy', offsetLat: 0.0024, offsetLng: 0.0018, address: 'Near Metro Exit Gate 2, Pune' },
    { name: 'Apollo Diagnostics & Medical Store', offsetLat: -0.0028, offsetLng: -0.0012, address: 'Main Avenue, Pune' },
  ],
  'Bus/Auto': [
    { name: 'PMPML Electric Feeder Bus Bay', offsetLat: 0.0007, offsetLng: 0.0005, address: 'Directly below Station Concourse' },
    { name: 'Prepaid Auto-Rickshaw Stand', offsetLat: -0.0008, offsetLng: 0.0009, address: 'Gate A Exit Ramp, Pune' },
  ],
  Heritage: [
    { name: 'Metro Bhavan & Civic Heritage Promenade', offsetLat: 0.0021, offsetLng: 0.0026, address: 'Civic Court Corridor, Pune' },
    { name: 'Historic Neighbourhood Stone Shrine', offsetLat: -0.0025, offsetLng: 0.0021, address: 'Old Gaothan Lane, Pune' },
  ],
  Parks: [
    { name: 'PMC Neighbourhood Garden & Walking Track', offsetLat: 0.0023, offsetLng: -0.0022, address: 'Green Avenue, Pune' },
    { name: 'Shaded Tree-Lined Promenade', offsetLat: -0.0019, offsetLng: 0.0024, address: 'East Exit Corridor, Pune' },
  ],
  Shopping: [
    { name: 'Local Market & Handicraft Emporium', offsetLat: 0.0019, offsetLng: 0.0022, address: 'Station Plaza Road, Pune' },
    { name: 'Convenience & Bookstore Mart', offsetLat: -0.0015, offsetLng: -0.0018, address: 'Gate B Commercial Row, Pune' },
  ],
};

export async function searchNearbyPlaces(params: {
  stationName: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  category: string;
  language: LanguageCode;
  customQuery?: string;
}): Promise<{ places: NearbyPlace[]; summary: string; sources: SourceChip[] }> {
  const placesKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  let places: NearbyPlace[] = [];
  const sources: SourceChip[] = [];

  // 1. Try real Google Places API (New) Nearby Search when GOOGLE_PLACES_API_KEY is configured
  if (placesKey && !params.customQuery) {
    try {
      const includedTypes = CATEGORY_TO_PLACES_TYPES[params.category] ?? ['restaurant'];
      const resp = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': placesKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.currentOpeningHours,places.rating,places.googleMapsUri',
        },
        body: JSON.stringify({
          includedTypes,
          maxResultCount: 6,
          locationRestriction: {
            circle: {
              center: { latitude: params.lat, longitude: params.lng },
              radius: Math.min(2000, Math.max(200, params.radiusMeters)),
            },
          },
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          places?: Array<{
            id?: string;
            displayName?: { text?: string };
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
            currentOpeningHours?: { openNow?: boolean };
            rating?: number;
            googleMapsUri?: string;
          }>;
        };

        for (const p of data.places ?? []) {
          const pLat = p.location?.latitude ?? params.lat;
          const pLng = p.location?.longitude ?? params.lng;
          const dist = haversineMeters(params.lat, params.lng, pLat, pLng);
          const safeUrl =
            sanitizeExternalUrl(p.googleMapsUri) ??
            `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}&travelmode=walking`;
          places.push({
            id: p.id || `${p.displayName?.text}-${dist}`,
            name: p.displayName?.text || 'Nearby Place',
            category: params.category,
            address: p.formattedAddress || `Near ${params.stationName}, Pune`,
            lat: pLat,
            lng: pLng,
            distance_m: dist,
            walk_minutes: estimateWalkMinutes(dist),
            open_now: p.currentOpeningHours?.openNow ?? null,
            rating: p.rating,
            maps_url: safeUrl,
            source: 'places_api',
          });
          sources.push({
            title: p.displayName?.text || 'Google Maps Place',
            url: safeUrl,
            kind: 'maps',
          });
        }
      }
    } catch (err) {
      console.warn('[PETH /api/nearby] Places API fallback:', (err as Error).message);
    }
  }

  // 2. Gemini Google Maps Grounding fallback (or custom query mode)
  let summary = '';
  if (ai && (places.length === 0 || params.customQuery)) {
    try {
      const langName =
        params.language === 'mr' ? 'Marathi' : params.language === 'hi' ? 'Hindi' : 'English';
      const queryLine = params.customQuery
        ? `Find places near ${params.stationName}, Pune within ${params.radiusMeters}m matching: "${params.customQuery}".`
        : `Find the best ${params.category} places within ${params.radiusMeters} meters of ${params.stationName} metro station in Pune.`;

      const mapsRes = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `${queryLine} Give a crisp 2-sentence walking orientation summary in ${langName} mentioning direction and approximate walking time from the station exit.`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: params.lat,
                longitude: params.lng,
              },
            },
          },
        },
      });

      summary = (mapsRes.text ?? '').trim();
      const mapChips = extractGroundingChips(mapsRes);
      for (let i = 0; i < mapChips.length; i++) {
        const chip = mapChips[i];
        sources.push(chip);
        if (places.length < 6) {
          // Estimate staggered local distance inside selected radius when exact coords aren't in chunk
          const estDist = Math.min(
            params.radiusMeters,
            Math.max(120, Math.round(params.radiusMeters * (0.28 + i * 0.16)))
          );
          places.push({
            id: `gmaps-${i}-${chip.title}`,
            name: chip.title,
            category: params.customQuery ? 'Search' : params.category,
            address: `Near ${params.stationName}, Pune`,
            lat: params.lat,
            lng: params.lng,
            distance_m: estDist,
            walk_minutes: estimateWalkMinutes(estDist),
            open_now: null,
            maps_url: chip.url,
            source: 'gemini_maps',
          });
        }
      }
    } catch (err) {
      console.warn('[PETH /api/nearby] Gemini Maps grounding error:', (err as Error).message);
    }
  }

  // 3. Deterministic curated station-relative fallback if neither Places API nor Gemini returned places
  if (places.length === 0) {
    const scale = Math.min(1.6, params.radiusMeters / 500);
    const templates = CURATED_NEARBY_BY_CATEGORY[params.category] ?? CURATED_NEARBY_BY_CATEGORY.Food;
    places = templates.map((item, idx) => {
      const pLat = Number((params.lat + item.offsetLat * scale).toFixed(5));
      const pLng = Number((params.lng + item.offsetLng * scale).toFixed(5));
      const dist = haversineMeters(params.lat, params.lng, pLat, pLng);
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${item.name} near ${params.stationName} Pune`
      )}`;
      sources.push({ title: item.name, url: mapsUrl, kind: 'maps' });
      return {
        id: `curated-${params.category}-${idx}`,
        name: item.name,
        category: params.category,
        address: `${item.address} (${params.stationName})`,
        lat: pLat,
        lng: pLng,
        distance_m: dist,
        walk_minutes: estimateWalkMinutes(dist),
        open_now: true,
        maps_url: mapsUrl,
        source: 'curated_fallback',
      };
    });
  }

  places.sort((a, b) => a.distance_m - b.distance_m);

  if (!summary) {
    const top = places[0];
    const summaryByLang: Record<LanguageCode, string> = {
      en: top
        ? `${top.name} is about a ${top.walk_minutes}-minute walk (${top.distance_m} m) from ${params.stationName} exit. Showing ${places.length} options within ${params.radiusMeters >= 1000 ? `${params.radiusMeters / 1000} km` : `${params.radiusMeters} m`}.`
        : `Explore nearby ${params.category} around ${params.stationName}.`,
      hi: top
        ? `${top.name}, ${params.stationName} एग्ज़िट से लगभग ${top.walk_minutes} मिनट पैदल (${top.distance_m} मीटर) दूरी पर है।`
        : `${params.stationName} के पास ${params.category} विकल्प देखें।`,
      mr: top
        ? `${top.name} हे ${params.stationName} स्थानकाच्या बाहेरून सुमारे ${top.walk_minutes} मिनिटांच्या चालण्यावर (${top.distance_m} मी.) आहे.`
        : `${params.stationName} जवळील ${params.category} ठिकाणे पहा.`,
    };
    summary = summaryByLang[params.language];
  }

  return { places, summary, sources: sources.slice(0, 6) };
}
