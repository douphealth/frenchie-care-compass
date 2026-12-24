import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { AGE_WEEKS, DogDetails, KCAL_PER_CUP, WEIGHT_KG, kgToLb, lbToKg } from '@/lib/dogDetails';
import { weightProblem } from '@/lib/feeding';

type Field = 'age' | 'weight' | 'kcalPerCup' | 'health';

type Props = {
  lifeStage: string;
  fields: Field[];
  value: DogDetails;
  /** `ok` is false while something typed cannot be read as a sensible number. */
  onChange: (patch: DogDetails, ok: boolean) => void;
};

const inputClass = 'w-full h-12 rounded-xl border-2 border-border bg-background px-3 text-base font-bold text-foreground';
const one = (n: number) => String(Math.round(n * 10) / 10);

/** Accepts "11,5" as well as "11.5". Returns null for text that is not a number. */
export function readNumber(text: string): number | null | undefined {
  const t = text.trim().replace(',', '.');
  if (!t) return undefined;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** Age, weight, food label and health questions. Used in the quiz and on the food card. */
const DogDetailsFields = ({ lifeStage, fields, value, onChange }: Props) => {
  const id = useId();
  const [unit, setUnit] = useState<'lb' | 'kg'>(value.weightUnit ?? 'lb');
  const [weight, setWeight] = useState(value.weightKg === undefined ? '' : one(value.weightUnit === 'kg' ? value.weightKg : kgToLb(value.weightKg)));
  const [age, setAge] = useState(value.ageWeeks === undefined ? '' : String(value.ageWeeks));
  const [perCup, setPerCup] = useState(value.kcalPerCup === undefined ? '' : String(value.kcalPerCup));

  const read = (w: string, u: 'lb' | 'kg', a: string, c: string) => {
    const wn = readNumber(w);
    const kg = typeof wn === 'number' ? (u === 'kg' ? wn : lbToKg(wn)) : undefined;
    const an = readNumber(a);
    const cn_ = readNumber(c);
    return {
      weightKg: kg !== undefined && kg >= WEIGHT_KG.min && kg <= WEIGHT_KG.max ? kg : undefined,
      weightBad: wn === null || (kg !== undefined && (kg < WEIGHT_KG.min || kg > WEIGHT_KG.max)),
      ageWeeks: typeof an === 'number' && an >= AGE_WEEKS.min && an <= AGE_WEEKS.max ? Math.floor(an) : undefined,
      ageBad: an === null || (typeof an === 'number' && (an < AGE_WEEKS.min || an > AGE_WEEKS.max)),
      kcalPerCup: typeof cn_ === 'number' && cn_ >= KCAL_PER_CUP.min && cn_ <= KCAL_PER_CUP.max ? Math.round(cn_) : undefined,
      perCupBad: cn_ === null || (typeof cn_ === 'number' && (cn_ < KCAL_PER_CUP.min || cn_ > KCAL_PER_CUP.max)),
    };
  };
  const now = read(weight, unit, age, perCup);

  const emit = (w: string, u: 'lb' | 'kg', a: string, c: string) => {
    const r = read(w, u, a, c);
    const patch: DogDetails = {};
    if (fields.includes('weight')) { patch.weightKg = r.weightKg; patch.weightUnit = r.weightKg === undefined ? undefined : u; }
    if (fields.includes('age')) patch.ageWeeks = r.ageWeeks;
    if (fields.includes('kcalPerCup')) patch.kcalPerCup = r.kcalPerCup;
    const ok = !(fields.includes('weight') && r.weightBad) && !(fields.includes('age') && r.ageBad) && !(fields.includes('kcalPerCup') && r.perCupBad);
    onChange(patch, ok);
  };

  const odd = now.weightKg !== undefined ? weightProblem(lifeStage, now.weightKg, now.ageWeeks) : null;

  return (
    <div className="space-y-4 text-left">
      {fields.includes('age') && (
        <div>
          <label htmlFor={`${id}-age`} className="block text-sm font-bold text-foreground mb-1">Puppy's age in weeks</label>
          <input
            id={`${id}-age`} inputMode="numeric" autoComplete="off" className={inputClass} value={age} placeholder="for example 14"
            aria-describedby={`${id}-age-help`} aria-invalid={now.ageBad}
            onChange={(e) => { setAge(e.target.value); emit(weight, unit, e.target.value, perCup); }}
          />
          <p id={`${id}-age-help`} className={cn('text-xs mt-1', now.ageBad ? 'text-destructive-ink font-bold' : 'text-muted-foreground')}>
            {now.ageBad ? `Enter whole weeks, ${AGE_WEEKS.min} to ${AGE_WEEKS.max}.` : '3 months is about 13 weeks. 6 months is about 26 weeks.'}
          </p>
        </div>
      )}

      {fields.includes('weight') && (
        <div>
          <label htmlFor={`${id}-weight`} className="block text-sm font-bold text-foreground mb-1">
            {lifeStage === 'puppy' ? "Puppy's weight today" : 'Exact weight today, if you know it'}
          </label>
          <div className="flex gap-2">
            <input
              id={`${id}-weight`} inputMode="decimal" autoComplete="off" className={cn(inputClass, 'flex-1 min-w-0')} value={weight}
              placeholder={unit === 'kg' ? 'for example 5.5' : 'for example 12'} aria-describedby={`${id}-weight-help`} aria-invalid={now.weightBad}
              onChange={(e) => { setWeight(e.target.value); emit(e.target.value, unit, age, perCup); }}
            />
            <div role="group" aria-label="Weight unit" className="flex rounded-xl border-2 border-border overflow-hidden shrink-0">
              {(['lb', 'kg'] as const).map((u) => (
                <button
                  key={u} type="button" aria-pressed={unit === u}
                  onClick={() => { setUnit(u); emit(weight, u, age, perCup); }}
                  className={cn('px-4 text-sm font-black', unit === u ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground')}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
          <p id={`${id}-weight-help`} role="status" className={cn('text-xs mt-1', now.weightBad || odd ? 'text-destructive-ink font-bold' : 'text-muted-foreground')}>
            {now.weightBad
              ? 'Enter the weight as a number and check lb or kg.'
              : odd
                ?? (now.weightKg !== undefined
                  ? `That is ${unit === 'kg' ? `${one(kgToLb(now.weightKg))} lb` : `${one(now.weightKg)} kg`}.`
                  : 'Tip: weigh yourself holding your dog, then without, and subtract.')}
          </p>
        </div>
      )}

      {fields.includes('kcalPerCup') && (
        <div>
          <label htmlFor={`${id}-cup`} className="block text-sm font-bold text-foreground mb-1">Calories per cup on your food label (optional)</label>
          <input
            id={`${id}-cup`} inputMode="numeric" autoComplete="off" className={inputClass} value={perCup} placeholder="for example 380"
            aria-describedby={`${id}-cup-help`} aria-invalid={now.perCupBad}
            onChange={(e) => { setPerCup(e.target.value); emit(weight, unit, age, e.target.value); }}
          />
          <p id={`${id}-cup-help`} className={cn('text-xs mt-1', now.perCupBad ? 'text-destructive-ink font-bold' : 'text-muted-foreground')}>
            {now.perCupBad ? `Enter kcal per cup, ${KCAL_PER_CUP.min} to ${KCAL_PER_CUP.max}.` : 'Look for "kcal/cup" on the bag. Without it we use 350.'}
          </p>
        </div>
      )}

      {fields.includes('health') && (
        <fieldset>
          <legend className="text-sm font-bold text-foreground mb-1">Is your dog pregnant, nursing, ill or on a vet diet right now?</legend>
          <div className="grid grid-cols-2 gap-2">
            {([['none', 'No'], ['special', 'Yes']] as const).map(([v, label]) => (
              <button
                key={v} type="button" aria-pressed={value.health === v} onClick={() => onChange({ health: v }, !(now.weightBad || now.ageBad || now.perCupBad))}
                className={cn('h-12 rounded-xl border-2 text-sm font-bold', value.health === v ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground')}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
};

export default DogDetailsFields;
