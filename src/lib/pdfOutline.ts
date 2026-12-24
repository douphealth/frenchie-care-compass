import { EMERGENCY_GUIDES_FREE } from './offerConfig';

export type PdfTier = 'free' | 'premium';

const VAULT_PAGES = [
  'focus-program',
  'feeding-chart',
  'grooming-checklist',
  'seasonal-calendar',
  'vet-prep',
  'weekly-checklist',
  'emergency-reference',
  'vet-guide',
] as const;

/** Emergency pages in the free download. Empty when the owner keeps them paid. */
export function includedFreePages(guidesFree: boolean = EMERGENCY_GUIDES_FREE): string[] {
  return guidesFree ? ['emergency-reference', 'vet-guide'] : [];
}

/** Extra pages on top of the plan, for the paid and the free PDF. */
export function includedPremiumPages(tier: PdfTier = 'free', includeEmergencyCard = false, guidesFree: boolean = EMERGENCY_GUIDES_FREE): string[] {
  if (tier !== 'premium') return includedFreePages(guidesFree);
  const pages: string[] = [...VAULT_PAGES];
  if (includeEmergencyCard) pages.push('emergency-fridge-card');
  return pages;
}
