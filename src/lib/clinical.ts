import type { BreathingNotes } from './dogDetails';

/**
 * Owner-facing notes. These do not diagnose airway disease. A veterinarian has to examine the dog.
 * Food amounts live in feeding.ts and the heat rule in heat.ts.
 */

export type BoasLevel = 'none' | 'low' | 'moderate' | 'urgent';

export type BoasResult = {
  level: BoasLevel;
  /** Notes for the vet. Each one repeats something the owner tapped, never a default. */
  reasons: string[];
};

export function boasScore(notes: BreathingNotes | undefined): BoasResult {
  const reasons: string[] = [];
  if (notes?.sound && notes.sound !== 'quiet') {
    reasons.push({ snoring: 'Snoring sounds while awake and resting', raspy: 'Raspy breathing at rest', struggling: 'Struggling to breathe at rest' }[notes.sound]);
  }
  if (notes?.exercise === 'tires') reasons.push('Tires or needs to stop sooner than other dogs');
  if (notes?.heat) reasons.push('Struggles in warm weather');

  if (notes?.sound === 'struggling') return { level: 'urgent', reasons };
  if (reasons.length > 0) return { level: 'moderate', reasons };
  return { level: notes?.sound || notes?.exercise ? 'low' : 'none', reasons };
}
