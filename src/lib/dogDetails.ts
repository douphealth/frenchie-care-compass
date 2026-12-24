/**
 * Optional answers that came later than the first version of the quiz.
 * Old saved plans do not have them, so every field may be missing and the app must cope.
 * Shared by the app and by the worker (vault-content).
 */

export type BreathingSound = 'quiet' | 'snoring' | 'raspy' | 'struggling';
export type ExerciseNote = 'normal' | 'tires';

/** Only what the owner tapped. Nothing here is ever filled in for them. */
export type BreathingNotes = {
  sound?: BreathingSound;
  exercise?: ExerciseNote;
  heat?: boolean;
};

export type DogDetails = {
  /** Puppies only. */
  ageWeeks?: number;
  /** Today's real weight, always stored in kg. */
  weightKg?: number;
  weightUnit?: 'lb' | 'kg';
  /** kcal per cup printed on the owner's food. */
  kcalPerCup?: number;
  /** 'special' = pregnant, nursing, ill, or on a vet diet. */
  health?: 'none' | 'special';
  breathing?: BreathingNotes;
};

export const LB_PER_KG = 2.20462;
export const lbToKg = (lb: number) => lb / LB_PER_KG;
export const kgToLb = (kg: number) => kg * LB_PER_KG;

export const AGE_WEEKS = { min: 1, max: 52 } as const;
export const WEIGHT_KG = { min: 0.3, max: 40 } as const;
export const KCAL_PER_CUP = { min: 150, max: 700 } as const;

export function weightBucket(weightKg: number): string {
  const lb = Math.round(kgToLb(weightKg) * 10) / 10;
  return lb < 20 ? 'under20' : lb <= 28 ? '20-28' : 'over28';
}

function numberIn(value: unknown, range: { min: number; max: number }): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= range.min && value <= range.max ? value : undefined;
}

/** Keeps only valid fields. Anything unknown is dropped, never guessed. */
export function parseDogDetails(input: unknown): DogDetails {
  if (!input || typeof input !== 'object') return {};
  const raw = input as Record<string, unknown>;
  const out: DogDetails = {};

  const age = numberIn(raw.ageWeeks, AGE_WEEKS);
  if (age !== undefined) out.ageWeeks = Math.floor(age);
  const weight = numberIn(raw.weightKg, WEIGHT_KG);
  if (weight !== undefined) out.weightKg = weight;
  if (raw.weightUnit === 'lb' || raw.weightUnit === 'kg') out.weightUnit = raw.weightUnit;
  const perCup = numberIn(raw.kcalPerCup, KCAL_PER_CUP);
  if (perCup !== undefined) out.kcalPerCup = Math.round(perCup);
  if (raw.health === 'none' || raw.health === 'special') out.health = raw.health;

  if (raw.breathing && typeof raw.breathing === 'object') {
    const b = raw.breathing as Record<string, unknown>;
    const notes: BreathingNotes = {};
    if (b.sound === 'quiet' || b.sound === 'snoring' || b.sound === 'raspy' || b.sound === 'struggling') notes.sound = b.sound;
    if (b.exercise === 'normal' || b.exercise === 'tires') notes.exercise = b.exercise;
    if (b.heat === true) notes.heat = true;
    if (Object.keys(notes).length > 0) out.breathing = notes;
  }
  return out;
}

/** "24 lb (10.9 kg)", with the owner's own unit first. */
export function formatWeight(weightKg: number, unit: 'lb' | 'kg' = 'lb'): string {
  const one = (n: number) => String(Math.round(n * 10) / 10);
  const lb = `${one(kgToLb(weightKg))} lb`;
  const kg = `${one(weightKg)} kg`;
  return unit === 'kg' ? `${kg} (${lb})` : `${lb} (${kg})`;
}
