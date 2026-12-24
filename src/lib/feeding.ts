import type { QuizAnswers } from './quizData';
import { formatWeight, lbToKg } from './dogDetails';
import { SOURCES, Source } from './sources';

/**
 * THE food calculation. The card, the plan text, the PDF, the paid modules and the
 * 4-week program all call dailyFood(). Do not work out kcal or cups anywhere else.
 *
 * kcal comes first. Cups are only a translation of that kcal number through the kcal per cup
 * on the food label, so they are always shown together with the kcal per cup used.
 *
 * Adults:  95 kcal x kg^0.75, or 80 for low activity or a body score of 7 to 9.
 *          (WSAVA inactive adult = 95. AAHA inactive or obese prone = 70 to 84.)
 * Puppies: 210 kcal x kg^0.75 under 4 months, 140 from 4 months (AAHA and Merck: RER 70 x 3, then x 2).
 */

export const DEFAULT_KCAL_PER_CUP = 350;

export type DailyFood =
  | {
    status: 'ok';
    /** Rounded to 10 kcal. The estimate is not more exact than that. */
    kcal: number;
    /** "1 5/8". Nearest eighth of a cup, worked out from the rounded kcal so owners can check it. */
    cups: string;
    kcalPerCup: number;
    /** True when the owner typed the number from their own food label. */
    kcalPerCupIsYours: boolean;
    meals: number;
    kcalPerMeal: number;
    /** 10% of the day, for treats. */
    treatKcal: number;
    /** False when we only know the weight range. */
    weightIsYours: boolean;
    /** "24 lb (10.9 kg), the weight you entered" */
    basis: string;
    /** Why this factor was used. */
    reason: string;
    sources: Source[];
  }
  | {
    /** We could give a number, but an answer is missing or looks wrong. */
    status: 'needs-info';
    needs: ('age' | 'weight')[];
    message: string;
    meals: number;
  }
  | {
    /** A number from an app would be wrong or unsafe for this dog. */
    status: 'ask-vet';
    message: string;
    meals: number;
  };

export type DailyFoodNumbers = Extract<DailyFood, { status: 'ok' }>;

/** 1.63 -> "1 5/8". Plain characters, so screen, PDF and print show the same thing. */
export function formatCups(cups: number): string {
  const eighths = Math.max(1, Math.round(cups * 8));
  const whole = Math.floor(eighths / 8);
  const frac = ['', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8'][eighths % 8];
  return whole === 0 ? frac : frac ? `${whole} ${frac}` : String(whole);
}

/** "1 cup", "1/2 cup", "1 5/8 cups" */
export function cupWord(cups: string): string {
  return cups === '1' || /^\d\/\d$/.test(cups) ? 'cup' : 'cups';
}

/** Middle of each quiz range, used only when an adult's real weight is not known. */
const TYPICAL_LB: Record<string, number> = { under20: 17, '20-28': 24, over28: 31 };
const RANGE_LABEL: Record<string, string> = { under20: 'under 20 lb', '20-28': '20 to 28 lb', over28: 'over 28 lb' };

export function mealsPerDay(lifeStage: string): number {
  return lifeStage === 'puppy' ? 3 : 2;
}

/**
 * Catches a typing or unit mistake (6 lb entered as 6 kg). This is not a growth chart:
 * the limits are wide on purpose and only decide whether we dare to show a number.
 */
export function weightProblem(lifeStage: string, weightKg: number, ageWeeks?: number): string | null {
  if (lifeStage !== 'puppy') {
    if (weightKg < 5 || weightKg > 25) {
      return `${formatWeight(weightKg)} is unusual for an adult French Bulldog. Check the number and whether it is lb or kg. If it is right, ask your vet how much to feed.`;
    }
    return null;
  }
  if (ageWeeks === undefined) return null;
  const low = Math.max(0.6, 0.1 * ageWeeks);
  const high = Math.min(18, 1.5 + 0.4 * ageWeeks);
  if (weightKg < low || weightKg > high) {
    return `${formatWeight(weightKg)} is unusual for a French Bulldog puppy of ${ageWeeks} weeks. Check the age, the number, and whether it is lb or kg. If it is right, ask your vet how much to feed.`;
  }
  return null;
}

export function dailyFood(a: QuizAnswers): DailyFood {
  const puppy = a.lifeStage === 'puppy';
  const meals = mealsPerDay(a.lifeStage);
  const stop = (message: string): DailyFood => ({ status: 'ask-vet', message, meals });

  if (a.health === 'special') {
    return stop('You said your dog is pregnant, nursing, ill or on a vet diet. The usual formula does not fit, so we do not show a number. Ask your vet how much to feed.');
  }
  if (a.bodyCondition <= 3) {
    return stop(`A body score of ${a.bodyCondition}/9 is underweight. We do not show a number, because low weight needs a cause first. Book a vet visit and ask how much to feed.`);
  }

  let weightKg: number;
  let factor: number;
  let reason: string;
  let basis: string;
  let sources: Source[];

  if (puppy) {
    const needs: ('age' | 'weight')[] = [];
    if (a.ageWeeks === undefined) needs.push('age');
    if (a.weightKg === undefined) needs.push('weight');
    if (needs.length > 0 || a.ageWeeks === undefined || a.weightKg === undefined) {
      const what = needs.length === 2 ? "your puppy's age in weeks and weight today" : needs[0] === 'age' ? "your puppy's age in weeks" : "your puppy's weight today";
      return { status: 'needs-info', needs, meals, message: `To work out a food amount we need ${what}. Until then, use the feeding table on your puppy food, or ask your vet.` };
    }
    if (a.ageWeeks < 8) {
      return stop('Puppies under 8 weeks are still moving from milk to solid food. We do not show a number. Ask your vet or breeder how much to feed.');
    }
    const problem = weightProblem('puppy', a.weightKg, a.ageWeeks);
    if (problem) return { status: 'needs-info', needs: ['age', 'weight'], meals, message: problem };
    if (a.bodyCondition >= 7) {
      return stop(`A body score of ${a.bodyCondition}/9 is heavy for a puppy. Do not put a growing puppy on a diet by yourself. Ask your vet how much to feed.`);
    }
    // Four months is 17.3 weeks, so week 17 still counts as under four months.
    const young = a.ageWeeks <= 17;
    weightKg = a.weightKg;
    factor = young ? 210 : 140;
    basis = `a puppy of ${a.ageWeeks} weeks and ${formatWeight(weightKg, a.weightUnit)}`;
    reason = `${young ? 'Puppies under 4 months need about three times' : 'Puppies over 4 months need about twice'} their resting energy. This changes fast, so weigh your puppy every week and update the number.`;
    sources = [SOURCES.aaha, SOURCES.merck];
  } else {
    if (a.weightKg !== undefined) {
      const problem = weightProblem(a.lifeStage, a.weightKg);
      if (problem) return { status: 'needs-info', needs: ['weight'], meals, message: problem };
      weightKg = a.weightKg;
      basis = `${formatWeight(weightKg, a.weightUnit)}, the weight you entered`;
    } else {
      const lb = TYPICAL_LB[a.weight] ?? 24;
      weightKg = lbToKg(lb);
      basis = `a typical ${lb} lb dog, because you chose ${RANGE_LABEL[a.weight] ?? 'no exact weight'}`;
    }
    const heavy = a.bodyCondition >= 7;
    const low = a.activityLevel === 'low';
    factor = heavy || low ? 80 : 95;
    reason = heavy
      ? `This is already the lower estimate, because a body score of ${a.bodyCondition}/9 is overweight. Do not feed more than this, and ask your vet for a target weight.`
      : low
        ? 'This is the lower estimate, because you said your dog is not very active.'
        : 'This is the estimate for an adult dog with ordinary daily walks.';
    sources = [SOURCES.wsava, SOURCES.aaha, SOURCES.merck];
  }

  const kcal = Math.round((factor * Math.pow(weightKg, 0.75)) / 10) * 10;
  const kcalPerCup = a.kcalPerCup ?? DEFAULT_KCAL_PER_CUP;
  return {
    status: 'ok',
    kcal,
    cups: formatCups(kcal / kcalPerCup),
    kcalPerCup,
    kcalPerCupIsYours: a.kcalPerCup !== undefined,
    meals,
    kcalPerMeal: Math.round(kcal / meals / 5) * 5,
    treatKcal: Math.round(kcal / 10 / 5) * 5,
    weightIsYours: a.weightKg !== undefined,
    basis,
    reason,
    sources,
  };
}

/** The two sentences every surface uses, so the wording and the numbers cannot drift apart. */
export function foodSentences(food: DailyFood): string[] {
  if (food.status !== 'ok') return [food.message];
  const label = food.kcalPerCupIsYours
    ? `with your food at ${food.kcalPerCup} kcal per cup`
    : `if the food has ${food.kcalPerCup} kcal per cup. Check your own label, because foods differ a lot`;
  return [
    `Starting point: about ${food.kcal} kcal a day, for ${food.basis}. Dogs of the same weight can need up to 30% more or less.`,
    `That is about ${food.cups} ${cupWord(food.cups)} a day ${label}.`,
  ];
}
