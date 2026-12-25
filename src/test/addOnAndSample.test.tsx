/** The add-on carries the name the buyer sees at Stripe, and the pages shown before buying say that they are a sample. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type jsPDF from 'jspdf';
import PremiumUpsell from '@/components/PremiumUpsell';
import VaultPages, { shownPages } from '@/components/results/VaultPages';
import { drawPlanPages } from '@/lib/pdfGenerator';
import { generatePlan } from '@/lib/planGenerator';
import type { QuizAnswers } from '@/lib/quizData';
import { EMERGENCY_CARD_NAME } from '@/lib/stripeConfig';
import PaymentSuccess from '@/pages/PaymentSuccess';

const dog: QuizAnswers = { lifeStage: 'adult', weight: '20-28', bodyCondition: 5, concern: 'diet', activityLevel: 'moderate', environment: ['house'] };
const src = resolve(__dirname, '..');

/** Records what is written on which page and how large, instead of making a PDF. */
function pagesOf(includeEmergencyCard: boolean, tier: 'free' | 'premium' = 'premium') {
  const pages: { text: string; pt: number; y: number }[][] = [[]];
  let pt = 10;
  const doc = new Proxy({}, {
    get: (_t, key: string) => key === 'addPage' ? () => { pages.push([]); }
      : key === 'setFontSize' ? (n: number) => { pt = n; }
      : key === 'splitTextToSize' ? (s: string, mm: number) => {
        // Helvetica bold is about 0.56 em wide on average.
        const fit = Math.floor(mm / (pt * 0.3528 * 0.56)); const lines: string[] = []; let line = '';
        for (const w of s.split(' ')) { if (line && `${line} ${w}`.length > fit) { lines.push(line); line = w; } else line = line ? `${line} ${w}` : w; }
        return [...lines, line];
      }
      : key === 'text' ? (s: string | string[], _x: number, y: number) => { pages[pages.length - 1].push({ text: [s].flat().join(' '), pt, y }); }
      : () => {},
  }) as unknown as jsPDF;
  drawPlanPages(doc, { heroImgPng: '', faceImg: '', pawImg: '' }, generatePlan(dog), dog, { tier, includeEmergencyCard });
  return pages;
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); window.history.replaceState(null, '', '/'); });

describe('the $4.99 add-on', () => {
  it('has the Stripe name', () => {
    expect(EMERGENCY_CARD_NAME).toBe('Frenchie Emergency Red-Flag Checklist');
  });

  it('is offered under that name, with a plain explanation, and stays visible beside the total', () => {
    render(<PremiumUpsell answers={dog} onSkip={() => {}} />);
    const box = screen.getByRole('button', { name: new RegExp(`ADD: ${EMERGENCY_CARD_NAME}`) });
    expect(box).toHaveTextContent('+$4.99');
    expect(box).toHaveTextContent('emergency card in large type for your fridge');
    expect(box).toHaveTextContent('Stripe and your receipt show it under this name');
    expect(box).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(box);
    expect(box).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByText(`Care Vault $7.99 + ${EMERGENCY_CARD_NAME} $4.99`)).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Get the full Care Vault — $12.98' })).toHaveLength(2);
  });

  it('is named on the page after payment only when it was bought', async () => {
    const paid = (card: boolean) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      paid: true, refunded: false, sessionId: 'cs_test_1', email: null, includeEmergencyCard: card, answers: dog,
    }), { headers: { 'content-type': 'application/json' } })));
    for (const card of [true, false]) {
      paid(card);
      window.history.replaceState(null, '', '/payment-success?session_id=cs_test_1&via=email');
      const { container, unmount } = render(<MemoryRouter><PaymentSuccess /></MemoryRouter>);
      await waitFor(() => expect(container.textContent).toContain('Vault unlocked'));
      expect(container.textContent!.includes(`Your order also includes the ${EMERGENCY_CARD_NAME}`)).toBe(card);
      unmount();
      localStorage.clear();
    }
  });

  it('is one page of the PDF, in large type, under the same name, and listed in the contents', () => {
    const pages = pagesOf(true);
    const own = pages.filter((p) => p.some((t) => t.text === EMERGENCY_CARD_NAME));
    expect(own).toHaveLength(1);
    const lines = own[0].filter((t) => t.pt === 18 && t.text !== EMERGENCY_CARD_NAME);
    expect(lines).toHaveLength(5);
    expect(Math.max(...lines.map((t) => t.y))).toBeLessThan(297 - 22);
    expect(own[0].map((t) => t.text).join(' ')).toContain('Do not give human medication');
    expect(pages[1].some((t) => t.text === `${EMERGENCY_CARD_NAME} (for your fridge)`)).toBe(true);
    expect(Math.max(...pages[1].filter((t) => t.pt === 7 && t.text.startsWith('DISCLAIMER')).map((t) => t.y))).toBeLessThan(297 - 14 - 14);
  });

  it('is in nobody else\'s PDF', () => {
    expect(JSON.stringify(pagesOf(false))).not.toContain(EMERGENCY_CARD_NAME);
    expect(JSON.stringify(pagesOf(true, 'free'))).not.toContain(EMERGENCY_CARD_NAME);
  });

  it('is nowhere called by its old name', () => {
    const files: string[] = [];
    const walk = (d: string) => readdirSync(d).forEach((n) => { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== 'test') walk(p); } else if (/\.tsx?$/.test(n)) files.push(p); });
    walk(src);
    expect(files.filter((f) => /'[^']*emergency fridge card|ADD: One-page emergency/i.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});

describe('the pages that can be read before buying', () => {
  it('say that they are a sample: on each picture, in its name and under them', () => {
    render(<VaultPages answers={dog} />);
    expect(screen.getAllByText('Sample')).toHaveLength(3);
    for (const page of shownPages(dog)) expect(screen.getByRole('button', { name: `Sample page: ${page.name.toLowerCase()}. Look closer` })).toBeInTheDocument();
    expect(screen.getByText(/^Free sample: three real pages of your Vault PDF/)).toBeInTheDocument();
  });

  it('are three, and never the weekly program', () => {
    expect(shownPages(dog).map((p) => p.title)).toEqual(['Custom Feeding Chart & Portions', 'Seasonal Care Calendar', 'Vet Visit Prep Sheets']);
    const app = ['components/results/VaultPages.tsx', 'lib/vaultPreview.ts', 'components/PremiumUpsell.tsx', 'components/results/VaultPricing.tsx'].map((f) => readFileSync(resolve(src, f), 'utf8')).join('\n');
    expect(app).not.toMatch(/import\s+\{[^}]*buildFocusProgram/);
  });
});
