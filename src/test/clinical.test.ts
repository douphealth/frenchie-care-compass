import { describe, expect, it } from 'vitest';
import { boasScore } from '@/lib/clinical';
import { DailyFoodNumbers, dailyFood } from '@/lib/feeding';
import { heatRule, heatZone } from '@/lib/heat';
import { lbToKg } from '@/lib/dogDetails';
import { QuizAnswers } from '@/lib/quizData';

const adult: QuizAnswers = {
  lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'wellness', activityLevel: 'moderate', environment: ['apartment'],
};
const kcal = (a: QuizAnswers) => (dailyFood(a) as DailyFoodNumbers).kcal;
const round10 = (n: number) => Math.round(n / 10) * 10;

describe('food formula against the published factors', () => {
  it('uses 95 kcal x kg^0.75 for an adult (WSAVA, inactive adult)', () => {
    // WSAVA table: a 10 kg inactive adult needs about 534 kcal.
    expect(kcal({ ...adult, weightKg: 10 })).toBe(530);
    expect(kcal(adult)).toBe(round10(95 * lbToKg(24) ** 0.75));
  });

  it('stays inside the AAHA range for inactive or overweight dogs (70 to 84)', () => {
    for (const a of [{ ...adult, bodyCondition: 8 }, { ...adult, activityLevel: 'low' }]) {
      const k = kcal({ ...a, weightKg: 12 }) / 12 ** 0.75;
      expect(k).toBeGreaterThanOrEqual(69);
      expect(k).toBeLessThanOrEqual(85);
    }
  });

  it('uses 3 x RER for a puppy under 4 months and 2 x RER from 4 months (AAHA, Merck)', () => {
    const puppy = { ...adult, lifeStage: 'puppy', weightKg: 6 };
    expect(kcal({ ...puppy, ageWeeks: 17 })).toBe(round10(3 * 70 * 6 ** 0.75));
    expect(kcal({ ...puppy, ageWeeks: 18 })).toBe(round10(2 * 70 * 6 ** 0.75));
  });
});

describe('breathing notes', () => {
  it('treats struggling breathing as urgent and does not invent a grade', () => {
    const result = boasScore({ sound: 'struggling' });
    expect(result.level).toBe('urgent');
    expect(result).not.toHaveProperty('score');
  });
});

describe('heat zones', () => {
  it('starts each zone exactly at the limit', () => {
    const usual = heatRule({ concern: 'wellness' });
    expect([69, 70, 79, 80, 95].map((f) => heatZone(usual, f))).toEqual(['ok', 'shorter', 'shorter', 'no-exercise', 'no-exercise']);
    const strict = heatRule({ concern: 'breathing' });
    expect([59, 60, 69, 70, 78].map((f) => heatZone(strict, f))).toEqual(['ok', 'shorter', 'shorter', 'no-exercise', 'no-exercise']);
  });
});
