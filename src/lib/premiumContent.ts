import { QuizAnswers } from './quizData';
import { dailyFood, foodSentences } from './feeding';
import { heatRule, heatRuleText, OVERHEATING_FIRST_AID } from './heat';
import { buildEmergencyGuides } from './emergencyGuides';

export type PremiumModule = {
  id: string;
  title: string;
  urgent?: boolean;
  items: string[];
};

export function buildPremiumModules(answers: QuizAnswers): PremiumModule[] {
  const food = dailyFood(answers);
  const rule = heatRule(answers);
  const hot = answers.environment.includes('hot');
  const cold = answers.environment.includes('cold');

  return [
    {
      id: 'routine',
      title: 'Daily routine & meal timing',
      items: [
        ...foodSentences(food),
        ...(food.status === 'ok'
          ? [`Measure the day's food once and split it into ${food.meals} equal meals, about ${food.kcalPerMeal} kcal each. ${food.reason}`]
          : [`Split whatever amount your vet or the food label gives into ${food.meals} equal meals.`]),
        'Ask your vet to help you adjust if your dog is gaining or losing weight.',
        'Morning: fresh water, meal, face-fold wipe, and a short walk while the pavement and air are cooler.',
        'Evening: second meal, ear and wrinkle check, and a calm wind-down. Puppies need a midday meal too.',
      ],
    },
    {
      id: 'seasonal',
      title: 'Seasonal care calendar',
      items: [
        'Spring: book the wellness visit and watch for itching. Heartworm prevention goes on all 12 months of the year.',
        hot
          ? 'Summer: this profile includes a hot climate. Keep outings short, carry water, and skip strenuous play in the heat.'
          : 'Summer: French Bulldogs overheat easily. Walk early or late, carry water, and test pavement with your palm for 7 seconds.',
        heatRuleText(rule),
        'Fall: recheck weight if activity drops, and keep a dental note for your next vet visit.',
        cold
          ? 'Winter: this profile includes a cold climate. Use a coat below about 45°F and wipe salt off the paws.'
          : 'Winter: use a coat in a hard chill, wipe paws after walks, and keep a draft-free bed.',
      ],
    },
    ...buildEmergencyGuides(answers),
    {
      id: 'climate',
      title: 'Heat and cold protocol',
      items: [
        'There is no single outdoor temperature that is safe for every French Bulldog. Watch the dog, humidity, sun, and pavement.',
        heatRuleText(rule),
        'Stop at once if panting gets loud or your dog lags behind. Cooling mats and shade help at home. They do not make a hot walk safe.',
        OVERHEATING_FIRST_AID,
      ],
    },
  ];
}
