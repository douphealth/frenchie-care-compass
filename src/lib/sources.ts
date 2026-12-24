/** Where the numbers come from. Each page was opened and read on 2026-12-24. */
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
  /** Same puppy factors as AAHA, and "as much as 30% more or less" between dogs of one weight. */
  merck: {
    label: 'Merck Veterinary Manual, energy needs',
    url: 'https://www.merckvetmanual.com/management-and-nutrition/nutrition-small-animals/nutritional-requirements-of-small-animals',
  },
  /** Risk rises above 70F. At 80 to 90F a flat-faced dog stays out only a few minutes. Humidity makes it worse. */
  petmdHeat: {
    label: 'PetMD: how hot is too hot for dogs (written by a veterinarian)',
    url: 'https://www.petmd.com/dog/general-health/how-hot-is-too-hot-for-dogs',
  },
  /** No exercise at all on hot days for dogs with breathing difficulties. Cool first, then travel. */
  pdsaHeat: {
    label: 'PDSA vet charity: heatstroke in dogs',
    url: 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/heatstroke-in-dogs',
  },
} as const satisfies Record<string, Source>;
