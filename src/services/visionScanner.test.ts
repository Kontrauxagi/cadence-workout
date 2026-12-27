import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEED_EXERCISES } from '../db/seed';
import {
  analyzeMachinePhoto,
  matchBestCatalogExercise,
  parseVisionJsonResponse,
  testGeminiApiKey,
} from './visionScanner';

describe('visionScanner', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses valid JSON, strips markdown fences, clamps formCues to 3 and invalid confidence to low', () => {
    const raw = `\`\`\`json
    {
      "detectedName": "  Plate-Loaded Standing Hip Thrust  ",
      "confidence": "ULTRA_HIGH",
      "adjustments": [
        { "label": "Hip Pad", "guidance": "Align across hip crease", "mySetting": "2" },
        { "label": "", "guidance": "Skipped" }
      ],
      "formCues": ["Cue 1", "Cue 2", "Cue 3", "Cue 4 extra"],
      "commonMistakes": ["Mistake 1", "Mistake 2", "Mistake 3"],
      "suggestedCategory": "machine",
      "suggestedMuscles": ["Glutes"],
      "suggestedLoadMode": "plates_plus_base"
    }
    \`\`\``;

    const result = parseVisionJsonResponse(raw);
    expect(result.detectedName).toBe('Plate-Loaded Standing Hip Thrust');
    expect(result.confidence).toBe('low');
    expect(result.adjustments).toHaveLength(2);
    expect(result.adjustments[0].mySetting).toBe('2');
    expect(result.formCues).toEqual(['Cue 1', 'Cue 2', 'Cue 3']);
    expect(result.commonMistakes).toEqual(['Mistake 1', 'Mistake 2']);
    expect(result.suggestedCategory).toBe('machine');
    expect(result.suggestedLoadMode).toBe('plates_plus_base');
  });

  it('throws friendly error on non-JSON Vision response', () => {
    expect(() => parseVisionJsonResponse('Sorry, I cannot see the image.')).toThrow(
      /non-JSON/i
    );
  });

  it('matches Plate-Loaded Standing Hip Thrust to a hip thrust exercise in catalog', () => {
    const match = matchBestCatalogExercise(
      {
        detectedName: 'Plate-Loaded Standing Hip Thrust',
        suggestedCategory: 'machine',
        suggestedMuscles: ['Glutes'],
      },
      SEED_EXERCISES
    );
    expect(match).toBeDefined();
    expect(match!.name.toLowerCase()).toContain('hip thrust');
  });

  it('verifies API key using x-goog-api-key header (never query param)', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ models: [] }), { status: 200 })
    );

    const res = await testGeminiApiKey('AIzaTestKey123');
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain('key=');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'AIzaTestKey123'
    );
  });

  it('handles HTTP error from testGeminiApiKey and analyzeMachinePhoto', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: { message: 'API key not valid' } }),
        { status: 400 }
      )
    );
    const check = await testGeminiApiKey('bad-key');
    expect(check.ok).toBe(false);
    expect(check.message).toContain('API key not valid');

    await expect(
      analyzeMachinePhoto({
        imageDataUrl: 'data:image/jpeg;base64,AAAA',
        apiKey: '',
        model: 'gemini-3.8-flash',
      })
    ).rejects.toThrow(/No Gemini API key/i);
  });
});
