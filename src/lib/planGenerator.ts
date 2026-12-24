import { QuizAnswers } from './quizData';
import { dailyFood, foodSentences } from './feeding';
import { heatRule, heatRuleText, OVERHEATING_FIRST_AID } from './heat';

export type PlanSection = {
  icon: string;
  title: string;
  items: string[];
  articleLink?: { label: string; url: string };
};

/* ─── helpers ──────────────────────────────────────── */

function weightLbs(w: string): { min: number; max: number; label: string } {
  if (w === 'under20') return { min: 10, max: 19, label: 'under 20 lb' };
  if (w === '20-28') return { min: 20, max: 28, label: '20 to 28 lb' };
  return { min: 29, max: 38, label: 'over 28 lb' };
}

function walkMinutes(stage: string, activity: string): { min: number; max: number } {
  if (stage === 'puppy') return { min: 10, max: 20 };
  if (stage === 'senior') return { min: 10, max: 15 };
  if (activity === 'low') return { min: 15, max: 20 };
  if (activity === 'active') return { min: 25, max: 35 };
  return { min: 20, max: 25 };
}

/** The least protein in a complete food (AAFCO, from the Merck Veterinary Manual), counted without the water in the food. */
const leastProtein = (stage: string) => stage === 'puppy' ? '22.5%' : '18%';

/* ─── main generator ───────────────────────────────── */

export function generatePlan(answers: QuizAnswers): PlanSection[] {
  const { lifeStage, weight, bodyCondition, concern, activityLevel, environment } = answers;
  const sections: PlanSection[] = [];
  const wt = weightLbs(weight);
  const food = dailyFood(answers);
  const rule = heatRule(answers);
  const walk = walkMinutes(lifeStage, activityLevel);

  /* ── 1. FEEDING ── */
  const feeding: PlanSection = {
    icon: '🍽️',
    title: 'Personalized Feeding Plan',
    items: [],
    articleLink: { label: 'Healthy Treats Guide', url: 'https://frenchyfab.com/french-bulldog-healthy-treats-guide/' },
  };

  // Numbers and wording come from feeding.ts, the same as the card, the PDF and the paid modules.
  feeding.items.push(...foodSentences(food));
  if (food.status === 'ok') {
    feeding.items.push(`Measure the day's food once and split it into ${food.meals} equal meals, about ${food.kcalPerMeal} kcal each. ${food.reason}`);
  }
  feeding.items.push(`Look for "complete and balanced" for ${lifeStage === 'puppy' ? 'growth' : 'adult dogs'} on the label. Such a food has at least ${leastProtein(lifeStage)} protein, counted without the water in it.`);

  if (lifeStage === 'puppy') {
    feeding.items.push('Compare any number here with the feeding table on the bag for the age and weight your puppy is now.');
    feeding.items.push('Stay on puppy food until your vet says growth is finished, in most dogs at about 12 months. Then change over slowly, over about a week.');
    feeding.items.push('Measure every meal instead of leaving food out all day.');
  } else if (lifeStage === 'senior') {
    feeding.items.push('Ask your vet whether a senior or joint-support food suits your dog.');
    feeding.items.push('Change foods slowly, over about a week, to avoid stomach upset.');
    feeding.items.push('Warming food slightly can help a fussy eater. If appetite has been down for more than a day, call your vet.');
  } else {
    feeding.items.push('Feed at the same times every day.');
    feeding.items.push('Ask your vet before choosing a grain-free food. The FDA has looked into reports of heart disease (DCM) in dogs, many on such foods. A cause has not been proven.');
  }

  if (bodyCondition >= 7 && lifeStage !== 'puppy') {
    feeding.items.push(`Body score ${bodyCondition}/9 suggests overweight. Drop high-calorie treats and ask your vet for a target weight.`);
    feeding.items.push('Swap treats with frozen green beans or blueberries for low-cal rewards.');
  } else if (bodyCondition <= 3) {
    feeding.items.push('Ask about parasites, gut problems and a target weight, and weigh weekly until then.');
  }

  if (concern === 'diet') {
    feeding.items.push('If you suspect a food allergy, ask your vet about a supervised elimination diet before switching foods.');
    feeding.items.push('Keep a food diary for 2 weeks noting stool quality, energy, and skin changes.');
    feeding.items.push('Food allergies in dogs are most often to a protein, such as beef, dairy or chicken.');
  }

  if (activityLevel === 'active' && lifeStage !== 'puppy' && food.status === 'ok') {
    feeding.items.push('If an active Frenchie at an ideal body score starts losing weight, add about 10% and weigh again in a week.');
  } else if (activityLevel === 'low' && bodyCondition > 3) {
    feeding.items.push('Less active Frenchies gain weight easily, so keep portions measured.');
  }

  sections.push(feeding);

  /* ── 2. GROOMING ── */
  const grooming: PlanSection = {
    icon: '🧴',
    title: 'Grooming Routine',
    items: [],
    articleLink: { label: 'Complete Grooming Blueprint', url: 'https://frenchyfab.com/grooming-your-french-bulldog-complete-guide/' },
  };

  grooming.items.push('Clean facial wrinkles every day with a damp cloth, then dry them well to prevent yeast.');
  grooming.items.push('Brush the coat 2 to 3 times per week with a rubber curry brush to reduce shedding.');

  if (concern === 'skin') {
    grooming.items.push('Use a gentle dog shampoo without perfume, or the one your vet prescribed.');
    grooming.items.push('Ask your vet how often to bathe. For itchy, allergic skin, guidelines advise a bath about once a week with a mild shampoo and lukewarm water. Stop if the skin gets drier or redder.');
    grooming.items.push('If the skin is dry, ask your vet about a leave-in conditioner.');
    grooming.items.push('Check between toes and inside ears weekly for redness or yeast smell.');
    grooming.items.push('Use unscented, alcohol-free wipes for wrinkle cleaning.');
  } else {
    grooming.items.push('Bathe every 4 to 6 weeks with a gentle, pH-balanced dog shampoo.');
    grooming.items.push('Check the ears weekly and use a dog ear cleaner when they look dirty. Redness or smell needs a vet.');
  }

  grooming.items.push('Trim nails every 2 to 3 weeks. If you hear them click on the floor, they are too long.');
  grooming.items.push('Brush teeth every day with dog toothpaste. Every other day still helps. Once a week does much less.');

  if (environment.includes('hot')) {
    grooming.items.push('Rinse paws after outdoor time to remove allergens and hot pavement residue.');
  }

  if (lifeStage === 'puppy') {
    grooming.items.push('Handle paws, ears and mouth gently every day now. It makes grooming easier later.');
  }

  sections.push(grooming);

  /* ── 3. EXERCISE ── */
  const exercise: PlanSection = {
    icon: '🏃',
    title: 'Exercise Plan',
    items: [],
  };

  if (lifeStage === 'puppy') {
    exercise.items.push('Several short walks and play times a day, at your puppy\'s pace, with rest whenever it wants. No study supports a fixed number of minutes per month of age.');
    exercise.items.push('Focus on play sessions and socialization over structured walks.');
    exercise.items.push('Limit jumping, twisting and skidding until your puppy is fully grown, in most dogs at about 12 months.');
  } else if (lifeStage === 'senior') {
    exercise.items.push(`Two gentle ${walk.min} to ${walk.max} minute walks per day at your Frenchie's pace.`);
    exercise.items.push('Substitute one walk with mental enrichment (puzzle toys, snuffle mats).');
    exercise.items.push('Watch for lagging behind, limping or not wanting to walk. These can be signs of joint pain.');
  } else {
    exercise.items.push(`Two ${walk.min} to ${walk.max} minute walks per day, plus one interactive play session.`);
    if (activityLevel === 'active') {
      exercise.items.push('Add fetch, tug-of-war, or flirt pole sessions (keep bursts under 5 minutes).');
      exercise.items.push('Try scent games. They tire the mind without hard running.');
    } else if (activityLevel === 'low') {
      exercise.items.push('Even low-energy Frenchies need daily walks when the weather is cool enough.');
      exercise.items.push('Use food puzzles to provide mental stimulation at home.');
    } else {
      exercise.items.push('Mix walk routes weekly to provide new smells and mental stimulation.');
    }
  }

  // One heat rule for every dog, stricter with breathing trouble. See heat.ts.
  exercise.items.push(heatRuleText(rule));

  if (rule.strict) {
    exercise.items.push('Stop at once for heavy panting. For blue, grey or purple gums, or collapse, go to an emergency vet now.');
    exercise.items.push('Walk in the coolest part of the day, and check the temperature first.');
  }

  if (environment.includes('hot')) {
    exercise.items.push('Carry fresh water on every walk and offer it often.');
    exercise.items.push('Test the pavement with your hand. If you cannot keep your palm there for 7 seconds, it is too hot for paws.');
    exercise.items.push('A cooling vest can help on a short outing. It does not change the heat rule above.');
  }

  if (environment.includes('cold')) {
    exercise.items.push('Use a warm coat or insulated sweater for walks below 45°F.');
    exercise.items.push('Wipe paws after walks to remove ice-melt chemicals.');
    exercise.items.push('Keep walks shorter in extreme cold. Frenchies have a thin coat.');
  }

  if (bodyCondition >= 7) {
    exercise.items.push(`At body score ${bodyCondition}/9, build exercise up slowly: add a few minutes a week, only while breathing stays easy and never in the heat.`);
  }

  sections.push(exercise);

  /* ── 4. HEALTH WATCH-OUTS ── */
  const health: PlanSection = {
    icon: '⚠️',
    title: 'Health Watch-Outs',
    items: [],
  };

  health.items.push(lifeStage === 'puppy'
    ? 'Book vet visits every 3 to 4 weeks until your puppy is 4 months old.'
    : lifeStage === 'senior'
      ? 'Book a full checkup at least twice a year.'
      : 'Book a full checkup at least once a year, and sooner if anything changes.');

  if (lifeStage === 'puppy') {
    health.items.push('Finish the puppy vaccines, including distemper, parvovirus and rabies. Ask about leptospirosis too: specialists advise it for all dogs from 12 weeks. Bordetella depends on where your puppy meets other dogs.');
    health.items.push('Ask your vet when to spay or neuter. The right age depends on the dog.');
    health.items.push('Watch for cherry eye (a red bulge in the corner of the eye), which is common in Frenchie pups.');
    health.items.push('Ask your vet to check breathing at each puppy visit. Formal BOAS grading starts at 12 months.');
  } else if (lifeStage === 'senior') {
    health.items.push('Ask your vet about blood and urine tests at these visits. They can show kidney or liver problems early.');
    health.items.push('Have teeth checked at every visit. If a cleaning under anesthesia is needed, ask how the clinic manages flat-faced dogs.');
    health.items.push('Monitor for cognitive dysfunction: disorientation, night waking, potty regression.');
    health.items.push('Check for new lumps and show any to your vet.');
  } else {
    health.items.push('Keep vaccinations current. Leptospirosis needs a booster every year, others less often. Follow your local rabies law, and ask your vet whether titer tests make sense for the others.');
    health.items.push('Have a dental exam at least once a year, and ask whether a professional cleaning is needed.');
  }

  if (concern === 'breathing') {
    health.items.push('Ask your vet about a BOAS breathing assessment, and whether surgery would help.');
    health.items.push('Walk on a harness, not a collar, so nothing presses on the throat.');
    health.items.push('Keep your Frenchie lean. Extra weight makes breathing harder.');
    health.items.push('Show your vet if the nostrils look narrow or pinched.');
  }

  if (concern === 'skin') {
    health.items.push('Skin and blood allergy tests help to plan treatment after a vet has found an allergy to pollen, dust or mites. They cannot show a food allergy. A supervised diet trial of about 8 weeks can.');
    health.items.push('Ask your veterinarian about omega-3s for skin support. This guide does not set a milligram dose.');
    health.items.push('If itching is severe, ask your vet about prescription treatment.');
    health.items.push('Redness between the toes is common. Ask your veterinarian before using an antiseptic soak.');
  }

  if (environment.includes('hot')) {
    health.items.push(`Heatstroke is an emergency. ${OVERHEATING_FIRST_AID}`);
    health.items.push('Never leave your Frenchie in a parked car, even with windows cracked.');
  }

  if (weight === 'over28' && bodyCondition >= 6) {
    health.items.push(`French Bulldogs are prone to disc disease (IVDD). At ${wt.label} and body score ${bodyCondition}/9, losing weight takes load off the back. Wobbly or dragging back legs are an emergency.`);
    health.items.push('Avoid jumping on and off furniture. Use a ramp or pet stairs.');
  }

  sections.push(health);

  /* ── 5. SUPPLEMENTS ── */
  const supplements: PlanSection = {
    icon: '💊',
    title: 'Supplement Recommendations',
    items: [],
    articleLink: { label: 'Supplement Guide: Puppy to Senior', url: 'https://frenchyfab.com/supplements-for-french-bulldogs-what-you-need-to-know/' },
  };

  supplements.items.push('Ask your vet before starting a probiotic. Not every dog needs one.');

  if (lifeStage === 'senior') {
    supplements.items.push('Ask your veterinarian before buying a joint supplement. A 2022 review of trials found no pain relief from glucosamine and chondroitin in dogs and cats, and better results with omega-3.');
    supplements.items.push('Ask your veterinarian about an omega-3 (EPA/DHA) dose for coat, skin, and joints. Do not copy a milligram amount from a general article.');
    supplements.items.push('Heart and liver supplements, including CoQ10 or SAMe, belong in a veterinary plan if your dog needs them.');
  } else if (lifeStage === 'puppy') {
    supplements.items.push('Choose a puppy food that already includes DHA unless your veterinarian recommends an added source.');
    supplements.items.push('Ask your veterinarian before adding fish oil. Extra calcium can harm growing bones, so do not supplement calcium unless prescribed.');
  } else {
    supplements.items.push('Ask your veterinarian about an omega-3 (EPA/DHA) dose before buying a bottle.');
  }

  if (concern === 'skin') {
    supplements.items.push('Do not start quercetin, vitamin E, or other skin supplements from a fixed dose in this guide. Ask your veterinarian, especially if your dog already takes medication.');
  }

  if (concern === 'breathing') {
    supplements.items.push('No supplement treats noisy breathing. A lean body weight helps more.');
    supplements.items.push('Do not add anti-inflammatory supplements for breathing without a veterinary exam.');
  }

  if (concern === 'diet') {
    supplements.items.push('Use digestive enzymes only if your vet has found a problem that needs them.');
    supplements.items.push('Plain pumpkin (not pie filling) is a common fiber add-in. Ask your vet how much suits your dog.');
  }

  if (bodyCondition >= 7) {
    supplements.items.push('No supplement replaces measured meals for weight loss.');
  }

  sections.push(supplements);

  /* ── 6. ENVIRONMENT-SPECIFIC ── */
  if (environment.length > 0) {
    const env: PlanSection = {
      icon: '🏠',
      title: 'Environment & Safety',
      items: [],
    };

    if (environment.includes('apartment')) {
      env.items.push('Keep a toilet schedule: first thing in the morning, after meals and before bed.');
      env.items.push('Use puzzle feeders and snuffle mats to burn mental energy indoors.');
      env.items.push('Socialize in controlled settings to prevent reactivity from limited exposure.');
      if (activityLevel === 'low') {
        env.items.push('Apartment dogs still need daily walks when the weather is cool enough.');
      }
    }

    if (environment.includes('house')) {
      env.items.push('Check fence gaps, and fence off pools. Do not count on a Frenchie being able to swim.');
      env.items.push('Provide shade and fresh water outdoors at all times.');
      if (lifeStage === 'puppy') {
        env.items.push('Puppy-proof the yard: remove toxic plants (sago palm, azaleas, lily of the valley).');
      }
    }

    if (environment.includes('hot')) {
      env.items.push('Keep a cool room at home with AC or fans.');
      env.items.push('Provide a cooling mat or elevated mesh bed.');
      env.items.push('Freeze a Kong with plain, xylitol-free peanut butter for a cooling treat (xylitol is toxic to dogs, so check the label).');
    }

    if (environment.includes('cold')) {
      env.items.push('Provide a warm, draft-free sleeping area with an elevated bed.');
      env.items.push('Go out only briefly when it is below freezing. No number of minutes is safe for every dog: go in when your dog shivers, lifts its paws or does not want to walk.');
      env.items.push('Consider dog booties to protect paws from salt and ice.');
    }

    sections.push(env);
  }

  /* ── 7. CONCERN-SPECIFIC DEEP DIVE ── */
  if (concern === 'pulling') {
    sections.push({
      icon: '🦮',
      title: 'Leash Training & Harness Tips',
      items: [
        'Use a front-clip harness, never a neck collar, for a dog that pulls.',
        'Practice "stop & wait": freeze when your Frenchie pulls, walk when there\'s slack.',
        'Reward heel position with high-value treats (cheese, chicken) during walks.',
        'Start with short training walks before longer outings.',
        'Change direction often, so your Frenchie learns to watch you.',
        'Everyone at home should follow the same leash rules.',
        'Frenchies are strong for their size, so start training early.',
      ],
      articleLink: { label: 'Best Harness for Frenchies That Pull', url: 'https://frenchyfab.com/best-harness-for-french-bulldog-that-pulls/' },
    });
  }

  if (concern === 'wellness') {
    sections.push({
      icon: '💚',
      title: 'Preventive Wellness Checklist',
      items: [
        `Aim for body score 4 to 5 out of 9 (you chose ${bodyCondition}/9).`,
        'Keep a steady daily routine.',
        'Rotate toys weekly to prevent boredom.',
        'Practice handling paws, ears and mouth, so vet visits are calmer.',
        lifeStage === 'puppy'
          ? 'The first three months matter most for socializing. Puppy classes can start at 7 to 8 weeks, at least 7 days after the first vaccines.'
          : 'Continue exposing your Frenchie to new environments to maintain confidence.',
        'Use puzzle toys daily. They tire the mind without heat or hard running.',
      ],
    });
  }

  return sections;
}
