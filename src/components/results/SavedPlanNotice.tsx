import { Button } from '@/components/ui/button';
import { answerLabel, applyLinkAnswer, LinkAnswer } from '@/lib/linkAnswer';
import type { QuizAnswers } from '@/lib/quizData';

type Props = { link: LinkAnswer; answers: QuizAnswers; onAccept: () => void; onKeep: () => void };

/** Shown when an article's link differs from the plan saved in this browser. Nothing changes until a button is tapped. */
const SavedPlanNotice = ({ link, answers, onAccept, onKeep }: Props) => {
  const blank: QuizAnswers = { lifeStage: '', weight: '', bodyCondition: 0, concern: '', activityLevel: '', environment: [] };
  const wanted = answerLabel(link.question, applyLinkAnswer(blank, link));
  const saved = answerLabel(link.question, answers);
  const [text, button] = {
    concern: [`Your saved plan puts ${saved} first. The link you opened is about ${wanted}.`, `Put ${wanted} first`],
    activityLevel: [`Your saved plan says ${saved}. The link you opened is for ${wanted}.`, `Change to ${wanted}`],
    environment: [`Your saved plan does not include ${wanted}.`, `Add ${wanted}`],
    lifeStage: [`Your saved plan is for: ${saved}. The link you opened is for: ${wanted}. A new plan replaces the saved one.`, `Start a new plan: ${wanted}`],
  }[link.question];

  return (
    <section aria-label="About the link you opened" className="no-print px-5 pt-6 max-w-lg mx-auto">
      <div className="rounded-2xl border-2 border-primary/30 bg-card p-4">
        <p className="text-sm text-foreground">{text}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={onAccept} className="h-11 rounded-xl font-bold">{button}</Button>
          <Button onClick={onKeep} variant="outline" className="h-11 rounded-xl font-bold">Keep my plan</Button>
        </div>
      </div>
    </section>
  );
};

export default SavedPlanNotice;
