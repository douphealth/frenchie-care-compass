import { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LandingHero from '@/components/LandingHero';
import QuizScreen from '@/components/QuizScreen';
import ResultsScreen from '@/components/ResultsScreen';
import PremiumUpsell from '@/components/PremiumUpsell';
import LoadingScreen from '@/components/LoadingScreen';
import ExitIntentPopup from '@/components/ExitIntentPopup';
import { quizSteps, QuizAnswers } from '@/lib/quizData';
import { generatePlan, PlanSection } from '@/lib/planGenerator';
import { retryPendingLead, trackRevenueEvent } from '@/lib/revenueBackend';
import { loadProfile, saveProfile, clearProfile } from '@/lib/profileStore';
import { parseQuizAnswers } from '@/lib/quizValidation';
import { weightBucket } from '@/lib/dogDetails';
import { answerLabel, applyLinkAnswer, hasLinkAnswer, isMulti, LinkAnswer, LinkQuestion, linkStepIndex, QUESTION_NAME, readLinkAnswer, withLifeStage, withoutLinkAnswer } from '@/lib/linkAnswer';
import SavedPlanNotice from '@/components/results/SavedPlanNotice';
import { toast } from '@/hooks/use-toast';

type Screen = 'landing' | 'quiz' | 'loading' | 'results' | 'upsell';

const defaultAnswers: QuizAnswers = {
  lifeStage: '', weight: '', bodyCondition: 0, concern: '', activityLevel: '', environment: [],
};

const WEIGHT_STEP = quizSteps.findIndex((s) => s.id === 'weight');

const Index = () => {
  const [screen, setScreen] = useState<Screen>('landing');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(defaultAnswers);
  const [plan, setPlan] = useState<PlanSection[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [weightOk, setWeightOk] = useState(true);
  /** The quiz question an article's link has already answered. */
  const [linked, setLinked] = useState<LinkQuestion | null>(null);
  /** Where "Change" was tapped, so Next goes back there. */
  const [returnTo, setReturnTo] = useState<number | null>(null);
  /** A link whose answer differs from the plan this visitor saved earlier. */
  const [linkOffer, setLinkOffer] = useState<LinkAnswer | null>(null);

  /** Opens the quiz with the link's answer in place, past that question if it was next. */
  const startFromLink = (link: LinkAnswer, current: QuizAnswers, at: number) => {
    const next = applyLinkAnswer(current, link);
    setAnswers(next);
    setLinked(link.question);
    // Another life stage clears the weight, so a half-finished quiz goes back to that question.
    const from = next.weight ? at : Math.min(at, WEIGHT_STEP);
    setStep(from === linkStepIndex(link.question) && !isMulti(link.question) ? from + 1 : from);
    setScreen('quiz');
  };

  // Hydrate from localStorage once
  useEffect(() => {
    const stored = loadProfile();
    // Rebuild the plan from the saved answers so returning visitors get current guidance,
    // not text cached by an older version of the app.
    const savedAnswers = parseQuizAnswers(stored.answers);
    if (savedAnswers && stored.plan) {
      const fresh = generatePlan(savedAnswers);
      stored.plan = fresh;
      setPlan(fresh);
      saveProfile({ plan: fresh });
    } else {
      // An unfinished quiz has no plan yet, even if an empty one was saved.
      stored.plan = undefined;
    }
    let current = defaultAnswers;
    if (savedAnswers && stored.plan) current = savedAnswers;
    // Older versions filled in body score 5 before the owner chose one, so an unfinished quiz asks again.
    else if (stored.answers) current = { ...defaultAnswers, ...stored.answers, bodyCondition: stored.answers.health ? stored.answers.bodyCondition : 0 };
    setAnswers(current);
    const cancelled = new URLSearchParams(window.location.search).get('checkout') === 'cancelled';
    if (cancelled) window.history.replaceState(null, '', window.location.pathname);
    const link = cancelled ? null : readLinkAnswer(window.location.search);
    if (link) window.history.replaceState(null, '', window.location.pathname + withoutLinkAnswer(window.location.search) + window.location.hash);
    void retryPendingLead();
    if (cancelled) {
      setScreen('upsell');
      toast({
        title: 'Checkout cancelled',
        description: 'No payment was taken. The free plan is still here.',
      });
    } else if (stored.plan && stored.answers) {
      setScreen('results');
      // A finished plan is never changed by a link. The visitor is asked instead.
      if (link && savedAnswers && !hasLinkAnswer(savedAnswers, link)) setLinkOffer(link);
    } else {
      const resumed = stored.screen === 'quiz' && typeof stored.step === 'number' ? stored.step : null;
      if (link) startFromLink(link, current, resumed ?? 0);
      else if (resumed !== null) {
        setScreen('quiz');
        setStep(resumed);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    const titles: Record<Screen, string> = {
      landing: 'Frenchie Care Plan in Under 2 Minutes | FrenchyFab Care Compass',
      quiz: 'Frenchie care quiz | FrenchyFab Care Compass',
      loading: 'Building your Frenchie care plan | FrenchyFab',
      results: 'Your Frenchie care plan | FrenchyFab',
      upsell: 'Frenchie Care Vault | FrenchyFab',
    };
    document.title = titles[screen];
  }, [screen]);

  // Persist key state
  useEffect(() => {
    if (!hydrated) return;
    saveProfile({ answers, plan, step, screen });
  }, [answers, plan, step, screen, hydrated]);

  const currentStep = quizSteps[step];

  const canProceed = useCallback(() => {
    if (currentStep.id === 'weight') {
      return weightOk && Boolean(answers.weight || answers.lifeStage === 'puppy') && answers.bodyCondition >= 1 && Boolean(answers.health);
    }
    const key = currentStep.id as keyof QuizAnswers;
    const val = answers[key];
    if (currentStep.type === 'multi') return Array.isArray(val) && val.length > 0;
    return !!val;
  }, [answers, currentStep, weightOk]);

  /** Back to where "Change" was tapped, or to the weight question if a new life stage cleared it. */
  const leaveChange = (to: number) => {
    setStep(answers.weight ? to : Math.min(to, WEIGHT_STEP));
    setReturnTo(null);
  };

  const handleNext = async () => {
    // A puppy may skip the weight. The range only fills the field, no food number is based on it.
    if (currentStep.id === 'weight' && !answers.weight) setAnswers(prev => ({ ...prev, weight: 'under20' }));
    if (returnTo !== null) leaveChange(returnTo);
    else if (step < quizSteps.length - 1) {
      // A question the link answered is not asked again. "Change" and Back still open it.
      const answered = linked !== null && !isMulti(linked) && linkStepIndex(linked) === step + 1 && answerLabel(linked, answers) !== '';
      setStep(step + (answered ? 2 : 1));
    } else {
      if (!parseQuizAnswers(answers)) {
        toast({ title: 'Check your answers', description: 'A quiz answer was missing or not recognized.', variant: 'destructive' });
        return;
      }
      setScreen('loading');
      trackRevenueEvent('quiz_completed', { concern: answers.concern, life_stage: answers.lifeStage });
      // The plan is computed locally and instantly; the short pause lets the transition read as a step.
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      const finalPlan = generatePlan(answers);
      setPlan(finalPlan);
      saveProfile({ plan: finalPlan, completedAt: new Date().toISOString() });
      // No email gate: the free result shows straight away. Email sign-up is optional on the results screen.
      setScreen('results');
      trackRevenueEvent('free_result_viewed');
    }
  };

  /** Details added on the results page: rebuild the plan so every number on screen and in the PDF agrees. */
  const handleUpdate = (patch: Partial<QuizAnswers>) => {
    const next = { ...answers, ...patch };
    if (patch.weightKg !== undefined) next.weight = weightBucket(patch.weightKg);
    setAnswers(next);
    setPlan(generatePlan(next));
  };

  const handleAnswer = (key: string, value: string | string[]) => {
    setAnswers(prev => key === 'lifeStage' ? withLifeStage(prev, value as string) : { ...prev, [key]: value });
  };

  const handleBack = () => {
    if (returnTo !== null) leaveChange(returnTo);
    else if (step > 0) setStep(s => s - 1);
    else setScreen('landing');
  };

  const handleStartOver = () => {
    clearProfile();
    setScreen('landing');
    setStep(0);
    setAnswers(defaultAnswers);
    setPlan([]);
    setLinked(null);
    setReturnTo(null);
    setLinkOffer(null);
  };

  const acceptLinkOffer = (link: LinkAnswer) => {
    setLinkOffer(null);
    if (link.question === 'lifeStage') {
      // Another life stage means another dog or another year: weight and body score are asked again.
      handleStartOver();
      startFromLink(link, defaultAnswers, 0);
    } else {
      const next = applyLinkAnswer(answers, link);
      handleUpdate({ [link.question]: next[link.question] });
    }
  };

  const linkedLabel = linked ? answerLabel(linked, answers) : '';

  // Avoid flashing the landing page at returning visitors before their saved plan loads.
  if (!hydrated) return null;

  return (
    <>
      {screen === 'landing' && <ExitIntentPopup onStartQuiz={() => setScreen('quiz')} />}
      {/* Every screen and question starts at its top, not where the button of the one before was. */}
      {/* initial={false}: the very first screen is there at once, only the changes between screens fade. */}
      <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
        <motion.div
          key={screen + (screen === 'quiz' ? `-${step}` : '')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {screen === 'landing' && <LandingHero onStart={() => setScreen('quiz')} />}

          {screen === 'quiz' && (
            <QuizScreen
              step={step}
              answers={answers}
              onAnswer={handleAnswer}
              onPatch={(patch) => setAnswers(prev => ({ ...prev, ...patch }))}
              onWeightValid={setWeightOk}
              onNext={handleNext}
              onBack={handleBack}
              canProceed={canProceed()}
              nextLabel={returnTo !== null ? 'Done, go back' : undefined}
              fromLink={linked && linkedLabel ? {
                here: currentStep.id === linked,
                text: `${QUESTION_NAME[linked]}: ${linkedLabel}`,
                onChange: () => { setReturnTo(step); setStep(linkStepIndex(linked)); },
              } : undefined}
            />
          )}

          {screen === 'loading' && <LoadingScreen />}

          {screen === 'results' && linkOffer && (
            <SavedPlanNotice link={linkOffer} answers={answers} onAccept={() => acceptLinkOffer(linkOffer)} onKeep={() => setLinkOffer(null)} />
          )}

          {screen === 'results' && (
            <ResultsScreen
              plan={plan}
              answers={answers}
              onUpdate={handleUpdate}
              onStartOver={handleStartOver}
              onUpgrade={() => setScreen('upsell')}
            />
          )}

          {screen === 'upsell' && (
            <PremiumUpsell answers={answers} onSkip={() => setScreen(plan.length ? 'results' : 'landing')} />
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
};

export default Index;
