import dotenv from "dotenv";
dotenv.config();

// ═══════════════════════════════════════════════════════════════════════════
// ROOT CAUSE & FIX EXPLANATION
// ═══════════════════════════════════════════════════════════════════════════
//
// Keys starting with "AQ." are OAuth2 Bearer tokens (new Google AI Studio
// key format). They CANNOT be sent via the x-goog-api-key header.
//
// The @google/genai SDK's NodeAuth.addKeyHeader() always uses x-goog-api-key,
// which causes HTTP 400 "API key not valid" for AQ. tokens.
//
// Fix: call the Gemini REST API directly using fetch() with the correct
// Authorization: Bearer header.
//
// Note on AQ. token expiry:
//   AQ. tokens from Google AI Studio are short-lived OAuth2 access tokens
//   that expire in ~1 hour. For persistent server use, you have two options:
//
//   Option A (Recommended for production):
//     Get a classic AIza... API key from https://aistudio.google.com/apikey
//     Set GEMINI_API_KEY=AIza... in .env
//     The code below handles both key formats automatically.
//
//   Option B (For OAuth2 / AQ. token usage):
//     Set GOOGLE_GENAI_ACCESS_TOKEN to a fresh token.
//     Implement token refresh via OAuth2 refresh_token flow if needed.
// ═══════════════════════════════════════════════════════════════════════════

const accessToken =
  process.env.GOOGLE_GENAI_ACCESS_TOKEN ||
  process.env.GEMINI_API_KEY;

if (!accessToken) {
  throw new Error(
    [
      "Missing Gemini credentials.",
      "Set one of the following in backend/.env:",
      "  GEMINI_API_KEY=AIza...        ← classic key from https://aistudio.google.com/apikey",
      "  GOOGLE_GENAI_ACCESS_TOKEN=AQ. ← OAuth2 Bearer token (expires in ~1h)",
    ].join("\n")
  );
}

// Detect key type for correct auth header
const isAQToken = accessToken.startsWith("AQ.");
const isClassicKey = accessToken.startsWith("AIza");

const GEMINI_REST_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const MODEL = "gemini-2.0-flash";

/**
 * Builds the correct Authorization header for the Gemini API.
 * - AQ. tokens → Authorization: Bearer <token>
 * - AIza keys  → x-goog-api-key: <key>  (via URL param for simplicity)
 */
function buildAuthHeaders() {
  if (isAQToken) {
    return { Authorization: `Bearer ${accessToken}` };
  }
  // Classic AIza keys work as x-goog-api-key
  return { "x-goog-api-key": accessToken };
}

function buildUrl() {
  const base = `${GEMINI_REST_BASE}/${MODEL}:generateContent`;
  // Classic keys can also be passed as query param as a fallback
  return base;
}

/**
 * Sends a prompt to Gemini and returns the text response.
 *
 * @param {string} question - The user's message
 * @returns {Promise<string>} - The model's text reply
 */
export async function askGemini(question) {
  if (!question || typeof question !== "string" || !question.trim()) {
    throw new Error("question must be a non-empty string");
  }

  const url = buildUrl();
  const authHeaders = buildAuthHeaders();

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: question.trim() }],
      },
    ],
  };

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(requestBody),
    });
  } catch (networkErr) {
    throw new Error(`Network error reaching Gemini API: ${networkErr.message}`);
  }

  const responseText = await response.text();

  if (!response.ok) {
    // Parse and surface actionable errors
    let parsed;
    try { parsed = JSON.parse(responseText); } catch { parsed = null; }

    const status = response.status;
    const reason = parsed?.error?.details?.[0]?.reason ?? "";
    const message = parsed?.error?.message ?? responseText;

    if (status === 400) {
      throw new Error(
        `Gemini 400: API key not valid.\n` +
        `Your AQ. token is being sent incorrectly. Ensure you are using Authorization: Bearer.\n` +
        `Detail: ${message}`
      );
    }
    if (status === 401) {
      if (reason === "API_KEY_SERVICE_BLOCKED") {
        throw new Error(
          `Gemini 401: Token expired or Generative Language API not enabled.\n` +
          `AQ. tokens from Google AI Studio expire in ~1 hour.\n` +
          `→ Get a fresh AQ. token, OR use a classic AIza... API key from:\n` +
          `  https://aistudio.google.com/apikey\n` +
          `Detail: ${message}`
        );
      }
      if (reason === "ACCESS_TOKEN_TYPE_UNSUPPORTED") {
        throw new Error(
          `Gemini 401: AQ. token sent via wrong header (x-goog-api-key).\n` +
          `Use Authorization: Bearer instead.\n` +
          `Detail: ${message}`
        );
      }
      throw new Error(`Gemini 401 Unauthorized: ${message}`);
    }
    throw new Error(`Gemini API error ${status}: ${message}`);
  }

  let data;
  try { data = JSON.parse(responseText); } catch {
    throw new Error(`Gemini returned non-JSON response: ${responseText}`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (text === undefined || text === null) {
    throw new Error(
      `Unexpected Gemini response shape: ${JSON.stringify(data)}`
    );
  }

  return text;
}