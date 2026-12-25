import { quizSteps, QuizAnswers } from './quizData';

/**
 * One quiz answer carried by a link, so an article about breathing can open the plan with
 * "Breathing" already chosen: ?worry=breathing
 *
 * Names and values are the quiz's own (quizData.ts). Anything else is ignored. Weight, age, body score and
 * health are never read from a link. The answer is taken out of the address as soon as it is read.
 */
export type LinkQuestion = 'lifeStage' | 'concern' | 'activityLevel' | 'environment';
export type LinkAnswer = { question: LinkQuestion; value: string };

const NAMES = new Map<string, LinkQuestion>([
  ['worry', 'concern'],
  ['concern', 'concern'],
  ['lifeStage', 'lifeStage'],
  ['activityLevel', 'activityLevel'],
  ['environment', 'environment'],
]);

/** The quiz calls this worry "Diet & Weight" and stores it as "diet". */
const SAME_WORRY = new Map([['weight', 'diet']]);

const step = (question: LinkQuestion) => quizSteps.find((s) => s.id === question)!;
export const linkStepIndex = (question: LinkQuestion) => quizSteps.indexOf(step(question));
export const isMulti = (question: LinkQuestion) => step(question).type === 'multi';

/** The first answer the quiz knows, or null. */
export function readLinkAnswer(search: string): LinkAnswer | null {
  for (const [name, raw] of new URLSearchParams(search)) {
    const question = NAMES.get(name);
    if (!question) continue;
    const value = question === 'concern' ? SAME_WORRY.get(raw) ?? raw : raw;
    if (step(question).options.some((o) => o.value === value)) return { question, value };
  }
  return null;
}

/** The same query without any quiz answer. Campaign tags stay. */
export function withoutLinkAnswer(search: string): string {
  const params = new URLSearchParams(search);
  for (const name of NAMES.keys()) params.delete(name);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

/** Age and weight belong to the life stage that was chosen before. */
export function withLifeStage(answers: QuizAnswers, lifeStage: string): QuizAnswers {
  return lifeStage === answers.lifeStage
    ? answers
    : { ...answers, lifeStage, weight: '', weightKg: undefined, weightUnit: undefined, ageWeeks: undefined };
}

export function applyLinkAnswer(answers: QuizAnswers, { question, value }: LinkAnswer): QuizAnswers {
  if (question === 'lifeStage') return withLifeStage(answers, value);
  if (question === 'environment') return { ...answers, environment: [...new Set([...answers.environment, value])] };
  return { ...answers, [question]: value };
}

export function hasLinkAnswer(answers: QuizAnswers, { question, value }: LinkAnswer): boolean {
  const current = answers[question];
  return Array.isArray(current) ? current.includes(value) : current === value;
}

/** The words on the quiz button, for example "Diet & Weight". Empty when nothing is chosen. */
export function answerLabel(question: LinkQuestion, answers: QuizAnswers): string {
  const current = answers[question];
  return step(question).options.filter((o) => (Array.isArray(current) ? current.includes(o.value) : o.value === current)).map((o) => o.label).join(', ');
}

export const QUESTION_NAME: Record<LinkQuestion, string> = {
  lifeStage: 'Life stage',
  concern: 'Main worry',
  activityLevel: 'Activity',
  environment: 'Home',
};
