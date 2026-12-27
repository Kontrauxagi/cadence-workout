import type {
  EquipmentCategory,
  Exercise,
  LoadTrackingMode,
  MachineAdjustment,
} from '../types/workout';

export interface VisionScanResult {
  detectedName: string;
  confidence: 'high' | 'medium' | 'low';
  adjustments: MachineAdjustment[];
  formCues: string[];
  commonMistakes: string[];
  suggestedCategory: EquipmentCategory;
  suggestedMuscles: string[];
  suggestedLoadMode: LoadTrackingMode;
}

const VALID_CATEGORIES: EquipmentCategory[] = [
  'machine',
  'cable',
  'smith',
  'bench',
  'dumbbell',
  'barbell',
  'bodyweight',
  'cardio',
];

const VALID_LOAD_MODES: LoadTrackingMode[] = [
  'bilateral_single',
  'bilateral_pair',
  'unilateral',
  'plates_plus_base',
  'assisted_bw',
  'weighted_bw',
];

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'detectedName',
    'confidence',
    'adjustments',
    'formCues',
    'commonMistakes',
    'suggestedCategory',
    'suggestedMuscles',
    'suggestedLoadMode',
  ],
  properties: {
    detectedName: { type: 'STRING' },
    confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
    adjustments: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['label', 'guidance'],
        properties: {
          label: { type: 'STRING' },
          guidance: { type: 'STRING' },
        },
      },
    },
    formCues: { type: 'ARRAY', items: { type: 'STRING' } },
    commonMistakes: { type: 'ARRAY', items: { type: 'STRING' } },
    suggestedCategory: { type: 'STRING', enum: VALID_CATEGORIES },
    suggestedMuscles: { type: 'ARRAY', items: { type: 'STRING' } },
    suggestedLoadMode: { type: 'STRING', enum: VALID_LOAD_MODES },
  },
};

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image format. Please select a JPEG or PNG photo.');
  }
  return { mimeType: match[1], base64: match[2] };
}

/**
 * Parses and normalizes raw text from Gemini Vision into a strict VisionScanResult.
 */
export function parseVisionJsonResponse(rawText: string): VisionScanResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Vision AI returned an unexpected non-JSON response.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Vision AI response was empty or invalid.');
  }

  const obj = parsed as Record<string, unknown>;
  const detectedName =
    typeof obj.detectedName === 'string' && obj.detectedName.trim()
      ? obj.detectedName.trim()
      : 'Unknown Gym Machine';

  const rawConf = String(obj.confidence ?? 'low').toLowerCase();
  const confidence: 'high' | 'medium' | 'low' =
    rawConf === 'high' || rawConf === 'medium' ? rawConf : 'low';

  const adjustments: MachineAdjustment[] = Array.isArray(obj.adjustments)
    ? obj.adjustments
        .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
        .map((a) => ({
          label: String(a.label ?? 'Adjustment').trim() || 'Adjustment',
          guidance: String(a.guidance ?? '').trim(),
          mySetting: typeof a.mySetting === 'string' ? a.mySetting.trim() || undefined : undefined,
        }))
        .filter((a) => a.label.length > 0)
    : [];

  const formCues = Array.isArray(obj.formCues)
    ? obj.formCues
        .map((c) => String(c).trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const commonMistakes = Array.isArray(obj.commonMistakes)
    ? obj.commonMistakes
        .map((m) => String(m).trim())
        .filter(Boolean)
        .slice(0, 2)
    : [];

  const rawCat = String(obj.suggestedCategory ?? 'machine') as EquipmentCategory;
  const suggestedCategory: EquipmentCategory = VALID_CATEGORIES.includes(rawCat)
    ? rawCat
    : 'machine';

  const rawMode = String(obj.suggestedLoadMode ?? 'bilateral_single') as LoadTrackingMode;
  const suggestedLoadMode: LoadTrackingMode = VALID_LOAD_MODES.includes(rawMode)
    ? rawMode
    : 'bilateral_single';

  const suggestedMuscles = Array.isArray(obj.suggestedMuscles)
    ? obj.suggestedMuscles.map((m) => String(m).trim()).filter(Boolean)
    : [];

  return {
    detectedName,
    confidence,
    adjustments,
    formCues,
    commonMistakes,
    suggestedCategory,
    suggestedMuscles,
    suggestedLoadMode,
  };
}

/**
 * Scores the local Exercise catalog to suggest the best match for a scanned machine.
 */
export function matchBestCatalogExercise(
  result: Pick<VisionScanResult, 'detectedName' | 'suggestedCategory' | 'suggestedMuscles'>,
  exercises: Exercise[]
): Exercise | undefined {
  const active = exercises.filter((e) => !e.isArchived);
  if (active.length === 0) return undefined;

  const stopWords = new Set(['machine', 'the', 'and', 'with', 'for', 'plate', 'loaded', 'selectorized', 'pin', 'dual']);
  const tokens = result.detectedName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !stopWords.has(t));

  const muscleTokens = new Set(
    result.suggestedMuscles.map((m) => m.toLowerCase().trim())
  );

  let bestScore = 0;
  let bestEx: Exercise | undefined;

  for (const ex of active) {
    let score = 0;
    const haystack = [ex.name, ...(ex.aliases ?? [])].join(' ').toLowerCase();

    if (ex.name.toLowerCase() === result.detectedName.toLowerCase()) {
      score += 50;
    }
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 8;
    }
    if (ex.category === result.suggestedCategory) {
      score += 4;
    }
    for (const g of ex.muscleGroups) {
      if (muscleTokens.has(g.toLowerCase().trim())) score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEx = ex;
    }
  }

  return bestScore >= 8 ? bestEx : undefined;
}

/**
 * Tests the user's personal Gemini API key via x-goog-api-key header.
 */
export async function testGeminiApiKey(
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  const trimmed = apiKey.trim();
  if (!trimmed) return { ok: false, message: 'Enter an API key first.' };

  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
      {
        method: 'GET',
        headers: { 'x-goog-api-key': trimmed },
      }
    );
    if (res.ok) {
      return { ok: true, message: 'API key verified and ready.' };
    }
    const body = await res.json().catch(() => null);
    const errMsg =
      body?.error?.message ?? `Gemini API returned HTTP ${res.status}.`;
    return { ok: false, message: errMsg };
  } catch {
    return {
      ok: false,
      message: 'Network error — verify you are online and try again.',
    };
  }
}

/**
 * Sends a compressed gym machine photo directly to Gemini Vision REST API
 * using the user's local API key in the x-goog-api-key header.
 */
export async function analyzeMachinePhoto(params: {
  imageDataUrl: string;
  apiKey: string;
  model: string;
  userNote?: string;
}): Promise<VisionScanResult> {
  const { imageDataUrl, apiKey, model, userNote } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('No Gemini API key saved. Add one in Settings to analyze.');
  }

  const { mimeType, base64 } = parseDataUrl(imageDataUrl);
  const promptLines = [
    'You are a friendly, safety-focused gym equipment coach helping a beginner understand a gym machine from a photo or its side instructional placard.',
    'Return ONLY valid JSON matching the schema.',
    'Rules:',
    '- detectedName: Specific machine style/variation (e.g., "Plate-Loaded Standing Hip Thrust", "45-Degree Selectorized Back Extension").',
    '- confidence: "high" if clearly recognizable, "medium" if partially obscured/ambiguous, "low" if uncertain.',
    '- adjustments: Clear knob-by-knob breakdown of visible levers, pull-pins, dials, or pads, what each controls, and how to align it with the body (especially pivot dot/joint alignment).',
    '- formCues: Maximum 3 short, scannable plain-English bullet cues.',
    '- commonMistakes: 1 to 2 common beginner mistakes to avoid.',
    '- suggestedCategory: Best fit from machine, cable, smith, bench, dumbbell, barbell, bodyweight, cardio.',
    '- suggestedLoadMode: bilateral_single, bilateral_pair, unilateral, plates_plus_base, assisted_bw, or weighted_bw.',
  ];
  if (userNote?.trim()) {
    promptLines.push(`User's context note: "${userNote.trim()}"`);
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: promptLines.join('\n') },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(
      errBody?.error?.message ?? `Gemini Vision error (HTTP ${res.status})`
    );
  }

  const payload = await res.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Gemini Vision returned no text output.');
  }

  return parseVisionJsonResponse(text);
}
