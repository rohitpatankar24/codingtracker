const { COMPLEXITY_LADDER } = require('../utils/complexityLadder');

// gemini-2.5-flash was retired for new API keys (Google's API itself
// returns a 404 pointing here) — gemini-3.6-flash is the current
// equivalent. Overridable via GEMINI_MODEL without touching this file, in
// case Google moves the goalposts again.
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const SYSTEM_PROMPT = `You are a careful algorithms reviewer judging a submitted solution's
WORST-CASE TIME COMPLEXITY for a friendly coding challenge between peers.

Respond with ONLY a JSON object of this exact shape:
{"complexity": "<one of the allowed values>", "justification": "<one sentence, under 30 words>"}

Allowed values for "complexity" (choose the single best match, do not invent others):
${COMPLEXITY_LADDER.join(', ')}

Rules:
- Judge the dominant term of the worst-case time complexity with respect to the input size.
- If the code is incomplete, does not compile/parse, or you cannot determine complexity with
  reasonable confidence, respond with {"complexity": null, "justification": "<why>"}.
- Do not include markdown, code fences, or any text outside the JSON object.`;

// Returns { complexity, justification, error }. Never throws — a bad or
// missing API key, a network hiccup, or a malformed model response should
// show up as a visible "complexity unavailable" state in the UI, not crash
// the request that triggered it.
async function analyzeComplexity(code, language) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { complexity: null, justification: null, error: 'GEMINI_API_KEY is not configured' };
  }
  if (!code || !code.trim()) {
    return { complexity: null, justification: null, error: 'No code provided' };
  }

  const userPrompt = `Language: ${language || 'unspecified'}\n\nCode:\n${code}`;

  try {
    const res = await fetch(`${API_BASE}/${MODEL}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        generationConfig: {
          temperature: 0.1, // favor consistency over creativity for a classification task
          maxOutputTokens: 200,
          response_mime_type: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      return { complexity: null, justification: null, error: `Gemini API responded ${res.status}: ${bodyText.slice(0, 200)}` };
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return { complexity: null, justification: null, error: 'Gemini returned no content' };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return { complexity: null, justification: null, error: 'Could not parse Gemini\u2019s response as JSON' };
    }

    if (parsed.complexity && !COMPLEXITY_LADDER.includes(parsed.complexity)) {
      // Model didn't follow the constrained list — treat as "couldn't classify"
      // rather than silently accepting an unranked value.
      return {
        complexity: null,
        justification: parsed.justification || null,
        error: `Gemini returned an unrecognized complexity: "${parsed.complexity}"`,
      };
    }

    return { complexity: parsed.complexity || null, justification: parsed.justification || null, error: null };
  } catch (err) {
    return { complexity: null, justification: null, error: err.message || 'Gemini request failed' };
  }
}

module.exports = { analyzeComplexity };
