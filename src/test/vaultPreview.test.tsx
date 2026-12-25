import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import VaultPages, { ProgramWeeks, shownPages } from '@/components/results/VaultPages';
import { buildFocusProgram } from '@/lib/focusProgram';
import { dailyFood } from '@/lib/feeding';
import { REFUND_DAYS, refundLine } from '@/lib/offerTerms';
import { publicFocusTitle, publicFocusWeeks } from '@/lib/publicFocus';
import { quizSteps, QuizAnswers } from '@/lib/quizData';
import { paintPage, vaultPages } from '@/lib/vaultPreview';

const dog: QuizAnswers = { lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'diet', activityLevel: 'moderate', environment: ['house'] };

/** Remembers what is written on the canvas. Every letter is 5 units wide. */
function fakeContext() {
  const words: string[] = [];
  const ctx = new Proxy({ words } as Record<string, unknown>, {
    get: (t, key: string) => key === 'words' ? words
      : key === 'measureText' ? (s: string) => ({ width: s.length * 5 })
      : key === 'fillText' ? (s: string) => { words.push(s); }
      : t[key] ?? (() => {}),
    set: (t, key: string, v) => { t[key] = v; return true; },
  });
  return ctx as unknown as CanvasRenderingContext2D & { words: string[] };
}
const wordsOn = (answers: QuizAnswers, title: string) => {
  const ctx = fakeContext();
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  const [page] = vaultPages([title], answers, ctx);
  paintPage(page, canvas, 420);
  return { text: ctx.words.join(' '), canvas };
};

afterEach(() => vi.restoreAllMocks());

describe('pictures of the Vault pages', () => {
  it('finds all three pages for every life stage, weight and worry', () => {
    const values = (id: string) => quizSteps.find((s) => s.id === id)!.options.map((o) => o.value);
    for (const lifeStage of values('lifeStage')) for (const weight of values('weight')) for (const concern of values('concern')) {
      const answers = { ...dog, lifeStage, weight, concern };
      const titles = shownPages(answers).map((p) => p.title);
      expect(vaultPages(titles, answers, fakeContext()).map((p) => p.title)).toEqual(titles);
    }
  });

  it("shows this dog's own food number, the one the plan uses", () => {
    const food = dailyFood(dog);
    if (food.status !== 'ok') throw new Error('expected a number');
    expect(wordsOn(dog, 'Custom Feeding Chart & Portions').text).toContain(`about ${food.kcal} kcal a day`);
    expect(shownPages(dog)[0].note).toContain(String(food.kcal));
  });

  it('paints an A4 page at the asked width', () => {
    const { canvas } = wordsOn(dog, 'Vet Visit Prep Sheets');
    expect([canvas.width, canvas.height]).toEqual([420, 594]);
  });

  it('leaves the pictures out, without an error, where a browser has no canvas', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<VaultPages answers={dog} />);
    await vi.waitFor(() => expect(screen.queryByText(/real pages of your Vault PDF/)).toBeNull());
  });
});

describe('the paid program beside the button', () => {
  it('uses the real program and week titles, and none of the paid steps', () => {
    for (const { value } of quizSteps.find((s) => s.id === 'concern')!.options) {
      const real = buildFocusProgram({ ...dog, concern: value });
      expect(publicFocusTitle(value)).toBe(real.title);
      expect(publicFocusWeeks(value)).toEqual(real.weeks.map((w) => w.title));
      const { container, unmount } = render(<ProgramWeeks concern={value} />);
      for (const step of real.weeks.flatMap((w) => w.actions)) expect(container.textContent).not.toContain(step);
      unmount();
    }
  });
});

describe('refund days', () => {
  it('come from one constant', () => {
    expect(refundLine()).toBe(refundLine(REFUND_DAYS));
    expect(refundLine().includes(`within ${REFUND_DAYS} days`)).toBe(REFUND_DAYS !== null);
  });
});
