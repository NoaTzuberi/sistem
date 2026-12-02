# AI status on /api/health + refusal logs (2026-12-02)

## Why production still refused
Refused before Gemini (no "[ai]" lines) = `aiUnavailableReason()`: either GEMINI_API_KEY is empty on the service, or
AI_MODE resolves to `off` (not set on the service — a render.yaml `value` reaches the service only through a Blueprint
sync — or a value the old parser didn't accept). The health status below tells which.

## Changes
- `GET /api/health` → `{ ok, ai: { mode, keyConfigured, model, fallbackModel, available, refused } }`
  (`refused` = `missing_key` | `mode_off` | null). Names and booleans only.
- One log line per refused request: `[ai] refused: <missing_key|mode_off> (mode=…, key=set|missing, from=coach_request|onboarding|client)`.
  Not logged for the coach screen's polling (GET …/latest).
- One line at every server start: `[ai] mode=… key=set|missing model=… → on | off (<reason>)`.
- AI_MODE parsing: trimmed, case-insensitive, hyphens / spaces = `_`, surrounding quotes dropped
  (`"Free-Anonymized"` → free_anonymized); unknown → off with a warning. AI_PAID_TIER the same way (`TRUE` = paid).
  NODE_ENV only decides the default when AI_MODE is unset (production → off). GEMINI_API_KEY is trimmed.
- Tests: health (status, no key in the body), the refusal line, the lenient parser.

## Check on production
- Browser: https://sistem-api-duca.onrender.com/api/health → `ai.available: true`, `mode: "free_anonymized"`,
  `keyConfigured: true`.
- Render → sistem-api → Events: "Deploy live" with this commit; Logs after the start: the `[ai] mode=` line.
