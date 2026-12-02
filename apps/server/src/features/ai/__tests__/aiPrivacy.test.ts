import { describe, it, expect } from 'vitest';
import { AI_FREE_TEXT_MAX_LENGTH, ageInYears, ageRange, sanitizeFreeText } from '../aiPrivacy';

// What leaves for the AI provider (AI_MODE free_anonymized / paid): her own words with personal details removed.

describe('sanitizeFreeText', () => {
  it('removes emails, URLs and phone numbers', () => {
    expect(sanitizeFreeText('Write maya.t@example.com, see https://x.io/a or www.site.co.il, call 054-123-4567 / +972 54 123 4567')).toBe(
      'Write [removed], see [removed] or [removed] call [removed] / [removed]',
    );
  });

  it('removes dates and years, in numbers and with month names (Hebrew and English)', () => {
    expect(sanitizeFreeText('ניתוח ב-12/03/2024 ושוב 3.5.23')).toBe('ניתוח ב-[removed] ושוב [removed]');
    expect(sanitizeFreeText('ילדתי ב-5 במרץ, נפצעתי באוגוסט 2021')).toBe('ילדתי ב-[removed], נפצעתי [removed]');
    expect(sanitizeFreeText('surgery on 12 March 2021, again March 3rd and in 2019')).toBe('surgery on [removed], again [removed] and in [removed]');
  });

  it('removes the names we know (hers, her coach) and any "my name is …"', () => {
    expect(sanitizeFreeText('Maya: back pain. Dana knows', { knownNames: ['Maya Cohen', 'Dana'] })).toBe('[removed]: back pain. [removed] knows');
    expect(sanitizeFreeText('ולמאיה כואב הגב', { knownNames: ['מאיה'] })).toBe('[removed] כואב הגב');
    expect(sanitizeFreeText('my name is Shira, sore knee')).toBe('[removed], sore knee');
    expect(sanitizeFreeText('קוראים לי שירה, כאב בברך')).toBe('[removed], כאב בברך');
  });

  it('keeps training words and numbers', () => {
    const text = 'lower back pain, 3x10 squats max 60-80 kg, postpartum 6 months, blood pressure';
    expect(sanitizeFreeText(text)).toBe(text);
    expect(sanitizeFreeText('מרץ ואנרגיה טובים, כאב בכתף')).toBe('מרץ ואנרגיה טובים, כאב בכתף');
  });

  it('caps the length and drops text that is empty or only removals', () => {
    const long = 'a'.repeat(AI_FREE_TEXT_MAX_LENGTH + 50);
    expect(sanitizeFreeText(long)).toHaveLength(AI_FREE_TEXT_MAX_LENGTH + 1);
    expect(sanitizeFreeText(long)?.endsWith('…')).toBe(true);
    expect(sanitizeFreeText('   ')).toBeUndefined();
    expect(sanitizeFreeText(undefined)).toBeUndefined();
    expect(sanitizeFreeText('maya@example.com')).toBeUndefined();
  });
});

describe('ageRange', () => {
  it('sends a band, never the age', () => {
    expect([17, 18, 24, 25, 34, 35, 44, 50, 64, 65, 80].map(ageRange)).toEqual([
      'under 18', '18–24', '18–24', '25–34', '25–34', '35–44', '35–44', '45–54', '55–64', '65+', '65+',
    ]);
  });

  it('computes age on the birthday', () => {
    const now = new Date('2026-10-07T12:00:00Z');
    expect(ageInYears(new Date('1995-10-07T00:00:00Z'), now)).toBe(31);
    expect(ageInYears(new Date('1995-10-08T00:00:00Z'), now)).toBe(30);
  });
});
