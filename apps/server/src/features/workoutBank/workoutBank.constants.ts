// The workout bank (Dec 29): ready workouts — Sistem's (system, the admin's) and each coach's own.
// Ids only; labels live in @sistem/shared copy.

export const TEMPLATE_SCOPE_IDS = ['system', 'coach'] as const;
export const TEMPLATE_STATUS_IDS = ['draft', 'published'] as const;

export const BANK_LOCATION_IDS = ['gym', 'home'] as const;
/** Only for location home: no equipment (bodyweight) or home gear (bands, TRX, dumbbells, bottles). */
export const BANK_HOME_EQUIPMENT_IDS = ['none', 'home_gear'] as const;
export const BANK_SUBCATEGORY_IDS = ['lower', 'upper', 'full_body', 'glutes', 'legs', 'core', 'back', 'aerobic', 'warmup'] as const;
export const BANK_LEVEL_IDS = ['beginner', 'experienced', 'any'] as const;
export const BANK_EQUIPMENT_IDS = ['barbell', 'smith', 'machines', 'cables', 'dumbbells', 'bands', 'loop_band', 'trx', 'bottles', 'bench', 'none'] as const;
export const BANK_FOCUS_IDS = ['glutes', 'legs', 'core', 'posterior', 'unilateral', 'power', 'stability', 'glute_finisher'] as const;
/** interval = EMOM-style rounds (work / rest per station); amrap = blocks of as many rounds as possible. */
export const BANK_CIRCUIT_KIND_IDS = ['interval', 'amrap', 'warmup'] as const;

export const MAX_BANK_TITLE_LENGTH = 80;
export const MAX_BANK_TEXT_LENGTH = 400;
export const MAX_OWN_TEMPLATES = 300;
