/** Round 4: the way from the result to the offer, what happens after paying, touch sizes and a light first load. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PremiumUpsell from '@/components/PremiumUpsell';
import PlanResults from '@/components/PlanResults';
import ResultsScreen from '@/components/ResultsScreen';
import JumpLinks, { sectionId } from '@/components/results/JumpLinks';
import { generatePlan } from '@/lib/planGenerator';
import type { QuizAnswers } from '@/lib/quizData';

const root = resolve(__dirname, '../..');
const read = (f: string) => readFileSync(resolve(root, f), 'utf8');
const dog = (over: Partial<QuizAnswers> = {}): QuizAnswers => ({ lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'diet', activityLevel: 'moderate', environment: ['house'], health: 'none', ...over });

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const results = (answers: QuizAnswers) => render(<MemoryRouter><ResultsScreen plan={generatePlan(answers)} answers={answers} onUpdate={() => {}} onStartOver={() => {}} onUpgrade={() => {}} /></MemoryRouter>);

describe('links to the parts of the result', () => {
  it.each(['skin', 'pulling', 'diet', 'breathing', 'general'])('every link leads to a part that exists (%s)', (concern) => {
    const { container } = results(dog({ concern }));
    const links = [...container.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Parts of your plan"] a')];
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const a of links) expect(container.querySelector(a.getAttribute('href')!), a.textContent!).not.toBeNull();
    expect(new Set(links.map((a) => a.getAttribute('href'))).size).toBe(links.length);
  });

  it('names the offer with its price, and leaves it out for owners', () => {
    const plan = generatePlan(dog());
    render(<JumpLinks sections={plan} offer />);
    expect(screen.getByRole('link', { name: 'Full Care Vault, $7.99' })).toHaveAttribute('href', '#pricing');
    cleanup();
    render(<JumpLinks sections={plan} offer={false} />);
    expect(screen.queryByRole('link', { name: /Vault/ })).toBeNull();
  });

  it('gives every part of the plan its own id', () => {
    const plan = generatePlan(dog({ lifeStage: 'puppy' }));
    const { container } = render(<PlanResults sections={plan} />);
    const ids = plan.map((s) => sectionId(s.title));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(container.querySelector('#' + id)).not.toBeNull();
  });
});

describe('beside the buy buttons', () => {
  it('says what happens after paying, on both offers', () => {
    const line = /After paying you come back here, your Vault opens, and we email you a link that opens it again on any device\./;
    results(dog());
    expect(screen.getByText(line)).toBeInTheDocument();
    cleanup();
    render(<PremiumUpsell answers={dog()} onSkip={() => {}} />);
    expect(screen.getAllByText(line)).toHaveLength(2);
  });
});

describe('phone and speed', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : [p]; });

  it('uses no height class that Tailwind does not know', () => {
    for (const f of files(resolve(root, 'src')).filter((f) => /\.tsx$/.test(f) && !/test/.test(f))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bh-13\b/);
  });

  it('asks no other server for fonts, and keeps the pictures of the PDF small', () => {
    expect(read('index.html')).not.toMatch(/fonts\.(googleapis|gstatic)/);
    expect(read('src/index.css').match(/font-display: swap/g)).toHaveLength(2);
    for (const n of ['frenchie-hero', 'frenchie-face', 'paw-icon']) expect(statSync(resolve(root, `src/assets/${n}.webp`)).size).toBeLessThan(40_000);
  });

  it('loads no library the app does not use', () => {
    expect(read('src/App.tsx')).not.toMatch(/react-query|sonner|TooltipProvider/);
  });
});
