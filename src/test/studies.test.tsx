/** Health sentences compared with published guidelines on 2026-12-24. The old wording must not come back. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BasedOn from '@/components/results/BasedOn';
import { buildEmergencyGuides } from '@/lib/emergencyGuides';
import { buildFocusProgram } from '@/lib/focusProgram';
import { heatRule } from '@/lib/heat';
import { generatePlan } from '@/lib/planGenerator';
import { buildPremiumModules } from '@/lib/premiumContent';
import { quizSteps, QuizAnswers } from '@/lib/quizData';
import { BASED_ON, BASED_ON_INTRO } from '@/lib/sources';

const base: QuizAnswers = { lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'wellness', activityLevel: 'moderate', environment: ['house', 'hot', 'cold'] };
const values = (id: string) => quizSteps.find((s) => s.id === id)!.options.map((o) => o.value);
const all: string[] = [];
for (const lifeStage of values('lifeStage')) for (const concern of values('concern')) for (const bodyCondition of [2, 5, 8]) for (const weight of ['20-28', 'over28']) {
  const a = { ...base, lifeStage, concern, bodyCondition, weight };
  all.push([...generatePlan(a).flatMap((s) => s.items), ...buildPremiumModules(a).flatMap((m) => m.items), ...buildEmergencyGuides(a).flatMap((m) => m.items), ...buildFocusProgram(a).weeks.flatMap((w) => w.actions)].join('\n'));
}
const text = all.join('\n');

describe('health advice and its sources', () => {
  it('uses the stricter heat rule for every dog the PDSA names', () => {
    const strict = (patch: Partial<QuizAnswers>) => heatRule({ ...base, ...patch }).strict;
    expect(strict({})).toBe(false);
    expect([{ lifeStage: 'puppy' }, { lifeStage: 'senior' }, { bodyCondition: 7 }, { health: 'special' as const }, { concern: 'breathing' }].map(strict)).toEqual([true, true, true, true, true]);
    expect(strict({ bodyCondition: 6 })).toBe(false);
  });

  it.each([
    ['five minutes per month of age', /5 minutes of exercise per month/i], ['baths kept to every 2 to 3 weeks', /every 2( to |-)3 weeks unless|no more than every 2/i],
    ['lilies, which are not toxic to dogs', /\(lilies/i], ['5 seconds on the pavement', /5 seconds/i], ['a safe time below freezing', /15 to 20 minutes when it is below/i],
    ['teeth 3 to 4 times a week', /3 to 4 times per week/i], ['blood tests for food allergy', /serum allergy panels/i], ['parasite prevention only in spring', /restart parasite prevention/i],
    ['checkups every 6 months as common for the breed', /common for this breed/i], ['protein targets without a source', /22–2[68]%|18–22%/],
  ])('no longer says: %s', (_n, old) => { expect(text).not.toMatch(old); });

  it('says what the sources say', () => {
    for (const now of [/once a week with a mild shampoo/, /cannot show a food allergy/, /Leptospirosis/, /for 7 seconds/, /every day with dog toothpaste/, /no pain relief from glucosamine/, /flat board/]) expect(text).toMatch(now);
  });

  it('names the sources and does not claim a vet has read it', () => {
    render(<BasedOn />);
    expect(screen.getByText(BASED_ON_INTRO)).toHaveTextContent(/No veterinarian has reviewed this app/);
    fireEvent.click(screen.getByText(/Show the \d+ guidelines and studies/));
    expect(screen.getAllByRole('link')).toHaveLength(BASED_ON.length);
    expect(new Set(BASED_ON.map((s) => s.url)).size).toBe(BASED_ON.length);
    expect(BASED_ON.every((s) => s.url.startsWith('https://') && s.use.length > 5)).toBe(true);
    expect(`${text} ${JSON.stringify(BASED_ON)}`).not.toMatch(/petmd|(reviewed|approved|checked) by (a |our )?vet/i);
  });
});
