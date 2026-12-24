import type { QuizAnswers } from './quizData';

/**
 * THE heat rule. Plan text, meter, PDF, calendar file and paid modules all read it from here.
 *
 * No veterinary body publishes one exact limit for French Bulldogs, so the steps are a cautious choice:
 * - Every Frenchie: shorter from 70F, no exercise from 80F. (UK Brachycephalic Working Group 2021: some
 *   flat-faced breeds overheat from 21C, which is 70F.)
 * - Dogs at higher risk: each step comes 10F earlier, so no exercise from 70F. (PDSA: no exercise at all on hot
 *   days for a dog that is old, young, overweight, unwell or has breathing difficulties.)
 */
export type HeatRule = { strict: boolean; shorterFromF: number; noExerciseFromF: number };
export type HeatZone = 'ok' | 'shorter' | 'no-exercise';

/** True only when the owner told us so: main concern, or something tapped in the breathing check. */
export function hasBreathingTrouble(a: Pick<QuizAnswers, 'concern' | 'breathing'>): boolean {
  const b = a.breathing;
  return a.concern === 'breathing' || (b?.sound !== undefined && b.sound !== 'quiet') || b?.exercise === 'tires' || b?.heat === true;
}

export type HeatAnswers = Pick<QuizAnswers, 'concern' | 'breathing'> & Partial<Pick<QuizAnswers, 'lifeStage' | 'bodyCondition' | 'health'>>;

/** Breathing trouble, a body score of 7 to 9, a puppy, a senior, or a dog that is pregnant, nursing or ill. */
export function atHigherHeatRisk(a: HeatAnswers): boolean {
  return hasBreathingTrouble(a) || (a.bodyCondition ?? 0) >= 7 || a.lifeStage === 'puppy' || a.lifeStage === 'senior' || a.health === 'special';
}

export function heatRule(a: HeatAnswers): HeatRule {
  return atHigherHeatRisk(a)
    ? { strict: true, shorterFromF: 60, noExerciseFromF: 70 }
    : { strict: false, shorterFromF: 70, noExerciseFromF: 80 };
}

export const toC = (f: number) => Math.round(((f - 32) * 5) / 9);
const both = (f: number) => `${f}°F (${toC(f)}°C)`;

/** The rule in one line. Used word for word wherever the app mentions a heat limit. */
export function heatRuleText(rule: HeatRule): string {
  return `Heat rule${rule.strict ? ' for a Frenchie with breathing trouble, extra weight or illness, and for puppies and seniors' : ''}: from ${both(rule.shorterFromF)}, short and slow outings only. From ${both(rule.noExerciseFromF)}, no exercise, just a few minutes outside for the toilet. In humid weather or strong sun, be stricter.`;
}

export function heatZone(rule: HeatRule, tempF: number): HeatZone {
  return tempF >= rule.noExerciseFromF ? 'no-exercise' : tempF >= rule.shorterFromF ? 'shorter' : 'ok';
}

export const HEAT_ZONE_TEXT: Record<HeatZone, { label: string; message: string }> = {
  ok: {
    label: 'Normal walk',
    message: 'A normal walk is usually fine. A cool day is not a guarantee, so stop if breathing gets loud.',
  },
  shorter: {
    label: 'Short and slow only',
    message: 'Keep it short, slow and in the shade. No running or rough play. Turn back if breathing gets loud or your dog lags behind.',
  },
  'no-exercise': {
    label: 'No exercise',
    message: 'No walks or play outside. A few minutes for the toilet, then back to a cool room with water.',
  },
};

export const OVERHEATING_FIRST_AID =
  'Overheating signs: panting that does not settle, heavy drooling, wobbling, vomiting. Start cooling now with cool water over the body and a fan, keep water away from the nose and mouth, then go to an emergency vet, still cooling on the way.';
