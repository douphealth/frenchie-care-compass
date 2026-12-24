import { EMERGENCY_NOW } from '@/lib/offerConfig';

/** Free and visible on every page, whatever EMERGENCY_GUIDES_FREE says. Also printed. */
const EmergencyNow = () => (
  <p role="note" data-testid="emergency-now" className="bg-destructive/10 border-b-2 border-destructive/40 px-5 py-2.5 text-center text-sm font-bold text-destructive-ink">
    {EMERGENCY_NOW}
  </p>
);

export default EmergencyNow;
