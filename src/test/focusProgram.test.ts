import { describe, expect, it } from 'vitest';
import { buildFocusProgram } from '@/lib/focusProgram';
import { publicFocusTitle } from '@/lib/publicFocus';
import { formatCups } from '@/lib/feeding';
import { generatePlan } from '@/lib/planGenerator';
import { includedPremiumPages } from '@/lib/pdfOutline';
import type { QuizAnswers } from '@/lib/quizData';

const base: QuizAnswers = {
  lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'breathing', activityLevel: 'moderate', environment: ['apartment'],
};

describe('4-week focus program', () => {
  it.each(['skin', 'pulling', 'diet', 'breathing', 'wellness'])('builds four weeks with vet red flags for %s', (concern) => {
    const program = buildFocusProgram({ ...base, concern });
    expect(program.weeks).toHaveLength(4);
    program.weeks.forEach((w) => expect(w.actions.length).toBeGreaterThanOrEqual(3));
    expect(program.vetNow.length).toBeGreaterThan(0);
    const text = JSON.stringify(program);
    expect(text).not.toMatch(/\d+\s*mg\b/i);
    expect(text.toLowerCase()).not.toContain('diphenhydramine');
  });

  it('changes the diet plan for underweight and overweight dogs', () => {
    const under = buildFocusProgram({ ...base, concern: 'diet', bodyCondition: 3 });
    const over = buildFocusProgram({ ...base, concern: 'diet', bodyCondition: 6 });
    const heavy = buildFocusProgram({ ...base, concern: 'diet', bodyCondition: 8 });
    expect(under.weeks[2].actions.join(' ')).toMatch(/vet check before increasing/i);
    expect(over.weeks[2].actions.join(' ')).toMatch(/reduce each meal by about 10%/i);
    // From 7/9 the estimate is already the lower one.
    expect(heavy.weeks[2].actions.join(' ')).not.toMatch(/reduce/i);
    expect(heavy.weeks[2].actions.join(' ')).toMatch(/ask your vet/i);
  });

  it('uses hot-climate guidance when the dog lives somewhere hot', () => {
    const hot = buildFocusProgram({ ...base, environment: ['hot'] });
    expect(hot.weeks[1].actions.join(' ')).toMatch(/somewhere hot/);
  });

  it('uses the same public teaser title as the paid program', () => {
    for (const concern of ['skin', 'pulling', 'diet', 'breathing', 'wellness']) {
      expect(publicFocusTitle(concern)).toBe(buildFocusProgram({ ...base, concern }).title);
    }
  });

  it('is the first extra page of the paid PDF and never in the free one', () => {
    expect(includedPremiumPages('premium')[0]).toBe('focus-program');
    expect(includedPremiumPages('free')).not.toContain('focus-program');
  });
});

describe('portion math', () => {
  it('formats cups to the nearest eighth', () => {
    expect(formatCups(1.625)).toBe('1 5/8');
    expect(formatCups(0.8)).toBe('3/4');
    expect(formatCups(2)).toBe('2');
    expect(formatCups(0.01)).toBe('1/8');
  });

  it('gives one cup figure for the whole day and none per meal', () => {
    const feeding = generatePlan(base)[0].items.join(' ');
    expect(feeding.match(/\d cups?\b/g)).toHaveLength(1);
    expect(feeding).toMatch(/2 equal meals/);
  });
});
