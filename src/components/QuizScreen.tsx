import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import QuizStep from './QuizStep';
import WeightStep from './WeightStep';
import { quizSteps, QuizAnswers } from '@/lib/quizData';

type Props = {
  step: number;
  answers: QuizAnswers;
  onAnswer: (key: string, value: string | string[]) => void;
  onPatch: (patch: Partial<QuizAnswers>) => void;
  onWeightValid: (ok: boolean) => void;
  onNext: () => void;
  onBack: () => void;
  canProceed: boolean;
  nextLabel?: string;
  /** Set when an article's link answered one question. `here` = that question is on screen now. */
  fromLink?: { here: boolean; text: string; onChange: () => void };
};

const QuizScreen = ({ step, answers, onAnswer, onPatch, onWeightValid, onNext, onBack, canProceed, nextLabel, fromLink }: Props) => {
  const currentStep = quizSteps[step];
  const progress = ((step + 1) / quizSteps.length) * 100;

  const getStepValue = () => {
    const key = currentStep.id as keyof QuizAnswers;
    return answers[key] as string | string[];
  };

  return (
    <div className="min-h-screen flex flex-col px-5 py-6 max-w-lg mx-auto">
      {/* Progress */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2 mb-6"
      >
        <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
          <span>Question {step + 1} of {quizSteps.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} aria-label={`Quiz progress: question ${step + 1} of ${quizSteps.length}`} className="h-2.5 rounded-full" />
      </motion.div>

      {fromLink && (
        <div className="flex items-center justify-between gap-3 mb-4 rounded-xl bg-secondary/10 border border-secondary/20 pl-3 pr-1 min-h-11 text-sm text-foreground">
          <span className="flex items-center gap-2 py-2">
            <Check className="w-4 h-4 text-success-ink shrink-0" />
            <span>
              {fromLink.here
                ? 'Already chosen, because of the link you opened. Pick another if it does not fit.'
                : <>Already answered. <strong>{fromLink.text}</strong></>}
            </span>
          </span>
          {!fromLink.here && (
            <button type="button" onClick={fromLink.onChange} className="h-11 px-3 font-bold text-primary underline shrink-0">Change</button>
          )}
        </div>
      )}

      {/* Back */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onBack}
        className="self-start flex min-h-11 items-center gap-1.5 pr-4 -mt-3 mb-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </motion.button>

      {/* Question */}
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {currentStep.id === 'weight' ? (
            <WeightStep answers={answers} onPatch={onPatch} onValid={onWeightValid} />
            ) : (
            <QuizStep
              question={currentStep.question}
              subtitle={currentStep.subtitle}
              options={currentStep.options}
              type={currentStep.type}
              selected={getStepValue()}
              onSelect={(v) => onAnswer(currentStep.id, v)}
            />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Next — sticky bottom */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="sticky bottom-0 pt-4 pb-2 bg-gradient-to-t from-background via-background to-transparent -mx-5 px-5"
      >
        {currentStep.id === 'weight' && !canProceed && (
          <p className="text-xs text-muted-foreground text-center mb-2">
            {answers.lifeStage === 'puppy' ? 'To go on: choose a body score and answer the last question.' : 'To go on: give a weight, choose a body score and answer the last question.'}
          </p>
        )}
        <Button
          onClick={onNext}
          disabled={!canProceed}
          className="w-full h-14 rounded-2xl font-black text-base gap-2 premium-gradient text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          {nextLabel ?? (step === quizSteps.length - 1 ? 'See My Plan' : 'Next')}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </motion.div>
    </div>
  );
};

export default QuizScreen;
