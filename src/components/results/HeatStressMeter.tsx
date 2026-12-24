import { useState } from 'react';
import { motion } from 'framer-motion';
import { Thermometer } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { QuizAnswers } from '@/lib/quizData';
import { HEAT_ZONE_TEXT, HeatZone, heatRule, heatRuleText, heatZone, toC } from '@/lib/heat';
import { SOURCES } from '@/lib/sources';

const zoneColor: Record<HeatZone, string> = { ok: 'bg-success', shorter: 'bg-warning', 'no-exercise': 'bg-destructive' };
const zoneBox: Record<HeatZone, string> = {
  ok: 'bg-success/15 text-success-ink border-success/30',
  shorter: 'bg-warning/15 text-warning-ink border-warning/40',
  'no-exercise': 'bg-destructive/15 text-destructive-ink border-destructive/40',
};

const MIN = 50;
const MAX = 100;
const pct = (f: number) => ((f - MIN) / (MAX - MIN)) * 100;

const HeatStressMeter = ({ answers }: { answers: Pick<QuizAnswers, 'concern' | 'breathing'> }) => {
  // Bands, message and rule text all come from heat.ts. No limits are written here.
  const rule = heatRule(answers);
  const [tempF, setTempF] = useState(65);
  const [touched, setTouched] = useState(false);
  const zone = heatZone(rule, tempF);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="rounded-2xl border-2 border-primary/20 bg-card p-5 shadow-sm print-page"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Thermometer className="w-5 h-5 text-primary" />
        </div>
        <h3 className="font-black text-foreground font-display text-lg leading-tight">Is it too hot for a walk?</h3>
      </div>

      <p className="text-sm text-foreground mb-4">{heatRuleText(rule)}</p>

      <div className="no-print space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-muted-foreground">
            {touched ? 'Outside now' : 'Example. Move the slider to the temperature outside.'}
          </span>
          <span className="text-2xl font-black text-foreground whitespace-nowrap">
            {tempF}°F <span className="text-sm font-bold text-muted-foreground">{toC(tempF)}°C</span>
          </span>
        </div>

        <div className="flex h-2.5 rounded-full overflow-hidden" aria-hidden="true">
          <div className={zoneColor.ok} style={{ width: `${pct(rule.shorterFromF)}%` }} />
          <div className={zoneColor.shorter} style={{ width: `${pct(rule.noExerciseFromF) - pct(rule.shorterFromF)}%` }} />
          <div className={`${zoneColor['no-exercise']} flex-1`} />
        </div>
        <Slider value={[tempF]} onValueChange={(v) => { setTempF(v[0]); setTouched(true); }} min={MIN} max={MAX} step={1} thumbLabel="Outside temperature in °F" />
        <div className="relative h-4 text-[11px] text-muted-foreground" aria-hidden="true">
          <span className="absolute left-0">{MIN}°F</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${pct(rule.shorterFromF)}%` }}>{rule.shorterFromF}°</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${pct(rule.noExerciseFromF)}%` }}>{rule.noExerciseFromF}°</span>
          <span className="absolute right-0">{MAX}°F</span>
        </div>

        <div role="status" data-testid="heat-zone" className={`rounded-xl p-3 text-sm border-2 ${zoneBox[zone]}`}>
          <p className="font-black mb-0.5">{HEAT_ZONE_TEXT[zone].label}</p>
          <p>{HEAT_ZONE_TEXT[zone].message}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-3">
        A cautious rule, because no vet body gives one exact limit for Frenchies. Based on{' '}
        <a href={SOURCES.petmdHeat.url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{SOURCES.petmdHeat.label}</a>{' '}and{' '}
        <a href={SOURCES.pdsaHeat.url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{SOURCES.pdsaHeat.label}</a>.
      </p>
    </motion.div>
  );
};

export default HeatStressMeter;
