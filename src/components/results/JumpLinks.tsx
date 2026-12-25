import { PlanSection } from '@/lib/planGenerator';
import { VAULT_PRICE_USD } from '@/lib/stripeConfig';

export const sectionId = (title: string) => 'part-' + title.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

/** Short names for the parts of the plan, by the first words of their titles. */
const SHORT: [RegExp, string][] = [[/groom/i, 'Grooming'], [/exercise/i, 'Exercise'], [/health|screening/i, 'Health signs'], [/leash|harness/i, 'Harness']];

type Props = { sections: PlanSection[]; offer: boolean };

/** The result is about eleven phone screens long. These links lead to its parts, and to the offer with its price. */
const JumpLinks = ({ sections, offer }: Props) => {
  const parts = SHORT.flatMap(([re, name]) => {
    const found = sections.find((s) => re.test(s.title));
    return found ? [{ href: '#' + sectionId(found.title), name }] : [];
  });
  const links = [{ href: '#food', name: 'Daily food' }, { href: '#breathing', name: 'Breathing' }, { href: '#heat', name: 'Heat' }, ...parts];
  return (
    <nav aria-label="Parts of your plan" className="no-print mt-4 flex flex-wrap justify-center gap-2">
      {links.map((l) => (
        <a key={l.href} href={l.href} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3.5 text-sm font-bold text-foreground hover:border-secondary/50">{l.name}</a>
      ))}
      {offer && (
        <a href="#pricing" className="inline-flex min-h-11 items-center rounded-xl border-2 border-warning/60 bg-card px-3.5 text-sm font-bold text-warning-ink">Full Care Vault, ${VAULT_PRICE_USD}</a>
      )}
    </nav>
  );
};

export default JumpLinks;
