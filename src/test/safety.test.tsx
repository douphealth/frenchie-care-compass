/**
 * One block per safety error found on 2026-12-24. Each of these would have failed on the old version.
 */
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jsPDF from 'jspdf';
import App from '@/App';
import Index from '@/pages/Index';
import ResultsScreen from '@/components/ResultsScreen';
import CalorieCard from '@/components/results/CalorieCard';
import BoasScorecard from '@/components/results/BoasScorecard';
import HeatStressMeter from '@/components/results/HeatStressMeter';
import { boasScore } from '@/lib/clinical';
import { pickProducts } from '@/lib/affiliateCatalog';
import { BreathingNotes, DogDetails, lbToKg, parseDogDetails, weightBucket } from '@/lib/dogDetails';
import { dailyFood } from '@/lib/feeding';
import { heatRule, heatRuleText } from '@/lib/heat';
import { buildIcs } from '@/lib/icsGenerator';
import { EMERGENCY_NOW } from '@/lib/offerConfig';
import { generatePDF } from '@/lib/pdfGenerator';
import { includedPremiumPages } from '@/lib/pdfOutline';
import { generatePlan } from '@/lib/planGenerator';
import { quizSteps, QuizAnswers } from '@/lib/quizData';
import { parseQuizAnswers } from '@/lib/quizValidation';
import { EMERGENCY_CARD_PRICE_USD, PAYMENT_LINKS, VAULT_PLUS_CARD_PRICE_USD, VAULT_PRICE_USD } from '@/lib/stripeConfig';
import { buildVaultPack } from '@/lib/vaultPack';

const EMERGENCY_LINE = 'If the tongue or gums are blue, grey or purple now, or your dog has collapsed, go to an emergency vet immediately.';
const base: QuizAnswers = { lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'wellness', activityLevel: 'moderate', environment: ['house'] };
const noop = () => {};

const values = (id: string) => quizSteps.find((s) => s.id === id)!.options.map((o) => o.value);
const subsets = (all: string[]) => Array.from({ length: 2 ** all.length - 1 }, (_, i) => all.filter((_v, j) => (i + 1) & (1 << j)));

/** Every answer the quiz can give. */
function* everyDog(environments: string[][]): Generator<QuizAnswers> {
  for (const lifeStage of values('lifeStage')) for (const weight of values('weight')) for (const concern of values('concern'))
    for (const activityLevel of values('activityLevel')) for (const environment of environments)
      for (let bodyCondition = 1; bodyCondition <= 9; bodyCondition++) yield { lifeStage, weight, bodyCondition, concern, activityLevel, environment };
}

const kcalOf = (text: string) => [...text.matchAll(/about (\d+) kcal a day, for/g)].map((m) => m[1]);
const cupsOf = (text: string) => [...text.matchAll(/about ((?:\d+ )?\d+(?:\/\d)?) cups? a day/gi)].map((m) => m[1]);
const planText = (a: QuizAnswers) => generatePlan(a).flatMap((s) => s.items).join('\n');
const vaultText = (a: QuizAnswers) => { const v = buildVaultPack(a); return [...v.modules.flatMap((m) => m.items), ...v.program.weeks.flatMap((w) => w.actions)].join('\n'); };
const cardText = (a: QuizAnswers) => {
  const el = document.createElement('div');
  el.innerHTML = renderToStaticMarkup(<CalorieCard answers={a} onUpdate={noop} />);
  return {
    kcal: el.querySelector('[data-testid=card-kcal]')?.textContent ?? null,
    cups: el.querySelector('[data-testid=card-cups]')?.textContent?.replace(/ cups?$/, '') ?? null,
    all: el.textContent ?? '',
  };
};

async function pdfText(a: QuizAnswers, tier: 'free' | 'premium') {
  let raw = '';
  // Keep the text of the file instead of downloading it.
  const api = jsPDF.API as unknown as Record<string, unknown>;
  api.save = function save(this: jsPDF) { raw = this.output(); return this; };
  // jsdom has no canvas. The pictures are not what is tested here.
  api.addImage = function addImage(this: jsPDF) { return this; };
  vi.stubGlobal('fetch', vi.fn(async () => ({ blob: async () => new Blob(['x']) })));
  vi.stubGlobal('Image', class { width = 1; height = 1; onload = noop; set src(_v: string) { queueMicrotask(() => this.onload()); } });
  URL.createObjectURL = () => 'blob:x';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: noop, drawImage: noop } as unknown as RenderingContext as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AA==');
  await generatePDF(generatePlan(a), a, { tier, includeEmergencyCard: false, program: tier === 'premium' ? buildVaultPack(a).program : null });
  return [...raw.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)].map((m) => m[1].replace(/\\([()\\])/g, '$1')).join(' ').replace(/\s+/g, ' ');
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  vi.spyOn(console, 'error').mockImplementation(noop);
  window.scrollTo = noop as typeof window.scrollTo;
});
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('1. one food amount everywhere', () => {
  it('card = plan text = paid modules for every answer combination', () => {
    let dogs = 0; let numbers = 0;
    const cards = new Map<string, ReturnType<typeof cardText>>();
    for (const a of everyDog(subsets(values('environment')))) {
      dogs++;
      // The card does not read concern or environment, so it is drawn once per remaining combination.
      const key = [a.lifeStage, a.weight, a.bodyCondition, a.activityLevel].join();
      if (!cards.has(key)) cards.set(key, cardText(a));
      const card = cards.get(key)!;
      const expectKcal = card.kcal === null ? [] : [card.kcal];
      const expectCups = card.cups === null ? [] : [card.cups];
      const plan = planText(a); const vault = vaultText(a);
      if (String([kcalOf(plan), kcalOf(vault), cupsOf(plan), cupsOf(vault)]) !== String([expectKcal, expectKcal, expectCups, expectCups])) {
        expect({ a, plan: [kcalOf(plan), cupsOf(plan)], vault: [kcalOf(vault), cupsOf(vault)] }).toEqual({ a, plan: [expectKcal, expectCups], vault: [expectKcal, expectCups] });
      }
      if (card.kcal) numbers++;
    }
    expect(dogs).toBe(3 * 3 * 5 * 3 * 15 * 9);
    expect(numbers).toBe(2 * 3 * 5 * 3 * 15 * 6); // adults and seniors with a body score of 4 to 9
  }, 120_000);

  it('the same holds with real weights, food labels and puppy ages', () => {
    let checked = 0;
    for (const lifeStage of ['puppy', 'adult']) for (const lb of [4, 8, 11.5, 17, 24.3, 31]) for (const kcalPerCup of [undefined, 280, 412])
      for (const ageWeeks of lifeStage === 'puppy' ? [8, 12, 17, 18, 30, 51] : [undefined]) for (const bodyCondition of [4, 5, 8]) {
        const a = { ...base, lifeStage, weightKg: lbToKg(lb), weight: weightBucket(lbToKg(lb)), kcalPerCup, ageWeeks, bodyCondition } as QuizAnswers;
        const card = cardText(a);
        for (const text of [planText(a), vaultText(a)]) {
          expect(kcalOf(text)).toEqual(card.kcal ? [card.kcal] : []);
          expect(cupsOf(text)).toEqual(card.cups ? [card.cups] : []);
        }
        if (card.kcal) checked++;
      }
    expect(checked).toBeGreaterThan(50);
  });

  it('free and paid PDF show the card numbers', async () => {
    const dogs: QuizAnswers[] = [];
    for (const lifeStage of ['adult', 'puppy']) for (const weight of values('weight')) for (const activityLevel of ['low', 'active']) for (const bodyCondition of [2, 5, 9]) dogs.push({ ...base, lifeStage, weight, activityLevel, bodyCondition });
    dogs.push({ ...base, lifeStage: 'puppy', ageWeeks: 14, weightKg: 5.5, weightUnit: 'kg', kcalPerCup: 390 }, { ...base, weightKg: 12.4, kcalPerCup: 300 });
    for (const a of dogs) {
      const card = cardText(a);
      const free = await pdfText(a, 'free'); const paid = await pdfText(a, 'premium');
      expect(free.length).toBeGreaterThan(2000);
      const once = (v: string | null) => (v === null ? [] : [v]);
      expect({ a, k: [...new Set(kcalOf(free))], c: [...new Set(cupsOf(free))] }).toEqual({ a, k: once(card.kcal), c: once(card.cups) });
      expect({ a, k: [...new Set(kcalOf(paid))], c: [...new Set(cupsOf(paid))] }).toEqual({ a, k: once(card.kcal), c: once(card.cups) });
      if (card.kcal === null) expect(`${free} ${paid}`).not.toMatch(/about \d+ kcal/);
    }
  }, 180_000);

  it('the three dogs from the report get one answer', () => {
    expect(cardText({ ...base, lifeStage: 'senior', weight: 'over28', activityLevel: 'low' })).toMatchObject({ kcal: '580', cups: '1 5/8' });
    expect(cardText({ ...base, lifeStage: 'senior', bodyCondition: 9 })).toMatchObject({ kcal: '480', cups: '1 3/8' });
    expect(cardText({ ...base, lifeStage: 'puppy', weight: 'under20', activityLevel: 'active' })).toMatchObject({ kcal: null, cups: null });
  });

  it('says that cups depend on the food label', () => {
    expect(cardText(base).all).toMatch(/if your food has 350 kcal per cup\. Foods differ a lot, so check the label/);
    expect(cardText({ ...base, kcalPerCup: 400 }).all).toMatch(/your food at 400 kcal per cup/);
  });
});

describe('2. no number without the facts', () => {
  const everyText = (a: QuizAnswers) => `${cardText(a).all}\n${planText(a)}\n${vaultText({ ...a, concern: 'diet' })}`;

  it.each<[string, DogDetails]>([
    ['nothing', {}], ['only the age', { ageWeeks: 14 }], ['only the weight', { weightKg: 5 }],
    ['7 weeks old', { ageWeeks: 7, weightKg: 1.5 }], ['6 lb typed as kg', { ageWeeks: 9, weightKg: 12 }],
  ])('puppy with %s gets no kcal amount', (_n, details) => {
    const text = everyText({ ...base, lifeStage: 'puppy', ...details });
    expect(text).not.toMatch(/about \d+ kcal/i);
    expect(text).not.toMatch(/\d cups? a day/);
    expect(text).toMatch(/ask your vet/i);
  });

  it('names what is missing', () => {
    expect(dailyFood({ ...base, lifeStage: 'puppy' })).toMatchObject({ status: 'needs-info', needs: ['age', 'weight'] });
    expect(dailyFood({ ...base, lifeStage: 'puppy', ageWeeks: 12 })).toMatchObject({ needs: ['weight'] });
  });

  it.each<[string, Partial<QuizAnswers>]>([
    ['very thin adult', { bodyCondition: 3 }], ['pregnant, nursing or ill', { health: 'special' }],
    ['heavy puppy', { lifeStage: 'puppy', ageWeeks: 20, weightKg: 9, bodyCondition: 8 }], ['adult of 3 kg', { weightKg: 3 }],
  ])('%s gets no number', (_n, patch) => {
    expect(everyText({ ...base, ...patch } as QuizAnswers)).not.toMatch(/about \d+ kcal/i);
  });

  it('uses the real weight of an adult when given', () => {
    expect(cardText({ ...base, weightKg: 9 }).kcal).not.toBe(cardText({ ...base, weightKg: 13 }).kcal);
    expect(cardText({ ...base, weightKg: 9, weightUnit: 'kg' }).all).toMatch(/9 kg \(19\.8 lb\), the weight you entered/);
    expect(cardText(base).all).toMatch(/a typical 24 lb dog, because you chose 20 to 28 lb/);
  });

  it('lets the owner of a puppy add age and weight on the card', () => {
    const onUpdate = vi.fn();
    render(<CalorieCard answers={{ ...base, lifeStage: 'puppy' }} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText(/age in weeks/i), { target: { value: '14' } });
    fireEvent.click(screen.getByRole('button', { name: 'kg' }));
    fireEvent.change(screen.getByLabelText(/weight today/i), { target: { value: '5,5' } });
    fireEvent.click(screen.getByRole('button', { name: /update the food amount/i }));
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ ageWeeks: 14, weightKg: 5.5, weightUnit: 'kg' }));
  });
});

describe('3. one heat rule', () => {
  const allNotes: (BreathingNotes | undefined)[] = [undefined, { sound: 'quiet' }, { sound: 'snoring' }, { exercise: 'tires' }, { heat: true }];

  it('every heat limit in every text is the rule, for every combination', async () => {
    let dogs = 0;
    for (const a0 of everyDog([['house'], ['hot'], ['cold'], ['apartment', 'hot']])) for (const breathing of a0.bodyCondition === 5 ? allNotes : [undefined]) {
      const a = { ...a0, breathing }; dogs++;
      const rule = heatRule(a);
      const line = heatRuleText(rule);
      const plan = planText(a); const vault = vaultText(a);
      const ics = buildIcs(a).replace(/\\([,;\\])/g, '$1');
      if (!plan.includes(line) || !vault.includes(line)) throw new Error(`rule missing: ${JSON.stringify(a)}`);
      // Take the rule out. No other heat limit may be left. 45F is the coat advice for cold days.
      const rest = `${plan}\n${vault}\n${ics}`.split(line).join('').match(/\d+\s*°\s*[FC]/g)?.filter((t) => !/^45/.test(t)) ?? [];
      if (rest.length) throw new Error(`other limit ${rest} for ${JSON.stringify(a)}`);
    }
    expect(dogs).toBeGreaterThan(4000);
  }, 120_000);

  it.each<[string, Partial<QuizAnswers>, boolean]>([
    ['general wellness', {}, false], ['quiet breathing', { breathing: { sound: 'quiet', exercise: 'normal' } }, false],
    ['breathing concern', { concern: 'breathing' }, true], ['snoring', { breathing: { sound: 'snoring' } }, true],
    ['struggles in heat', { breathing: { heat: true } }, true],
  ])('%s: strict = %s', (_n, patch, strict) => {
    const rule = heatRule({ ...base, ...patch } as QuizAnswers);
    expect(rule).toEqual(strict ? { strict, shorterFromF: 60, noExerciseFromF: 70 } : { strict, shorterFromF: 70, noExerciseFromF: 80 });
  });

  it('the meter shows the rule and says "no exercise" at 78F for a breathing dog', () => {
    render(<HeatStressMeter answers={{ concern: 'breathing' }} />);
    expect(screen.getByText(heatRuleText(heatRule({ concern: 'breathing' })))).toBeInTheDocument();
    const slider = screen.getByRole('slider');
    for (let i = 0; i < 13; i++) fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuenow', '78');
    expect(screen.getByTestId('heat-zone')).toHaveTextContent('No exercise');
  });

  it('the PDF carries the same rule', async () => {
    const a = { ...base, concern: 'breathing', environment: ['hot'] };
    const text = await pdfText(a, 'premium');
    expect(text).toMatch(/from 70\D{1,4}F \(21\D{1,4}C\), no exercise/i);
    expect((text.match(/\b(\d{2})\D{0,3}F\b/g) ?? []).map((t) => t.slice(0, 2)).filter((n) => !['60', '70', '45'].includes(n))).toEqual([]);
  }, 60_000);
});

describe('4. nothing is answered for the owner', () => {
  it('starts with no breathing answer and no note', () => {
    render(<BoasScorecard onChange={noop} />);
    screen.getAllByRole('button').forEach((b) => expect(b).toHaveAttribute('aria-pressed', 'false'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.queryByTestId('vet-notes')).not.toBeInTheDocument();
    expect(boasScore(undefined)).toEqual({ level: 'none', reasons: [] });
  });

  it('repeats only what was tapped', () => {
    render(<BoasScorecard value={{ exercise: 'tires' }} onChange={noop} />);
    expect(within(screen.getByTestId('vet-notes')).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Tires or needs to stop sooner than other dogs']);
  });

  it('asks for the body score and health instead of assuming them', async () => {
    const slow = { timeout: 8000 }; // The steps slide in. A busy machine needs more than the default second.
    render(<Index />);
    fireEvent.click(screen.getByRole('button', { name: /get my free plan/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Adult/ }, slow));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^General Wellness/ }, slow));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^20 to 28 lb/ }, slow));
    const next = () => screen.getByRole('button', { name: /^Next/ });
    screen.getAllByRole('button', { name: /^Body score/ }).forEach((b) => expect(b).toHaveAttribute('aria-pressed', 'false'));
    expect(next()).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /^Body score 5/ }));
    expect(next()).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(next()).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/exact weight today/i), { target: { value: 'abc' } });
    expect(next()).toBeDisabled();
  }, 30_000);
});

describe('5. emergency signs', () => {
  it('uses the exact free line', () => { expect(EMERGENCY_NOW).toBe(EMERGENCY_LINE); });

  it.each(['/', '/account', '/payment-success', '/terms'])('shows the line on %s', async (path) => {
    window.history.replaceState(null, '', path);
    await act(async () => { render(<App />); });
    expect(screen.getByTestId('emergency-now')).toHaveTextContent(EMERGENCY_LINE);
    window.history.replaceState(null, '', '/');
  });

  it('prints the line in the free PDF', async () => {
    expect(await pdfText(base, 'free')).toContain(EMERGENCY_LINE);
  }, 60_000);

  it.each([true, false])('works both ways: EMERGENCY_GUIDES_FREE = %s', async (free) => {
    vi.resetModules();
    vi.doMock('@/lib/offerConfig', () => ({ EMERGENCY_GUIDES_FREE: free, EMERGENCY_NOW }));
    const { default: Results } = await import('@/components/ResultsScreen');
    const { COMPARISON_FEATURES } = await import('@/lib/comparisonFeatures') as unknown as Record<string, { name?: string; free: unknown }[]>;
    const { default: Now } = await import('@/components/EmergencyNow');
    render(<><Now /><Results plan={generatePlan(base)} answers={base} onUpdate={noop} onStartOver={noop} onUpgrade={noop} /></>);
    expect(screen.getByTestId('emergency-now')).toHaveTextContent(EMERGENCY_LINE);
    expect(screen.queryAllByTestId('free-emergency-guides')).toHaveLength(free ? 1 : 0);
    expect(screen.queryAllByRole('button', { name: 'Emergency red-flag checklist' })).toHaveLength(free ? 0 : 1);
    expect(screen.queryAllByRole('button', { name: 'When to call the vet' })).toHaveLength(free ? 0 : 1);
    if (COMPARISON_FEATURES) expect(COMPARISON_FEATURES.filter((f) => /emergency|call the vet/i.test(JSON.stringify(f))).every((f) => f.free === free)).toBe(true);
    expect(includedPremiumPages('free', false, free)).toEqual(free ? ['emergency-reference', 'vet-guide'] : []);
    vi.doUnmock('@/lib/offerConfig');
    vi.resetModules();
  });
});

describe('smaller promises', () => {
  const root = resolve(__dirname, '../..');

  it('gives one duration everywhere', () => {
    const files = ['index.html', 'src/pages/Index.tsx', 'src/pages/PaymentSuccess.tsx', 'src/components/LandingHero.tsx', 'src/components/ExitIntentPopup.tsx'].map((f) => readFileSync(resolve(root, f), 'utf8')).join('\n');
    expect(files).not.toMatch(/60[- ]seconds?|about a minute|5[- ]question|5 quick/i);
  });

  it('never suggests a probiotic, and every "because" is a real answer', () => {
    for (const a of everyDog(subsets(values('environment')))) {
      if (a.bodyCondition !== 5) continue;
      for (const p of pickProducts(a)) {
        expect(p.id).not.toContain('probiotic');
        if (p.id === 'slow-feeder') expect(a.concern).toBe('diet');
        if (/breathing/.test(p.because ?? '')) expect(a.concern).toBe('breathing');
        if (/hot climate/.test(p.because ?? '')) expect(a.environment).toContain('hot');
      }
    }
    expect(pickProducts(base).every((p) => p.because === undefined)).toBe(true);
  });

  it('keeps the tab icons small', () => {
    const size = ['favicon.ico', 'favicon.png', 'apple-touch-icon.png'].reduce((n, f) => n + statSync(resolve(root, 'public', f)).size, 0);
    expect(size).toBeLessThan(60_000);
  });

  it('did not touch prices or payment links', () => {
    expect([VAULT_PRICE_USD, EMERGENCY_CARD_PRICE_USD, VAULT_PLUS_CARD_PRICE_USD]).toMatchInlineSnapshot(`
      [
        "7.99",
        "4.99",
        "12.98",
      ]
    `);
    Object.values(PAYMENT_LINKS).forEach((url) => expect(url).toMatch(/^https:\/\/buy\.stripe\.com\//));
  });
});

describe('plans saved by the old version', () => {
  const saved = (answers: Partial<QuizAnswers>, extra = {}) => localStorage.setItem('frenchie_profile_v1', JSON.stringify({
    answers: { ...base, ...answers }, plan: [{ icon: 'x', title: 'Personalized Feeding Plan', items: ['about 648 kcal/day, about 1⅞ cups a day'] }], step: 4, screen: 'results', ...extra,
  }));

  it('open on the results with the new numbers', async () => {
    saved({ lifeStage: 'senior', weight: 'over28', activityLevel: 'low' });
    render(<MemoryRouter><Index /></MemoryRouter>);
    expect(await screen.findByTestId('card-kcal')).toHaveTextContent('580');
    expect(document.body.textContent).not.toContain('648');
  });

  it('a saved puppy opens, loses the old number and asks for age and weight', async () => {
    saved({ lifeStage: 'puppy', weight: 'under20' });
    render(<MemoryRouter><Index /></MemoryRouter>);
    expect(await screen.findByTestId('card-no-number')).toHaveTextContent(/age in weeks and weight today/);
    fireEvent.change(screen.getByLabelText(/age in weeks/i), { target: { value: '14' } });
    fireEvent.change(screen.getByLabelText(/weight today/i), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: /update the food amount/i }));
    const kcal = screen.getByTestId('card-kcal').textContent!;
    expect(kcalOf(document.body.textContent!)).toEqual([kcal]);
    expect(JSON.parse(localStorage.getItem('frenchie_profile_v1')!).answers).toMatchObject({ ageWeeks: 14, weight: 'under20' });
  });

  it('an unfinished quiz does not keep the body score nobody chose', async () => {
    localStorage.setItem('frenchie_profile_v1', JSON.stringify({ answers: { ...base, activityLevel: '', environment: [] }, plan: [], step: 2, screen: 'quiz' }));
    render(<MemoryRouter><Index /></MemoryRouter>);
    (await screen.findAllByRole('button', { name: /^Body score/ })).forEach((b) => expect(b).toHaveAttribute('aria-pressed', 'false'));
  });

  it('parses old and new answers, and drops junk', () => {
    expect(parseQuizAnswers(base)).toEqual(base);
    expect(parseQuizAnswers({ ...base, weightKg: 11, ageWeeks: 'x', breathing: { sound: 'howling' } })).toEqual({ ...base, weightKg: 11 });
    expect(parseDogDetails(null)).toEqual({});
  });

  it('results screen renders without any of the new fields', () => {
    render(<ResultsScreen plan={generatePlan(base)} answers={base} onUpdate={noop} onStartOver={noop} onUpgrade={noop} />);
    expect(screen.getByTestId('card-kcal')).toBeInTheDocument();
  });
});
