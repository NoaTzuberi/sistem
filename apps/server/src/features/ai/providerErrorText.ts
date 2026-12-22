// What may leave the provider code about a failed call: Google's HTTP status, its error status
// (e.g. INVALID_ARGUMENT) and its message — scrubbed and cut to 200 characters. Logged on every
// failure and shown to the admin only. Never the key, the prompt or anything about the trainee.

export const PROVIDER_ERROR_MAX_CHARS = 200;

const SCRUBBERS: [RegExp, string][] = [
  // Google API keys (AIza…) and any long token-looking run.
  [/AIza[\w-]{10,}/g, '[key]'],
  [/\b(?:key|api[_-]?key|token)=[^\s&"']+/gi, '[key]'],
  // Long runs that mix letters and digits look like tokens / ids (plain words like generate_content_free_tier_requests stay).
  [/\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{32,}\b/g, '[redacted]'],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'],
  // Google sometimes quotes a part of the request ("…at 'contents[0].parts[0].text' (…)"): drop quoted values.
  [/"[^"]{40,}"/g, '"…"'],
];

export function scrubProviderText(text: string): string {
  let clean = text.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of SCRUBBERS) clean = clean.replace(pattern, replacement);
  return clean.length > PROVIDER_ERROR_MAX_CHARS ? `${clean.slice(0, PROVIDER_ERROR_MAX_CHARS - 1)}…` : clean;
}

/** "400 INVALID_ARGUMENT: <Google's message>", sanitized, ≤ 200 chars. */
export function describeProviderFailure(httpStatus: number, googleStatus: string | undefined, message: string | undefined): string {
  const head = [String(httpStatus), googleStatus].filter(Boolean).join(' ');
  return scrubProviderText(message ? `${head}: ${message}` : head);
}
