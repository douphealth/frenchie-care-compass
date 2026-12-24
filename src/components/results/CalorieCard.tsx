import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DogDetailsFields from '@/components/DogDetailsFields';
import { QuizAnswers } from '@/lib/quizData';
import { DogDetails } from '@/lib/dogDetails';
import { cupWord, dailyFood } from '@/lib/feeding';

type Props = {
  answers: QuizAnswers;
  onUpdate: (patch: DogDetails) => void;
};

const CalorieCard = ({ answers, onUpdate }: Props) => {
  const food = dailyFood(answers);
  const puppy = answers.lifeStage === 'puppy';
  const [open, setOpen] = useState(food.status === 'needs-info');
  const [draft, setDraft] = useState<DogDetails>({});
  const [ok, setOk] = useState(true);

  const save = () => {
    onUpdate(draft);
    setDraft({});
    setOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-2xl border-2 border-primary/20 bg-card p-5 shadow-sm print-page"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Flame className="w-5 h-5 text-primary" />
        </div>
        <h3 className="font-black text-foreground font-display text-lg leading-tight">Daily food estimate</h3>
      </div>

      {food.status === 'ok' ? (
        <>
          <p className="text-foreground">
            <span className="text-3xl font-black text-primary" data-testid="card-kcal">{food.kcal}</span>{' '}
            <span className="text-sm font-bold">kcal a day, as a starting point</span>
          </p>
          <p className="text-sm text-foreground mt-1">
            About <strong data-testid="card-cups">{food.cups} {cupWord(food.cups)}</strong> a day{' '}
            {food.kcalPerCupIsYours
              ? `with your food at ${food.kcalPerCup} kcal per cup.`
              : `if your food has ${food.kcalPerCup} kcal per cup. Foods differ a lot, so check the label.`}
          </p>
          <div className="text-xs text-muted-foreground space-y-1.5 mt-3">
            <p>Worked out for {food.basis}.</p>
            <p>{food.reason}</p>
            <p>Dogs of the same weight can need up to 30% more or less. Weigh your dog regularly and adjust with your vet. Not for a pregnant, nursing or ill dog.</p>
            <p>
              Formula from:{' '}
              {food.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && ', '}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{s.label}</a>
                </span>
              ))}.
            </p>
          </div>
        </>
      ) : (
        <div role="status" data-testid="card-no-number" className="rounded-xl border-2 border-warning/40 bg-warning/10 p-4">
          <p className="text-sm font-black text-foreground mb-1">
            {food.status === 'ask-vet' ? 'Ask your vet for the amount' : 'No food number yet'}
          </p>
          <p className="text-sm text-foreground">{food.message}</p>
        </div>
      )}

      <div className="no-print mt-4">
        {open ? (
          <div className="rounded-xl bg-muted/40 p-4 space-y-4">
            <DogDetailsFields
              lifeStage={answers.lifeStage}
              fields={puppy ? ['age', 'weight', 'kcalPerCup', 'health'] : ['weight', 'kcalPerCup', 'health']}
              value={{ ...answers, ...draft }}
              onChange={(patch, valid) => { setDraft((d) => ({ ...d, ...patch })); setOk(valid); }}
            />
            <Button type="button" onClick={save} disabled={!ok || Object.keys(draft).length === 0} className="w-full h-12 rounded-xl font-black">
              Update the food amount
            </Button>
          </div>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-bold text-primary underline min-h-[44px] text-left">
            <PencilLine className="w-4 h-4 shrink-0" />
            {puppy ? 'Change age, weight or food label' : 'Use the exact weight or my food label'}
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default CalorieCard;
