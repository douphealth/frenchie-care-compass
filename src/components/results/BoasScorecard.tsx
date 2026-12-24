import { motion } from 'framer-motion';
import { Wind } from 'lucide-react';
import { BoasLevel, boasScore } from '@/lib/clinical';
import type { BreathingNotes, BreathingSound, ExerciseNote } from '@/lib/dogDetails';

const sounds: { value: BreathingSound; label: string }[] = [
  { value: 'quiet', label: 'Quiet' },
  { value: 'snoring', label: 'Snoring' },
  { value: 'raspy', label: 'Raspy' },
  { value: 'struggling', label: 'Struggling' },
];

const exercise: { value: ExerciseNote; label: string }[] = [
  { value: 'normal', label: 'Keeps up on walks' },
  { value: 'tires', label: 'Tires or stops early' },
];

const levelStyles: Record<BoasLevel, string> = {
  none: 'bg-muted/40 text-foreground border-border',
  low: 'bg-muted/40 text-foreground border-border',
  moderate: 'bg-warning/15 text-warning-ink border-warning/40',
  urgent: 'bg-destructive/15 text-destructive-ink border-destructive/40',
};

const levelLabel: Record<BoasLevel, string> = {
  none: 'Nothing chosen yet',
  low: 'No breathing signs chosen',
  moderate: 'Tell your vet about this',
  urgent: 'Go to an emergency vet now',
};

type Props = {
  value?: BreathingNotes;
  onChange: (notes: BreathingNotes) => void;
};

const choice = (active: boolean) =>
  `min-h-[44px] px-2 py-2 rounded-lg text-xs font-bold border-2 transition-all ${
    active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:border-primary/40'
  }`;

/** Starts empty. The notes list only what the owner tapped. Tapping again clears an answer. */
const BoasScorecard = ({ value = {}, onChange }: Props) => {
  const result = boasScore(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="rounded-2xl border-2 border-primary/20 bg-card p-5 shadow-sm print-page"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Wind className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h3 className="font-black text-foreground font-display text-lg leading-tight">Breathing check</h3>
          <p className="text-xs text-muted-foreground">Optional notes for your vet. Not a grade or a diagnosis.</p>
        </div>
      </div>

      <div className="space-y-4">
        <fieldset>
          <legend className="text-xs font-bold text-foreground mb-2">Breathing sound when awake and resting</legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {sounds.map((s) => (
              <button key={s.value} type="button" aria-pressed={value.sound === s.value} className={choice(value.sound === s.value)}
                onClick={() => onChange({ ...value, sound: value.sound === s.value ? undefined : s.value })}>
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-xs font-bold text-foreground mb-2">On a normal, cool walk</legend>
          <div className="grid grid-cols-2 gap-1.5">
            {exercise.map((s) => (
              <button key={s.value} type="button" aria-pressed={value.exercise === s.value} className={choice(value.exercise === s.value)}
                onClick={() => onChange({ ...value, exercise: value.exercise === s.value ? undefined : s.value })}>
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
          <input
            type="checkbox"
            checked={value.heat === true}
            onChange={(e) => onChange({ ...value, heat: e.target.checked || undefined })}
            className="w-5 h-5 accent-primary"
          />
          <span className="text-sm font-semibold text-foreground">Struggles in warm weather</span>
        </label>

        <div role="status" className={`rounded-xl border-2 p-3 ${levelStyles[result.level]}`}>
          <p className="font-black text-sm">{levelLabel[result.level]}</p>
          {result.reasons.length > 0 && (
            <>
              <p className="text-xs mt-1">You told us:</p>
              <ul data-testid="vet-notes" className="text-xs space-y-0.5 list-disc pl-4">
                {result.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </>
          )}
          {result.level === 'none' && <p className="text-xs mt-1">Tap what you see at home.</p>}
          {result.level === 'low' && <p className="text-xs mt-1">This does not rule out a breathing problem. Mention any change to your vet.</p>}
        </div>
      </div>
    </motion.div>
  );
};

export default BoasScorecard;
