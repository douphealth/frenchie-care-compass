/** Where the numbers and the health advice come from. Each page was opened and read on 2026-12-24. */
export type Source = { label: string; url: string };

export const SOURCES = {
  /** Adult dogs: 95 kcal x kg^0.75 (inactive) and 130 kcal x kg^0.75 (active), from NRC 2006. */
  wsava: {
    label: 'WSAVA calorie chart for adult dogs',
    url: 'https://wsava.org/wp-content/uploads/2020/07/Calorie-Needs-for-Healthy-Adult-Dogs-updated-July-2020.pdf',
  },
  /** RER = 70 x kg^0.75. Growth: x3 under 4 months, x2 from 4 months. Inactive or obese prone: x1.0 to x1.2. */
  aaha: {
    label: 'AAHA 2021 energy requirement factors',
    url: 'https://www.aaha.org/wp-content/uploads/globalassets/02-guidelines/2021-nutrition-and-weight-management/resourcepdfs/nutritiongl_box1.pdf',
  },
  /** Same puppy factors as AAHA, and "as much as 30% more or less" between dogs of one weight. Least protein: 22.5% growth, 18% adult. */
  merck: {
    label: 'Merck Veterinary Manual, energy needs',
    url: 'https://www.merckvetmanual.com/management-and-nutrition/nutrition-small-animals/nutritional-requirements-of-small-animals',
  },
  /** Some flat-faced breeds overheat from 21C. Overweight dogs are at higher risk. Exercise is the most common trigger. */
  bwgHeat: {
    label: 'UK Brachycephalic Working Group: heat-related illness in dogs (2021)',
    url: 'https://www.ukbwg.org.uk/wp-content/uploads/2021/06/210609-BWG-Position-Statement-Heat-related-illness-in-dogs.pdf',
  },
  /** No exercise at all on hot days for dogs that are old, young, overweight, unwell or have breathing difficulties. Hand test: 7 seconds. */
  pdsaHeat: {
    label: 'PDSA vet charity: heatstroke in dogs',
    url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/heatstroke-in-dogs',
  },
} as const satisfies Record<string, Source>;

/** The part "What this is based on", the same words on the results page and in the PDF. */
export const BASED_ON_INTRO =
  'The health advice in this plan is based on the published guidelines and studies below. It was compared with them on December 24, 2026, and what did not agree was corrected. No veterinarian has reviewed this app. For your own dog, ask your vet.';

export const OWN_CHOICES =
  'No official number was found for these, so they are our own careful choices: the exact heat steps, the walking minutes, three minutes for a seizure (vets speak of five), the typical weights and 350 kcal per cup.';

export type BasedOn = Source & { use: string };

export const BASED_ON: BasedOn[] = [
  { ...SOURCES.bwgHeat, use: 'heat: some flat-faced breeds overheat from 70°F (21°C)' },
  { ...SOURCES.pdsaHeat, use: 'who should not exercise on hot days, and the hand test for pavement' },
  { label: 'Hall, Carter, O\'Neill 2020, Scientific Reports', url: 'https://doi.org/10.1038/s41598-020-66015-8', use: 'French Bulldogs and heavy dogs get heatstroke more often' },
  { label: 'Hall and others 2023, Veterinary Sciences', url: 'https://doi.org/10.3390/vetsci10070465', use: 'cool first, travel second' },
  { label: 'Cornell University: breathing problems of flat-faced dogs', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/brachycephalic-obstructive-airway-syndrome-boas', use: 'harness, lean weight, when it is an emergency' },
  { label: 'Royal Kennel Club and University of Cambridge: breathing test', url: 'https://www.royalkennelclub.com/health-and-dog-care/health/getting-started-with-health-testing-and-screening/respiratory-function-grading-scheme/', use: 'grading from 12 months' },
  { label: 'Rishniw and others 2012, Research in Veterinary Science', url: 'https://doi.org/10.1016/j.rvsc.2011.12.014', use: 'breaths while asleep' },
  { label: 'Merck Veterinary Manual: dog and cat emergencies', url: 'https://www.merckvetmanual.com/special-pet-topics/emergencies/what-to-do-in-a-dog-or-cat-emergency', use: 'choking and moving an injured dog' },
  { label: 'American College of Veterinary Surgeons: disc disease', url: 'https://www.acvs.org/small-animal/intervertebral-disc-disease/', use: 'back emergencies, weight and jumping' },
  { label: 'Cornell University: managing seizures', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/managing-seizures', use: 'when a seizure is an emergency' },
  { label: 'ASPCA Poison Control: foods to avoid', url: 'https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets', use: 'dangerous foods, plants and the phone number' },
  { label: 'FDA: pain relievers for pets', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/get-facts-about-pain-relievers-pets', use: 'no human medicine' },
  { label: 'FDA: xylitol and dogs', url: 'https://www.fda.gov/consumers/consumer-updates/paws-xylitol-its-dangerous-dogs', use: 'xylitol in peanut butter and gum' },
  { label: 'FDA: questions about diet and heart disease (DCM)', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/questions-answers-fdas-work-potential-causes-non-hereditary-dcm-dogs', use: 'grain-free food' },
  { ...SOURCES.wsava, use: 'calories for adults' },
  { ...SOURCES.aaha, use: 'calories for puppies and less active dogs' },
  { ...SOURCES.merck, use: 'least protein, and how much dogs differ' },
  { label: 'Cornell University: obesity and weight loss', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/obesity-and-weight-loss-dogs', use: 'body score, safe weight loss, treats' },
  { label: 'Olivry and others 2015, guidelines on itchy, allergic skin (ICADA)', url: 'https://doi.org/10.1186/s12917-015-0514-6', use: 'weekly baths, allergy tests' },
  { label: 'Olivry, Mueller, Prélaud 2015, BMC Veterinary Research', url: 'https://doi.org/10.1186/s12917-015-0541-3', use: 'a food trial takes 8 weeks' },
  { label: 'Mueller, Olivry, Prélaud 2016, BMC Veterinary Research', url: 'https://doi.org/10.1186/s12917-016-0633-8', use: 'most common food allergies' },
  { label: 'Harvey and others 2015, Journal of Veterinary Dentistry', url: 'https://doi.org/10.1177/089875641503200102', use: 'brushing teeth every day' },
  { label: 'Merck Veterinary Manual: routine health care of dogs', url: 'https://www.merckvetmanual.com/dog-owners/routine-care-of-dogs/routine-health-care-of-dogs', use: 'checkups and vaccines' },
  { label: 'Sykes and others 2023, ACVIM consensus on leptospirosis', url: 'https://doi.org/10.1111/jvim.16903', use: 'vaccine for all dogs from 12 weeks' },
  { label: 'American Heartworm Society', url: 'https://www.heartwormsociety.org/pet-owner-resources/heartworm-basics', use: 'prevention 12 months a year' },
  { label: 'American Veterinary Society of Animal Behavior: puppy socialization', url: 'https://avsab.org/wp-content/uploads/2019/01/Puppy-Socialization-Position-Statement-FINAL.pdf', use: 'the first three months' },
  { label: 'PDSA vet charity: exercising your puppy', url: 'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/exercising-your-puppy', use: 'no fixed minutes per month of age' },
  { label: 'Barbeau-Grégoire and others 2022, review of trials', url: 'https://doi.org/10.3390/ijms231810384', use: 'joint supplements' },
  { label: 'Cornell University: how to clean your dog\'s ears', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/how-clean-your-dogs-ears', use: 'clean only dirty ears' },
  { label: 'Texas A&M University: how cold is too cold', url: 'https://vetmed.tamu.edu/news/pet-talk/how-cold-is-too-cold/', use: '45°F (7°C) for dogs that live indoors' },
  { label: 'Cornell University: cold-weather tips', url: 'https://www.vet.cornell.edu/about-us/news/20161215/cvm-cold-weather-tips-pet-owners', use: 'signs that a dog is too cold' },
];
