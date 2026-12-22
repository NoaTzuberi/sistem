// Sign up / log in / password reset. DRAFT Hebrew of the English placeholders (phase-15 report).
export const he = {
  // From the approved login design (docs/phase-reports/design-login.md).
  tagline: 'האימון שלך. הקצב שלך. המאמנת שלך.',
  loginTitle: 'התחברות',
  registerTitle: 'יצירת חשבון',
  forgotTitle: 'שכחתי סיסמה',
  resetTitle: 'איפוס סיסמה',
  name: 'שם',
  namePlaceholder: 'השם המלא שלך',
  email: 'אימייל',
  password: 'סיסמה',
  passwordPlaceholder: 'הזיני את הסיסמה שלך',
  newPasswordPlaceholder: 'לפחות 8 תווים',
  confirmPassword: 'אימות סיסמה',
  confirmPasswordPlaceholder: 'הזיני שוב את הסיסמה',
  passwordVisible: 'הסתרת סיסמה',
  passwordHidden: 'הצגת סיסמה',
  passwordsMatch: 'הסיסמאות תואמות ✓',
  passwordsMismatch: 'הסיסמאות לא תואמות',
  forgotLink: 'שכחת סיסמה?',
  forgotShort: 'שכחתי',
  loginButton: 'התחברות',
  rememberMe: 'זכור אותי', // DRAFT
  rememberMeHint: 'תישארי מחוברת 90 יום מהשימוש האחרון', // DRAFT
  registerButton: 'יצירת חשבון',
  noAccount: 'אין לך חשבון?',
  registerLink: 'הרשמה',
  // Social sign-in — hidden until Phase 5c (SOCIAL_AUTH_ENABLED). Button wording is a PLACEHOLDER.
  socialDivider: 'או',
  continueWithGoogle: 'המשך עם Google',
  continueWithApple: 'המשך עם Apple',
  // Owner's wording (docs/phase-reports/design-coach-link.md). Opens the coach's web dashboard.
  coachDashboardLink: 'מאמנת? לכניסה לדשבורד',
  haveAccount: 'כבר יש לך חשבון?',
  loginLink: 'התחברות',
  forgotIntro: 'הזיני את האימייל של החשבון ונשלח לך קישור לאיפוס הסיסמה.',
  sendResetLink: 'שליחת קישור לאיפוס',
  backToLogin: 'חזרה להתחברות',
  resetSentTitle: 'נשלח אלייך מייל', // owner's wording (design group 4); the line under it is the server's text
  passwordUpdated: 'הסיסמה עודכנה', // DRAFT (owner 2026-11-07): the toast after a reset, in the app
  resetLinkInvalid: 'הקישור לאיפוס חסר או לא תקין. בקשי קישור חדש כדי להמשיך.',
  requestNewLink: 'בקשת קישור חדש',
  newPassword: 'סיסמה חדשה',
  resetButton: 'איפוס סיסמה',
  loginFailed: 'ההתחברות נכשלה. נסי שוב.',
  registerFailed: 'ההרשמה נכשלה. נסי שוב.',
  somethingWrong: 'משהו השתבש. נסי שוב.',
  // Owner's wording (2026-11-08), DRAFT: sign-up with an address that already has an account.
  emailTaken: 'כבר יש חשבון עם המייל הזה',
  emailTakenLogin: 'להתחברות',
  errors: {
    nameRequired: 'יש להזין שם.',
    emailInvalid: 'הזיני כתובת אימייל תקינה.',
    passwordTooShort: 'הסיסמה חייבת להכיל לפחות {min} תווים.',
    passwordRequired: 'יש להזין סיסמה.',
    passwordsDiffer: 'הסיסמאות לא תואמות',
  },
} as const;
