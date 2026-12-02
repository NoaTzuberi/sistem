# AI drafts on production, free tier, anonymized payload (2026-12-02)

## What was sent before (audit)
- Training: exact age, height and weight (rounded), sex, goal / activity / muscle-focus / equipment / recovery ids,
  training days, experience, and three free-text answers (favourite exercises, exercises to improve, recovery notes)
  with only emails and phone numbers removed (≤ 500 chars).
- Nutrition: exact age, height, weight, sex, goals, training days, target weight + weeks, diet / restriction ids, meals
  per day, every nutrition free text (≤ 500 chars, emails / phones removed), the calculation incl. BMR / TDEE.
- Both: the coach's library (exercise families / her food list) under aliases, the split config, RAG passages.
  Never sent: name, email, ids, birth date, photos, logs.

## What is sent now (all modes)
- Training (`AiTraineeProfile`): age range (e.g. 25–34), sex, goals, training days, activities, muscle focus,
  equipment, injury / limitation flags, experience (option ids), `limitations` = her recovery text sanitized (≤ 200).
  Dropped: exact age, height, weight, favourite / to-improve texts.
- Nutrition (`AiNutritionProfile`): age range, goals, training days, weeks left of her weight goal, diet / restriction
  ids, meals per day, her food texts sanitized (≤ 200 each); calculation without BMR / TDEE. Dropped: exact age,
  height, weight, sex, target weight.
- Sanitizer `features/ai/aiPrivacy.ts`: URLs, emails, phones (7+ digits), dates (numeric, with Hebrew / English month
  names), years, known names (hers, her coach's account + display name, with Hebrew prefixes), "my name is / שמי /
  קוראים לי …". A pattern pass, not a guarantee. Session length: onboarding doesn't ask it, so nothing to send.
- Prompts bumped (training-plan-v5, nutrition-plan-v3). Older stored drafts are shown in the new shape.

## Switch
`AI_MODE` = off | free_anonymized | paid (`config/aiMode.ts`). `AI_PAID_TIER=true` = paid when AI_MODE is unset.
Unset: off in production, free_anonymized in dev. Unknown value → off. render.yaml: `AI_MODE: free_anonymized`
(AI_PAID_TIER entry removed). `.env.example` documented.

## Coach
- One-time notice in the AI sheet (`useAiFirstUseNotice`, per browser): "הטיוטה נוצרת בעזרת AI של Google. לא נשלחים
  שם, פרטי קשר או תמונות של המתאמנת." (DRAFT).
- Review before publishing: confirmed — a draft only loads into an editable draft plan; publishing is the coach's.
- "What the AI was given" panels show the new fields; their note describes the anonymized payload (DRAFT).

## Docs
PRD §5.6, §8 and §14 ("AI data" item; the paid tier stays a before-launch item). There is no privacy page in the
apps yet (PRD §14 "Legal") — nothing to update there.

## How to test
- `npm test` (new: `ai/__tests__/aiPrivacy.test.ts`, `config/__tests__/aiMode.test.ts`; updated payload tests),
  `npm run lint`, `npm run build`.
- Checked against real Gemini on dev (new code on a temporary local port): draft ready, prompt v5, stored profile
  keys = ageRange, gender, goals, trainingDays, preferredActivities, muscleFocus, equipment, recoveryFlags, experience.

## Known issues
- The free tier may still use what is sent (health-related answers, without identity) — part of the legal review.
- The notice is per browser (localStorage), not per account.
- Restart the local dev server (`npm run dev:server`) to pick up the change; it isn't running in watch mode.
