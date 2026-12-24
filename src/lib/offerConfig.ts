/**
 * OWNER DECISION: are the "Emergency red-flag checklist" and the "When to call the vet" guide free?
 *
 *   true  = everyone sees both on the results page and gets them in the free PDF.
 *   false = both are part of the paid Care Vault, as on the site before December 2026.
 *
 * This is the only line to change. After changing it: npm test, npm run build, publish the app.
 * The worker does not need a new version for this switch. Prices and checkout are not affected.
 * EMERGENCY_NOW below is always free and always visible, whatever this says.
 */
export const EMERGENCY_GUIDES_FREE: boolean = true;

export const EMERGENCY_NOW =
  'If the tongue or gums are blue, grey or purple now, or your dog has collapsed, go to an emergency vet immediately.';
