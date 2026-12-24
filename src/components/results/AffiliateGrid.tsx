import { motion } from 'framer-motion';
import { ExternalLink, ShoppingBag, AlertTriangle } from 'lucide-react';
import { QuizAnswers } from '@/lib/quizData';
import { pickProducts } from '@/lib/affiliateCatalog';

const AffiliateGrid = ({ answers }: { answers: QuizAnswers }) => {
  const products = pickProducts(answers);
  const matched = products.some((p) => p.because);

  return (
    <div className="mt-6 no-print">
      <div className="flex items-center gap-2 mb-3">
        <ShoppingBag className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-black uppercase tracking-wider text-foreground">
          {matched ? 'Gear that fits your answers' : 'Gear many Frenchie owners use'}
        </h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        {matched
          ? 'Each card says which answer it comes from.'
          : 'None of your answers called for special gear, so this is a general pick, not a personal one.'}{' '}
        The Amazon links are affiliate links to a search page. We may earn a small commission. None of this replaces a vet.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {products.map((p, i) => (
          <motion.a
            key={p.id}
            href={p.url}
            target="_blank"
            rel={p.warning ? 'noopener noreferrer' : 'noopener noreferrer sponsored'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className={`group rounded-xl border-2 p-4 bg-card hover:shadow-md transition-all flex flex-col justify-between ${
              p.warning ? 'border-destructive/50 bg-destructive/5' : 'border-border hover:border-primary/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                p.warning ? 'bg-destructive/15' : 'bg-muted'
              }`}>
                {p.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 ${
                  p.warning ? 'bg-destructive text-destructive-foreground' : 'bg-primary/10 text-primary'
                }`}>
                  {p.warning && <AlertTriangle className="w-2.5 h-2.5" />}
                  {p.badge}
                </div>
                <div className="font-bold text-sm text-foreground leading-tight mb-1 flex items-center gap-1">
                  <span>{p.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{p.why}</p>
                <p className="text-xs text-foreground font-semibold leading-snug mt-1">{p.because ? `Shown because ${p.because}.` : 'General pick.'}</p>
              </div>
            </div>
            <div className={`mt-3 pt-2.5 border-t flex items-center justify-between text-xs font-bold ${
              p.warning ? 'border-destructive/20 text-destructive-ink' : 'border-border/60 text-primary'
            }`}>
              <span>{p.warning ? 'Read AKC safety guide' : 'Search on Amazon'}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
};

export default AffiliateGrid;
