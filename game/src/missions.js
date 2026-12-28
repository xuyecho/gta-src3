// missions.js - Lina Mares story chain in Bahia Coral (5 missions).
// Each mission: steps with a target point, optional needsCar / timer / heat.
export const STORY_INTRO = [
  'Bahia Coral, 34 degrees and no mercy.',
  'Lina Mares used to run legal deliveries. Then her brother Nico',
  'borrowed from the Caleta syndicate - and vanished.',
  'Old friend Tito offers work: drive, deliver, do not ask.',
  'Earn enough, buy Nico\'s freedom. Cross the syndicate, and the',
  'Patrulla Coral will be the least of your problems.',
].join('\n');
export const MISSIONS = [
  {
    title: 'M1 - First Run for Tito',
    brief: 'Take Tito\'s parcel to Marina Azul, south of the city.',
    steps: [
      { text: 'Pick up the parcel outside Garaje Tito', x: 620, y: 1180, r: 55 },
      { text: 'Deliver the parcel to Marina Azul', x: 420, y: 2760, r: 65 },
    ], reward: 350,
  },
  {
    title: 'M2 - A Coupe for the Collector',
    brief: 'A collector wants a yellow Solstice Coupe. Steal one and bring it to Garaje Tito.',
    steps: [
      { text: 'Steal a yellow Solstice Coupe (F near a car)', x: 1150, y: 420, r: 700, needsModel: 'Solstice Coupe' },
      { text: 'Deliver the coupe to Garaje Tito', x: 620, y: 1180, r: 65, needsCar: true },
    ], reward: 600,
  },
  {
    title: 'M3 - Cash on the Sand',
    brief: 'Grab the syndicate cash drop at Playa Serena, then lose the heat and reach the safehouse.',
    steps: [
      { text: 'Grab the cash drop at Playa Serena', x: 1500, y: 2950, r: 60, heat: 50 },
      { text: 'Lose your wanted stars, then reach Palm Court safehouse', x: 1150, y: 420, r: 65, needsCalm: true },
    ], reward: 900,
  },
  {
    title: 'M4 - Mercado Sprint',
    brief: 'Beat the clock: hit every checkpoint around Mercado Sol.',
    steps: [
      { text: 'Checkpoint 1 - west gate of Mercado Sol', x: 1900, y: 1150, r: 60, timerAdd: 55 },
      { text: 'Checkpoint 2 - north avenue', x: 2150, y: 560, r: 60 },
      { text: 'Checkpoint 3 - east docks road', x: 2680, y: 1150, r: 60 },
      { text: 'Finish at Mercado Sol', x: 2150, y: 1150, r: 65 },
    ], reward: 1100, timer: 55,
  },
  {
    title: 'M5 - The Harbor Ledger (Finale)',
    brief: 'Steal the ledger briefcase at Puerto Coral Docks and escape to Faro Lighthouse. Buy Nico free.',
    steps: [
      { text: 'Take the ledger at Puerto Coral Docks', x: 2680, y: 620, r: 60, heat: 75 },
      { text: 'Escape to Faro Lighthouse', x: 2920, y: 2920, r: 75, needsCar: false },
    ], reward: 2500,
  },
];
export function currentStep(missionIdx, stepIdx) {
  if (missionIdx >= MISSIONS.length) return null;
  return MISSIONS[missionIdx].steps[stepIdx] || null;
}
