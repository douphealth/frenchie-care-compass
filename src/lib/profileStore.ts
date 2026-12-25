import { QuizAnswers } from './quizData';
import { PlanSection } from './planGenerator';
import { Entitlement } from './entitlement';

const KEY = 'frenchie_profile_v1';

export type StoredProfile = {
  answers?: QuizAnswers;
  plan?: PlanSection[];
  email?: string;
  step?: number;
  screen?: string;
  leadCaptured?: boolean;
  completedAt?: string;
  /** Written only after the server confirms a paid Stripe session. */
  entitlement?: Entitlement;
};

/** Holds the profile for this visit when the browser refuses to save it, so the plan and a confirmed purchase still open. */
let memory: StoredProfile | null = null;

export function loadProfile(): StoredProfile {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredProfile;
  } catch {
    return {};
  }
}

export function saveProfile(patch: Partial<StoredProfile>) {
  const next = { ...loadProfile(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    memory = null;
  } catch {
    memory = next;
  }
}

export function clearProfile() {
  // Starting over clears the quiz, never the paid access.
  const { entitlement, email, leadCaptured } = loadProfile();
  memory = null;
  try { localStorage.removeItem(KEY); } catch { /* */ }
  if (entitlement) saveProfile({ entitlement, email, leadCaptured });
}
