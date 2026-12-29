export const ROUTES = {
  // The Overview (coach dashboard design) — where a signed-in coach lands.
  HOME: '/',
  LOGIN: '/login',
  STATS: '/stats',
  TRAINEES: '/trainees',
  TRAINEE: '/trainees/:traineeId',
  /** A trainee whose coaching ended — read-only (the list's archive filter). */
  ARCHIVED_TRAINEE: '/archive/:traineeId',
  PLAN: '/trainees/:traineeId/plans/:planId',
  // Nutrition (Phase 13a): the coach's food list, templates and numbers, and each
  // trainee's nutrition plan builder.
  NUTRITION: '/nutrition',
  NUTRITION_FOODS: '/nutrition/foods',
  NUTRITION_TEMPLATES: '/nutrition/templates',
  NUTRITION_SETTINGS: '/nutrition/settings',
  TRAINEE_NUTRITION: '/trainees/:traineeId/nutrition',
  // Phase 12b: the exercise library by family — review patterns, families, primaries.
  EXERCISES: '/exercises',
  // The workout bank (Dec 29): Sistem's ready workouts + hers; a new / own one opens in its editor.
  WORKOUT_BANK: '/workout-bank',
  WORKOUT_BANK_NEW: '/workout-bank/new',
  WORKOUT_BANK_EDIT: '/workout-bank/:templateId/edit',
  // Her settings: what her trainees see about her (payment links).
  SETTINGS: '/settings',
  // Accounts: the admin's coach list, and the one-time "set password" link a new coach opens.
  ADMIN_COACHES: '/admin/coaches',
  SET_PASSWORD: '/set-password',
  // Forgot password (coach / admin): ask for a link → the emailed link opens the reset screen.
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
} as const;

export const TRAINEE_TABS = ['onboarding', 'plans', 'nutrition', 'logs', 'metrics', 'achievements'] as const;
export type TraineeTab = (typeof TRAINEE_TABS)[number];
export const DEFAULT_TRAINEE_TAB: TraineeTab = 'onboarding';
/** The trainee page keeps its open tab in the URL, so links can point at one. */
export const TRAINEE_TAB_PARAM = 'tab';

/** The trainees list keeps its status filter in the URL, so the sidebar can link to "waiting". */
export const TRAINEE_FILTER_PARAM = 'filter';

export function traineesPath(filter?: string): string {
  return filter ? `${ROUTES.TRAINEES}?${TRAINEE_FILTER_PARAM}=${filter}` : ROUTES.TRAINEES;
}

/** Router state for a trainee's Plans tab: open the "new plan" week picker right away. */
export const NEW_PLAN_STATE = { newPlan: true } as const;
/** The same, with the picker on "from the AI draft" (the quick view's AI strip). */
export const AI_PLAN_STATE = { newPlan: true, ai: true } as const;
/** The same, with the picker in "duplicate last week" mode (the plan builder's header). */
export const DUPLICATE_WEEK_STATE = { newPlan: true, duplicate: true } as const;

export function traineePath(traineeId: string, tab?: TraineeTab): string {
  const path = `${ROUTES.TRAINEES}/${traineeId}`;
  return tab && tab !== DEFAULT_TRAINEE_TAB ? `${path}?${TRAINEE_TAB_PARAM}=${tab}` : path;
}

export function archivedTraineePath(traineeId: string): string {
  return `/archive/${traineeId}`;
}

export function planPath(traineeId: string, planId: string): string {
  return `${ROUTES.TRAINEES}/${traineeId}/plans/${planId}`;
}

export function nutritionBuilderPath(traineeId: string): string {
  return `${ROUTES.TRAINEES}/${traineeId}/nutrition`;
}

export function bankEditPath(templateId: string): string {
  return `/workout-bank/${templateId}/edit`;
}
