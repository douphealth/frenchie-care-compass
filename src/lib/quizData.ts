import type { DogDetails } from './dogDetails';

export type QuizAnswers = DogDetails & {
  lifeStage: string;
  weight: string;
  /** 1 to 9. 0 means not answered yet. */
  bodyCondition: number;
  concern: string;
  activityLevel: string;
  environment: string[];
};

export const quizSteps = [
  {
    id: 'lifeStage',
    question: "What's your Frenchie's life stage?",
    subtitle: 'This helps us tailor feeding and health recommendations.',
    type: 'single' as const,
    options: [
      { value: 'puppy', label: 'Puppy', description: 'Under 1 year old', hint: 'Changes meals, vaccine schedule and growth advice', icon: 'baby' },
      { value: 'adult', label: 'Adult', description: '1 – 7 years old', hint: 'Changes food amount, exercise and preventive care', icon: 'dog' },
      { value: 'senior', label: 'Senior', description: '7+ years old', hint: 'Changes joint care, vet visits and diet advice', icon: 'heart-pulse' },
    ],
  },
  {
    id: 'concern',
    question: "What's your biggest concern right now?",
    subtitle: "We'll prioritize this area in your care plan.",
    type: 'single' as const,
    options: [
      { value: 'skin', label: 'Skin & Allergies', description: 'Itching, redness, rashes', hint: 'Changes grooming routine & ingredient watchlist', icon: 'shield-alert' },
      { value: 'pulling', label: 'Leash Training', description: 'Pulling, reactivity on walks', hint: 'Adds harness & training protocol', icon: 'move' },
      { value: 'diet', label: 'Diet & Weight', description: 'Food choices, portions', hint: 'Adds food, allergy and weight advice', icon: 'utensils' },
      { value: 'breathing', label: 'Breathing', description: 'Snoring, exercise intolerance', hint: 'Uses the stricter heat and exercise limits', icon: 'wind' },
      { value: 'wellness', label: 'General Wellness', description: 'Preventive care', hint: 'Builds a balanced all-around routine', icon: 'heart' },
    ],
  },
  {
    id: 'weight',
    question: "What does your Frenchie weigh?",
    subtitle: 'Used for the food estimate. The real weight today is best.',
    type: 'single' as const,
    options: [
      { value: 'under20', label: 'Under 20 lb', description: 'Lighter build', hint: 'Food estimate for a typical 17 lb dog', icon: 'feather' },
      { value: '20-28', label: '20 to 28 lb', description: 'Average range', hint: 'Food estimate for a typical 24 lb dog', icon: 'scale' },
      { value: 'over28', label: 'Over 28 lb', description: 'Heavier build', hint: 'Food estimate for a typical 31 lb dog', icon: 'trending-up' },
    ],
  },
  {
    id: 'activityLevel',
    question: "How active is your Frenchie?",
    subtitle: "We'll match exercise recommendations accordingly.",
    type: 'single' as const,
    options: [
      { value: 'low', label: 'Couch Potato', description: 'Prefers lounging', hint: 'Lowers the food estimate and adds enrichment ideas', icon: 'sofa' },
      { value: 'moderate', label: 'Moderate', description: 'Daily walks, some play', hint: 'Standard exercise and heat precautions', icon: 'footprints' },
      { value: 'active', label: 'Active', description: 'Loves running and playing', hint: 'Adds play ideas and a weight-loss check', icon: 'zap' },
    ],
  },
  {
    id: 'environment',
    question: "Where does your Frenchie live?",
    subtitle: 'Select all that apply. This changes the seasonal and safety advice.',
    type: 'multi' as const,
    options: [
      { value: 'apartment', label: 'Apartment', description: 'Indoor living', hint: 'Adds indoor enrichment & noise management', icon: 'building' },
      { value: 'house', label: 'House with Yard', description: 'Outdoor access', hint: 'Adds yard safety & outdoor hazard checks', icon: 'home' },
      { value: 'hot', label: 'Hot Climate', description: 'Warm weather', hint: 'Flags overheating risk & adds cooling protocols', icon: 'sun' },
      { value: 'cold', label: 'Cold Climate', description: 'Cold weather', hint: 'Adds cold-weather gear & exercise adjustments', icon: 'snowflake' },
    ],
  },
];
