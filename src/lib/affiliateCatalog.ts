import { QuizAnswers } from './quizData';
import { hasBreathingTrouble } from './heat';

export type AffiliateProduct = {
  id: string;
  title: string;
  badge: string;
  why: string;
  url: string;
  emoji: string;
  warning?: boolean;
  /** The answer this pick comes from. Missing means it is a general pick, and the page says so. */
  because?: string;
};

const DEFAULT_AMAZON_TAG = (import.meta.env.VITE_AMAZON_TAG as string | undefined)?.trim() || 'papalex-ff-20';

/** Appends an Amazon Associates `tag=` parameter to Amazon URLs when configured. */
export function withAmazonTag(rawUrl: string, tag: string = DEFAULT_AMAZON_TAG): string {
  const cleanTag = tag.trim();
  if (!cleanTag) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (!/(^|\.)amazon\.com$/i.test(parsed.hostname)) return rawUrl;
    parsed.searchParams.set('tag', cleanTag);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const CATALOG: Record<string, AffiliateProduct> = {
  slowFeeder: {
    id: 'slow-feeder',
    title: 'Slow-Feeder Bowl (Maze Pattern)',
    badge: 'For fast eaters',
    why: 'Slows down a dog that gulps its food. Skip it if your dog already eats calmly. Regurgitation after meals needs a vet, not a bowl.',
    url: 'https://www.amazon.com/s?k=outward+hound+slow+feeder',
    emoji: '🥣',
  },
  yHarness1: {
    id: 'y-harness-1',
    title: 'Y-Shaped Front-Clip Harness',
    badge: 'Harness, not a collar',
    why: 'A Y-shaped front sits on the chest, so the leash does not pull on the throat.',
    url: 'https://www.amazon.com/s?k=ruffwear+front+range+harness',
    emoji: '🦺',
  },
  yHarness2: {
    id: 'y-harness-2',
    title: 'Padded No-Pull Y-Harness',
    badge: 'Padded chest plate',
    why: 'A padded chest plate spreads the pull across the chest instead of the throat.',
    url: 'https://www.amazon.com/s?k=julius+k9+harness',
    emoji: '🐶',
  },
  coolingVest: {
    id: 'cooling-vest',
    title: 'Evaporative Cooling Vest',
    badge: 'For warm days',
    why: 'A wet vest can make a dog feel cooler. It does not make hot-weather exercise safe, and it is not a treatment for heatstroke.',
    url: 'https://www.amazon.com/s?k=ruffwear+swamp+cooler',
    emoji: '🥶',
  },
  collarWarning: {
    id: 'collar-warning',
    title: 'Never use a neck collar for walks',
    badge: 'Safety note',
    why: 'Flat-faced dogs already work harder to breathe. A leash on a neck collar presses on the throat when the dog pulls.',
    url: 'https://www.akc.org/expert-advice/lifestyle/choosing-the-right-dog-harness/',
    emoji: '🚫',
    warning: true,
  },
};

/** Each pick names the answer behind it. With no matching answer we show general picks without a reason. */
export function pickProducts(answers: QuizAnswers, amazonTag: string = DEFAULT_AMAZON_TAG): AffiliateProduct[] {
  const out: AffiliateProduct[] = [];
  const add = (because: string, ...items: AffiliateProduct[]) => items.forEach((p) => out.push({ ...p, because }));

  if (hasBreathingTrouble(answers)) add('you told us about breathing', CATALOG.collarWarning, CATALOG.yHarness1);
  if (answers.concern === 'pulling') add('you chose leash training', CATALOG.collarWarning, CATALOG.yHarness1, CATALOG.yHarness2);
  if (answers.concern === 'diet') add('you chose diet and weight', CATALOG.slowFeeder);
  if (answers.environment?.includes('hot')) add('you live in a hot climate', CATALOG.coolingVest);

  if (out.length === 0) out.push(CATALOG.yHarness1);

  const seen = new Set<string>();
  return out
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .map((p) => ({ ...p, url: withAmazonTag(p.url, amazonTag) }));
}

export const TELEHEALTH_URL =
  'https://www.vetster.com/en/?utm_source=frenchyfab&utm_medium=care-compass';
