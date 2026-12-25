import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { RefreshCcw, Share2, Download, Loader2, Shield, Award, Printer, CalendarPlus, ChevronRight } from 'lucide-react';
import PlanResults from './PlanResults';
import { PlanSection } from '@/lib/planGenerator';
import { QuizAnswers } from '@/lib/quizData';
import ProfileCard from './results/ProfileCard';
import JumpLinks from './results/JumpLinks';
import LockedModules from './results/LockedModules';
import CalorieCard from './results/CalorieCard';
import BoasScorecard from './results/BoasScorecard';
import HeatStressMeter from './results/HeatStressMeter';
import UrgentVetBanner from './results/UrgentVetBanner';
import BasedOn from './results/BasedOn';
import EmergencyGuides from './results/EmergencyGuides';
import { EMERGENCY_GUIDES_FREE } from '@/lib/offerConfig';
import { boasScore } from '@/lib/clinical';
import AffiliateGrid from './results/AffiliateGrid';
import VaultPricing from './results/VaultPricing';
import OptionalEmailSignup from './results/OptionalEmailSignup';
import { buildIcs, downloadIcs } from '@/lib/icsGenerator';
import { loadProfile, saveProfile } from '@/lib/profileStore';
import { canAccessPremium, Entitlement } from '@/lib/entitlement';
import { fetchVaultPack, verifyCheckout } from '@/lib/revenueBackend';
import { publicFocusTitle } from '@/lib/publicFocus';
import type { VaultPack } from '@/lib/vaultPack';
import { toast } from '@/hooks/use-toast';

type Props = {
  plan: PlanSection[];
  answers: QuizAnswers;
  onUpdate: (patch: Partial<QuizAnswers>) => void;
  onStartOver: () => void;
  onUpgrade: () => void;
};

const ResultsScreen = ({ plan, answers, onUpdate, onStartOver, onUpgrade }: Props) => {
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [vault, setVault] = useState<VaultPack | null>(null);
  const [vaultState, setVaultState] = useState<'idle' | 'loading' | 'error'>('idle');

  const vaultAsked = useRef(false);
  const stored = useMemo(() => loadProfile(), []);
  const premium = canAccessPremium(entitlement);
  const [recheck, setRecheck] = useState<'idle' | 'checking' | 'failed'>(stored.entitlement ? 'checking' : 'idle');
  const purchaseOnRecord = Boolean(stored.entitlement) && !premium;

  useEffect(() => {
    const sessionId = stored.entitlement?.sessionId;
    if (!sessionId) return;
    let cancelled = false;
    verifyCheckout(sessionId)
      .then((verified) => {
        if (cancelled) return;
        const next = verified?.entitlement;
        if (next && canAccessPremium(next)) {
          setEntitlement(next);
          saveProfile({ entitlement: next });
          setRecheck('idle');
        } else {
          saveProfile({ entitlement: undefined });
          setRecheck('idle');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEntitlement(null);
          setRecheck('failed');
        }
      });
    return () => { cancelled = true; };
  }, [stored.entitlement?.sessionId]);

  useEffect(() => {
    const sessionId = entitlement?.sessionId;
    if (!premium || !sessionId) {
      setVault(null);
      setVaultState('idle');
      return;
    }
    let cancelled = false;
    setVaultState('loading');
    // Wait for a pause, so quick taps in the breathing check do not send a request each.
    const timer = window.setTimeout(() => fetchVaultPack(sessionId, answers)
      .then((pack) => {
        if (cancelled) return;
        setVault(pack);
        setVaultState('idle');
      })
      .catch(() => {
        if (!cancelled) setVaultState('error');
      }), vaultAsked.current ? 700 : 0);
    vaultAsked.current = true;
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [premium, entitlement?.sessionId, answers]);

  const urgentReason = boasScore(answers.breathing).level === 'urgent'
    ? 'You told us your dog is struggling to breathe at rest. Go to an emergency vet now.'
    : null;

  const handleShare = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'My Frenchie Care Plan',
          text: 'French Bulldog care plan from FrenchyFab',
          url: window.location.href,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: 'Link copied', description: 'Care plan URL copied to your clipboard.' });
      }
    } catch (error) {
      if ((error as { name?: string })?.name !== 'AbortError') {
        toast({ title: 'Unable to share', description: 'Copy the URL from your browser address bar.', variant: 'destructive' });
      }
    }
  };

  const runDownloadPdf = async () => {
    if (pdfLoading) return;
    setPdfLoading(true);
    try {
      const { generatePDF } = await import('@/lib/pdfGenerator');
      await generatePDF(plan, answers, {
        tier: premium ? 'premium' : 'free',
        includeEmergencyCard: Boolean(entitlement?.includeEmergencyCard),
        program: vault?.program ?? null,
      });
      toast({
        title: premium ? 'Vault PDF downloaded' : 'Free Care Plan PDF downloaded',
        description: premium && !vault?.program
          ? 'The 4-week program page was left out because the server did not return it. The rest of the PDF is in your downloads.'
          : 'Check your downloads folder for your printable PDF.',
      });
    } catch (error) {
      console.error('PDF generation failed:', error);
      toast({
        title: 'PDF export failed',
        description: 'Please try again or use the Print button to save as PDF.',
        variant: 'destructive',
      });
    } finally {
      setPdfLoading(false);
    }
  };

  const runDownloadIcs = () => {
    const ics = buildIcs(answers);
    downloadIcs('frenchie-care-plan.ics', ics);
    toast({ title: 'Calendar downloaded', description: 'Open the .ics file to sync with Google / Apple Calendar.' });
  };

  const handlePrint = () => {
    toast({ title: 'Opening print view', description: 'Select "Save as PDF" or your printer in the dialog.' });
    window.print();
  };

  // The free PDF and calendar file need no email. Pricing hides while a saved purchase is being re-checked.
  const showPricing = !premium && !(purchaseOnRecord && recheck !== 'idle');

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
      <div className="px-5 py-6 max-w-lg mx-auto">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-6"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl premium-gradient shadow-xl mb-3"
          >
            <span className="text-3xl">🐾</span>
          </motion.div>

          <div className="flex justify-end -mt-3">
            <a href="/account" className="inline-flex min-h-11 items-center px-3 -mr-3 text-xs font-bold text-muted-foreground hover:text-foreground">Account</a>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-foreground font-display leading-tight">
            Your Personalized
            <br />
            <span className="text-gradient">Frenchie Care Dashboard</span>
          </h1>

          <div className="flex items-center justify-center gap-3 mt-3 no-print">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
              <Shield className="w-3.5 h-3.5 text-success-ink" /> Educational
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
              <Award className="w-3.5 h-3.5 text-warning-ink" /> Breed-Specific
            </span>
          </div>
        </motion.div>

        {/* Urgent banner above the fold if triggered */}
        {urgentReason && <UrgentVetBanner reason={urgentReason} />}

        {/* Profile Summary Card */}
        <ProfileCard answers={answers} />
        <JumpLinks sections={plan} offer={showPricing} />

        {/* Clinical engine modules */}
        <div className="space-y-4 mt-5">
          <div id="food" className="scroll-mt-4"><CalorieCard answers={answers} onUpdate={onUpdate} /></div>
          <div id="breathing" className="scroll-mt-4"><BoasScorecard value={answers.breathing} onChange={(breathing) => onUpdate({ breathing })} /></div>
          <div id="heat" className="scroll-mt-4"><HeatStressMeter answers={answers} /></div>
          {EMERGENCY_GUIDES_FREE && <EmergencyGuides answers={answers} />}
        </div>

        {/* Plan sections divider */}
        <div className="flex items-center gap-2 mb-4 mt-6">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
            {plan.length} Personalized Sections
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Plan Content */}
        <PlanResults sections={plan} />

        {/* The paid offer sits right after the free result. */}
        {showPricing && (
          <VaultPricing answers={answers} onDetails={onUpgrade} />
        )}

        {/* Affiliate grid */}
        <AffiliateGrid answers={answers} />

        {/* Locked Premium Modules Preview */}
        <div className="no-print">
          <LockedModules
            onUpgrade={onUpgrade}
            unlocked={premium}
            teaserTitle={publicFocusTitle(answers.concern)}
            program={vault?.program}
            modules={vault?.modules}
            vaultState={vaultState}
          />
        </div>

        {/* Free downloads: no email needed */}
        <div className="no-print mt-6 grid grid-cols-1 gap-3">
          <Button
            onClick={runDownloadIcs}
            className="w-full h-14 rounded-2xl font-bold gap-2.5 text-base bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <CalendarPlus className="w-5 h-5" />
            Sync Daily Care Tasks to My Calendar
          </Button>

          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={runDownloadPdf}
              disabled={pdfLoading}
              variant="outline"
              className="h-12 rounded-xl font-bold gap-2 border-2"
            >
              {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {pdfLoading ? 'Building PDF...' : premium ? 'Vault PDF' : 'Free PDF'}
            </Button>
            <Button
              onClick={handlePrint}
              variant="outline"
              className="h-12 rounded-xl font-bold gap-2 border-2"
            >
              <Printer className="w-4 h-4" />
              Print
            </Button>
          </div>
        </div>

        {/* Shown while a saved purchase is re-checked, instead of the pricing */}
        {purchaseOnRecord && recheck !== 'idle' && (
          <div className="no-print mt-5 rounded-2xl border border-border bg-card p-5 text-center">
            <p className="text-sm font-bold text-foreground">
              {recheck === 'checking' ? 'Re-checking your Care Vault purchase with Stripe...' : 'We could not re-confirm your purchase just now.'}
            </p>
            {recheck === 'failed' && (
              <p className="text-xs text-muted-foreground mt-1">
                You do not need to pay again. Reload in a minute, or open the access link we emailed you.
              </p>
            )}
          </div>
        )}
        {!stored.leadCaptured && <OptionalEmailSignup answers={answers} plan={plan} />}

        <BasedOn />

        {/* Actions */}
        <div className="no-print mt-6 flex items-center justify-center gap-3">
          <Button onClick={onStartOver} variant="outline" className="rounded-xl gap-2 h-11">
            <RefreshCcw className="w-4 h-4" />
            Start Over
          </Button>
          <Button onClick={handleShare} variant="outline" className="rounded-xl gap-2 h-11">
            <Share2 className="w-4 h-4" />
            Share Plan
          </Button>
        </div>

        {/* FrenchyFab link */}
        <div className="no-print text-center mt-6 space-y-3">
          <div className="glass-card rounded-xl p-4">
            <p className="text-xs font-bold text-foreground mb-1">Want more Frenchie care tips?</p>
            <a
              href="https://frenchyfab.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary hover:underline"
            >
              Visit FrenchyFab.com <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
          <p className="text-[10px] text-muted-foreground/60 pb-4">
            This plan provides general guidance. No veterinarian has reviewed it. Always consult yours for medical decisions.
          </p>
        </div>
      </div>

    </div>
  );
};

export default ResultsScreen;
