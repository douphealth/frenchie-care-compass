import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { X, Gift, ArrowRight } from 'lucide-react';

type Props = {
  onStartQuiz: () => void;
};

const ExitIntentPopup = ({ onStartQuiz }: Props) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // A browser that blocks site data throws here. Without the catch the whole page stays empty.
    try { if (sessionStorage.getItem('exit_intent_dismissed')) return; } catch { return; }

    const handler = (e: MouseEvent) => {
      if (e.clientY < 10) {
        setShow(true);
        document.removeEventListener('mouseleave', handler);
      }
    };

    document.addEventListener('mouseleave', handler);
    return () => {
      document.removeEventListener('mouseleave', handler);
    };
  }, []);

  const dismiss = () => {
    setShow(false);
    try { sessionStorage.setItem('exit_intent_dismissed', 'true'); } catch { /* not kept */ }
  };

  // Keyboard support for the modal: focus the main action on open, close on Escape, restore focus on close.
  const primaryRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!show) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => primaryRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={dismiss}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-intent-title"
            className="relative w-full max-w-sm rounded-3xl overflow-hidden bg-card border-2 border-border shadow-2xl"
          >
            {/* Header */}
            <div className="premium-gradient px-6 pt-8 pb-6 text-center">
              <button type="button" onClick={dismiss} aria-label="Close" className="absolute top-1 right-1 inline-flex h-11 w-11 items-center justify-center text-primary-foreground/70 hover:text-primary-foreground">
                <X className="w-5 h-5" />
              </button>
              <motion.div
                animate={{ rotate: [0, -10, 10, -5, 0] }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Gift className="w-12 h-12 text-primary-foreground mx-auto mb-3" />
              </motion.div>
              <h2 id="exit-intent-title" className="text-xl font-black text-primary-foreground font-display">
                Your free plan is still here
              </h2>
              <p className="text-sm text-primary-foreground/80 mt-1">
                It takes under 2 minutes, and it stays free
              </p>
            </div>

            {/* Body */}
            <div className="px-6 py-6 space-y-4">
              <p className="text-sm text-foreground/80 text-center leading-relaxed">
                Get your <span className="font-bold text-foreground">free personalized care plan</span> in under 2 minutes. It covers
                feeding, grooming, exercise and health for your French Bulldog.
              </p>

              <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">✅ Free</span>
                <span className="flex items-center gap-1">⚡ Under 2 minutes</span>
                <span className="flex items-center gap-1">🐾 Breed-specific</span>
              </div>

              <Button
                ref={primaryRef}
                onClick={() => { dismiss(); onStartQuiz(); }}
                className="w-full h-14 rounded-2xl font-black text-base gap-2 premium-gradient text-primary-foreground hover:opacity-90 transition-opacity shadow-lg"
              >
                Get My Free Plan
                <ArrowRight className="w-4 h-4" />
              </Button>

              <button type="button" onClick={dismiss} className="w-full min-h-11 text-center text-xs text-muted-foreground hover:text-foreground transition-colors">
                No thanks, I'll figure it out myself
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ExitIntentPopup;
