import { plural } from '@sistem/shared';

// Her own workouts (Dec 22; redesigned from docs/design/trainee-activities.html). Called "אימון" everywhere, not
// "פעילות" (owner). The prototype's wording and the owner's are his; the rest is DRAFT for the owner.
export const he = {
  // Entry points.
  freeMenuOption: 'אימון קבוע / חד-פעמי',
  addButton: '+ אימון',
  addAria: 'הוספת אימון',
  sectionEyebrow: 'EXTRA',
  sectionTitle: 'אימונים נוספים',
  sectionEmpty: 'פילאטיס, יוגה, שחייה… הוסיפי את מה שאת עושה מחוץ לתוכנית, והוא יופיע כאן.',

  // Step 1: the picker.
  pickTitle: 'איזה אימון?',
  fromQuestionnaire: 'מהשאלון שלך',
  moreTypes: 'עוד אימונים',
  stepOf: 'שלב {step} מתוך 2',

  // Step 2: the details.
  editTitle: 'עריכת אימון',
  heroLabel: 'האימון',
  change: 'החלפה',
  otherLabel: 'איזה אימון?',
  nameLabel: 'שם (לא חובה)',
  placeLabel: 'מקום / סטודיו',
  noteLabel: 'הערה (לא חובה)',
  timeSection: 'זמן האימון',
  timeLabel: 'שעה',
  durationLabel: 'משך',
  durationChip: '{count}′',
  durationAria: plural({ one: 'דקה אחת', two: '2 דקות', other: '{count} דקות' }),
  frequencyLabel: 'אימון קבוע או חד-פעמי?',
  once: 'חד-פעמי',
  recurring: 'אימון קבוע',
  dateLabel: 'תאריך',
  daysLabel: 'באילו ימים?',
  endDateLabel: 'עד תאריך (לא חובה)',
  save: 'שמירה',
  cancel: 'ביטול',
  saveError: 'לא הצלחנו לשמור. נסי שוב.',
  pickType: 'בחרי איזה אימון',
  pickDays: 'בחרי לפחות יום אחד',

  // Details sheet.
  markDone: 'סימון כבוצע',
  markNotDone: 'בוצע · ביטול הסימון',
  edit: 'עריכה',
  delete: 'מחיקה',
  stopSeries: 'הפסקת הסדרה',
  doneFutureHint: 'אפשר לסמן כבוצע ביום האימון.',
  externalChip: 'חיצוני',
  everyWeek: 'כל שבוע',
  recurringAria: 'אימון קבוע',
  addedByTrainee: 'נוסף ע״י המתאמנת',

  // Scope questions.
  editScopeTitle: 'לערוך את האימון הקבוע',
  editOnlyThis: 'רק הפעם',
  editFromNow: 'מעכשיו והלאה',
  deleteScopeTitle: 'למחוק את האימון?',
  deleteOnlyThis: 'רק הפעם',
  deleteSeries: 'את כל הסדרה',
  deleteOnceTitle: 'למחוק את האימון?',
  deleteOnceText: 'הוא ייעלם מהשבוע שלך.',
  deleteSeriesConfirmTitle: 'למחוק את כל הסדרה?',
  deleteSeriesConfirmText: 'כל הימים שלה יימחקו, גם מהעבר.',
  deleteConfirm: 'מחיקה',
  stopTitle: 'להפסיק את הסדרה?',
  stopText: 'מה שכבר עשית נשאר. מהיום היא לא תופיע יותר.',
  stopConfirm: 'הפסקה',
  actionError: 'זה לא הצליח. נסי שוב.',

  // "My recurring workouts".
  myListTitle: 'האימונים הקבועים שלי',
  myListRow: 'האימונים הקבועים שלי',
  myListIntro: 'מופיעים לבד בשבוע שלך, כל שבוע.',
  myListEmpty: 'אין לך עדיין אימונים קבועים.',
  newRecurring: 'אימון קבוע חדש',
  timesPerWeek: plural({ one: 'פעם אחת בשבוע', two: 'פעמיים בשבוע', other: '{count} פעמים בשבוע' }),
  statusActive: 'פעיל',
  statusPaused: 'מושהה',
  statusEnded: 'הסתיים',
  pause: 'השהיה',
  resume: 'חידוש',
  untilDate: 'עד {date}',
  loading: 'טוען…',
  loadError: 'לא הצלחנו לטעון את האימונים.',
};
