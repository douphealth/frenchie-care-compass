import { useState } from 'react';
import { cn } from '@/lib/utils';
import QuizStep from './QuizStep';
import DogDetailsFields from './DogDetailsFields';
import { quizSteps, QuizAnswers } from '@/lib/quizData';
import { DogDetails, weightBucket } from '@/lib/dogDetails';

type Props = {
  answers: QuizAnswers;
  onPatch: (patch: Partial<QuizAnswers>) => void;
  /** False while a typed number cannot be used. */
  onValid: (ok: boolean) => void;
};

/** Short wording of the 9-point body condition chart. */
export const BODY_SCORES: Record<number, string> = {
  1: 'Bones stand out from a distance',
  2: 'Ribs and hips easy to see',
  3: 'Ribs easy to feel, some may show',
  4: 'Lean, clear waist, ribs easy to feel',
  5: 'Ideal: waist from above, ribs felt under a thin layer',
  6: 'Slightly heavy, waist hard to see',
  7: 'Heavy, ribs hard to feel',
  8: 'Very heavy, no waist',
  9: 'Severely overweight, large fat pads',
};

const WeightStep = ({ answers, onPatch, onValid }: Props) => {
  const puppy = answers.lifeStage === 'puppy';
  const step = quizSteps.find((s) => s.id === 'weight')!;
  // Choosing a range card replaces a typed weight, so the text field starts again.
  const [resetKey, setResetKey] = useState(0);

  const details = (patch: DogDetails, ok: boolean) => {
    onValid(ok);
    const next: Partial<QuizAnswers> = { ...patch };
    // Later screens and the saved lead still use the range. For a puppy without a weight it only fills the field.
    if (patch.weightKg !== undefined) next.weight = weightBucket(patch.weightKg);
    onPatch(next);
  };

  return (
    <div className="space-y-6">
      <QuizStep
        question={step.question}
        subtitle={puppy
          ? 'A puppy needs a different amount almost every week. We only show a food number when we know both the age and the weight.'
          : step.subtitle}
        options={puppy ? [] : step.options}
        type="single"
        selected={answers.weight}
        onSelect={(v) => {
          onPatch({ weight: v as string, weightKg: undefined, weightUnit: undefined });
          onValid(true);
          setResetKey((k) => k + 1);
        }}
      />

      <div className="glass-card rounded-2xl p-5">
        <DogDetailsFields
          key={resetKey}
          lifeStage={answers.lifeStage}
          fields={puppy ? ['age', 'weight'] : ['weight']}
          value={answers}
          onChange={details}
        />
        {puppy && (
          <p className="text-xs text-muted-foreground mt-3">
            Not sure? Leave these empty. You still get the plan, just without a food number, and you can add them later.
          </p>
        )}
      </div>

      <fieldset className="glass-card rounded-2xl p-5">
        <legend className="sr-only">Body score</legend>
        <p className="text-sm font-bold text-foreground">Body score, 1 (very thin) to 9 (very heavy)</p>
        <p className="text-xs text-muted-foreground mt-1 mb-3">Look from above and feel the ribs with flat fingers. Then choose the closest number.</p>
        <div className="grid grid-cols-9 gap-0.5 min-[360px]:gap-1 -mx-2 min-[360px]:mx-0">
          {Object.keys(BODY_SCORES).map(Number).map((n) => (
            <button
              key={n} type="button" aria-pressed={answers.bodyCondition === n} aria-label={`Body score ${n}: ${BODY_SCORES[n]}`}
              onClick={() => onPatch({ bodyCondition: n })}
              className={cn('h-11 rounded-lg border-2 text-sm font-black', answers.bodyCondition === n ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground')}
            >
              {n}
            </button>
          ))}
        </div>
        <p role="status" className="text-sm text-foreground mt-3 min-h-[2.5rem]">
          {BODY_SCORES[answers.bodyCondition] ? `${answers.bodyCondition}: ${BODY_SCORES[answers.bodyCondition]}` : 'Nothing chosen yet.'}
        </p>
      </fieldset>

      <div className="glass-card rounded-2xl p-5">
        <DogDetailsFields lifeStage={answers.lifeStage} fields={['health']} value={answers} onChange={(patch) => onPatch(patch)} />
      </div>
    </div>
  );
};

export default WeightStep;
