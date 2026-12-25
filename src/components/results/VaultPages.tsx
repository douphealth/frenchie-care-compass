import { useEffect, useMemo, useRef, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { dailyFood } from '@/lib/feeding';
import { heatRule } from '@/lib/heat';
import { publicFocusTitle, publicFocusWeeks } from '@/lib/publicFocus';
import type { QuizAnswers } from '@/lib/quizData';
import type { PreviewPage } from '@/lib/vaultPreview';
import pawUrl from '@/assets/paw-small.webp';

const STAGE: Record<string, string> = { puppy: 'Puppy', adult: 'Adult', senior: 'Senior' };

/** Three pages that change with the answers. The title is the one printed on the PDF page. */
export function shownPages(answers: QuizAnswers) {
  const food = dailyFood(answers);
  return [
    { title: 'Custom Feeding Chart & Portions', name: 'Feeding chart', note: food.status === 'ok' ? `${food.kcal} kcal, ${food.meals} meals` : 'No amount yet' },
    { title: 'Seasonal Care Calendar', name: 'Seasons', note: `Heat limit ${heatRule(answers).noExerciseFromF}°F` },
    { title: 'Vet Visit Prep Sheets', name: 'Vet visit sheet', note: `${STAGE[answers.lifeStage] ?? 'Adult'} checks` },
  ];
}

const PageCanvas = ({ page, width, className }: { page: PreviewPage; width: number; className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    void import('@/lib/vaultPreview').then(({ paintPage }) => ref.current && paintPage(page, ref.current, width * Math.min(3, Math.max(2, window.devicePixelRatio || 1))));
  }, [page, width]);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
};

/**
 * The sample beside the offer: pictures of the visitor's own Vault pages, drawn on this device from the quiz answers.
 * Meant to be read in full before buying, and labelled as a sample. The weekly steps of the paid program are not
 * among them: those come from the server, after the payment (see ProgramWeeks below).
 */
const VaultPages = ({ answers }: { answers: QuizAnswers }) => {
  const box = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [near, setNear] = useState(false);
  const [pages, setPages] = useState<PreviewPage[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const shown = useMemo(() => shownPages(answers), [answers]);

  // The offer sits far down the page, so nothing is loaded before the visitor comes near it.
  useEffect(() => {
    if (!box.current) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setNear(true); seen.disconnect(); } }, { rootMargin: '800px' });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    (async () => {
      const { vaultPages } = await import('@/lib/vaultPreview');
      const measure = document.createElement('canvas').getContext('2d');
      if (!measure) throw new Error('no canvas');
      const paw = new Image();
      paw.src = pawUrl;
      await paw.decode().catch(() => undefined);
      const made = vaultPages(shown.map((p) => p.title), answers, measure, paw.naturalWidth ? paw : null);
      if (!cancelled) setPages(made.length === shown.length ? made : []);
    })().catch(() => { if (!cancelled) setPages([]); });
    return () => { cancelled = true; };
  }, [near, answers, shown]);

  useEffect(() => {
    if (open !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  // Without the pictures the lists below still say everything.
  if (pages && pages.length === 0) return null;

  return (
    <div ref={box}>
      <div className="grid grid-cols-3 gap-2.5">
        {shown.map((p, i) => (
          <button
            key={p.title}
            type="button"
            disabled={!pages}
            onClick={() => setOpen(i)}
            aria-label={`Sample page: ${p.name.toLowerCase()}. Look closer`}
            className="group self-start text-left rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="relative block overflow-hidden rounded-md border border-border bg-background shadow-md transition-shadow group-hover:shadow-lg" style={{ aspectRatio: '210 / 297' }}>
              {pages && <PageCanvas page={pages[i]} width={150} className="absolute inset-0 h-full w-full" />}
              <span className="absolute left-1 top-1 rounded bg-card/95 px-1.5 py-0.5 text-[0.6875rem] font-black leading-tight text-primary shadow">Sample</span>
              <span className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-card/95 text-primary shadow"><ZoomIn className="h-3.5 w-3.5" /></span>
            </span>
            <span className="mt-1.5 block text-xs font-black leading-tight text-foreground">{p.name}</span>
            <span className="block text-[11px] leading-tight text-muted-foreground">{p.note}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Free sample: three real pages of your Vault PDF, made from your answers. Tap one to read it before you buy.</p>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}
        aria-label="Sample pages of your Vault PDF"
        className="m-auto w-[min(94vw,720px)] max-w-none rounded-2xl bg-card p-0 shadow-2xl backdrop:bg-black/60"
      >
        {open !== null && pages && (
          <div className="flex max-h-[92vh] flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-border p-3">
              <p className="text-sm font-black text-foreground">Sample page: {shown[open].name}</p>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-xl text-foreground hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-auto overscroll-contain" tabIndex={0}>
              <PageCanvas page={pages[open]} width={680} className="block w-full min-w-[620px]" />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
};

/** The paid program by its real week titles. What to do each week stays on the server until it is bought. */
export const ProgramWeeks = ({ concern }: { concern: string }) => (
  <div className="rounded-xl border border-warning/60 bg-card p-3">
    <p className="text-sm font-black text-foreground">Your {publicFocusTitle(concern)}</p>
    <ol className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
      {publicFocusWeeks(concern).map((title, i) => (
        <li key={title} className="text-xs leading-snug text-foreground/80"><strong className="text-warning-ink">Week {i + 1}</strong> {title}</li>
      ))}
    </ol>
  </div>
);

export default VaultPages;
