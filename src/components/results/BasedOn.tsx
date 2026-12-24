import { BookOpen } from 'lucide-react';
import { BASED_ON, BASED_ON_INTRO, OWN_CHOICES } from '@/lib/sources';

/** Which guidelines and studies the health advice comes from. The PDF prints the same list. */
const BasedOn = () => (
  <section data-testid="based-on" className="mt-6 rounded-2xl border-2 border-primary/20 bg-card p-5 shadow-sm print-page">
    <div className="flex items-center gap-2 mb-3">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <BookOpen className="w-5 h-5 text-primary" />
      </div>
      <h3 className="font-black text-foreground font-display text-lg leading-tight">What this is based on</h3>
    </div>
    <p className="text-sm text-foreground">{BASED_ON_INTRO}</p>
    <p className="text-xs text-muted-foreground mt-2">{OWN_CHOICES}</p>
    <details className="mt-3">
      <summary className="cursor-pointer text-sm font-bold text-primary underline min-h-[44px] flex items-center">
        Show the {BASED_ON.length} guidelines and studies
      </summary>
      <ul className="space-y-2 list-disc pl-5 mt-1">
        {BASED_ON.map((s) => (
          <li key={s.url} className="text-xs text-foreground leading-relaxed">
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{s.label}</a>: {s.use}.
          </li>
        ))}
      </ul>
    </details>
  </section>
);

export default BasedOn;
