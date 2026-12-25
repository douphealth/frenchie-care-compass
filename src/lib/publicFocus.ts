/**
 * Public names for the paid program. Week-by-week actions stay on the server.
 * Titles match buildFocusProgram so the teaser is the real program name. src/test/vaultPreview.test.tsx checks it.
 */
const PROGRAMS: Record<string, { title: string; weeks: string[] }> = {
  skin: { title: '4-week skin & itch reset', weeks: ['Baseline', 'Remove the extras', 'Bathing and ears', 'Review'] },
  pulling: { title: '4-week loose-leash plan', weeks: ['Gear and a marker word', 'Hallway and yard', 'Quiet streets', 'Distractions at a distance'] },
  diet: { title: '4-week feeding & weight plan', weeks: ['Measure everything', 'Treat budget', 'First adjustment', 'Review'] },
  breathing: { title: '4-week breathing & heat log', weeks: ['Record a baseline', 'Remove airway pressure and heat', 'Weight and nostrils', 'Vet visit with evidence'] },
  wellness: { title: '4-week preventive-care baseline', weeks: ['Records', 'Teeth', 'Nose-to-tail check', 'Plan the year'] },
};

const program = (concern: string) => PROGRAMS[concern] || PROGRAMS.wellness;

export const publicFocusTitle = (concern: string): string => program(concern).title;
export const publicFocusWeeks = (concern: string): string[] => program(concern).weeks;
