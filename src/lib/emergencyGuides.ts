import type { QuizAnswers } from './quizData';
import type { PremiumModule } from './premiumContent';

const ASPCA_POISON = '(888) 426-4435';

/** Free or paid is decided in offerConfig.ts. The text is the same either way. */
export function buildEmergencyGuides(answers: QuizAnswers): PremiumModule[] {
  return [
    {
      id: 'emergency',
      title: 'Emergency red-flag checklist',
      urgent: true,
      items: [
        'Struggling to breathe, a blue, grey or purple tongue or gums, or collapse: go to an emergency vet now.',
        'Heat distress (nonstop panting, vomiting, weakness): cool first, travel second. Move to shade or a cool room, pour cool water over the body and keep air moving with a fan or car air conditioning. Keep water away from the nose and mouth. Then go straight to an emergency vet, call ahead and keep cooling on the way. Do not wait for colder water: any water cooler than the dog helps.',
        `Possible poisoning: note what was eaten and call ASPCA Animal Poison Control ${ASPCA_POISON} (day and night, there is a fee) or a vet. Do not induce vomiting unless they tell you to.`,
        'Sudden inability to walk, wobbly back legs, or crying when picked up: keep the back still, carry your dog on a flat board or a folded blanket, and go to an emergency vet. Do not give human pain medicine.',
        'Do not give human medications, including diphenhydramine, unless a veterinarian tells you the product and the dose for this dog.',
      ],
    },
    {
      id: 'vet-guide',
      title: 'When to call the vet',
      items: [
        answers.lifeStage === 'puppy'
          ? 'Puppies: call the same day for vomiting, diarrhea, weakness or refusing food. Also call about a red lump at the eye (possible cherry eye).'
          : answers.lifeStage === 'senior'
            ? 'Seniors: call sooner for coughing, new lumps, confusion, or a change in thirst or weight.'
            : 'Adults: call for appetite loss beyond a day, repeated vomiting, or a new limp.',
        answers.concern === 'breathing'
          ? 'Breathing was your main concern. Fainting or collapse is an emergency: go now. Noisy breathing that is getting worse needs a vet visit soon, not a home score.'
          : 'Fainting or collapse is an emergency: go now. Noisy breathing needs a vet visit, even if your dog seems used to it. This app cannot grade airway disease.',
        'Bring a food label photo, a weight trend, and a list of supplements to the visit.',
        'Use this guide to prepare questions. It does not replace an exam.',
      ],
    },
  ];
}
