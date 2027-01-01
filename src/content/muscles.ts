import type { Pair } from '../types';

// Muscle knowledge: short pages with matching exercises from the app.
export type MuscleId = 'chest' | 'back' | 'shoulders' | 'arms' | 'core' | 'legs';

export interface Muscle {
  id: MuscleId;
  name: Pair;
  text: Pair;
  exerciseIds: string[];
}

export const MUSCLES: Muscle[] = [
  {
    id: 'chest',
    name: { de: 'Brust', en: 'Chest' },
    text: {
      de: 'Die Brust drückt die Arme nach vorn und bringt sie wieder zurück. Liegestütze trainieren sie in allen Varianten. Wand- und Knie-Liegestütze machen den Einstieg leichter.',
      en: 'The chest pushes the arms forward and brings them back. Push-ups train it in every variation. Wall push-ups and knee push-ups make the start easier.',
    },
    exerciseIds: ['wall-pushup', 'knee-pushup', 'pushup', 'pseudo-planche-pushup', 'planche-lean', 'tuck-planche', 'straddle-planche', 'planche'],
  },
  {
    id: 'back',
    name: { de: 'Rücken', en: 'Back' },
    text: {
      de: 'Der Rücken zieht die Arme nach hinten und hält die Wirbelsäule aufrecht. Rudern und Hängen bauen ihn auf. Klimmzüge sind die Königsübung für den oberen Rücken.',
      en: 'The back pulls the arms behind the body and keeps the spine upright. Rows and hanging build it. Pull-ups are the main exercise for the upper back.',
    },
    exerciseIds: ['incline-row', 'low-row', 'dead-hang', 'active-hang', 'negative-pullup', 'pullup', 'muscle-up', 'tuck-front-lever', 'advanced-tuck-front-lever', 'straddle-front-lever', 'front-lever', 'superman-hold'],
  },
  {
    id: 'shoulders',
    name: { de: 'Schultern', en: 'Shoulders' },
    text: {
      de: 'Die Schultern heben die Arme über den Kopf und halten sie stabil. Pike-Liegestütze und Handstand-Varianten kräftigen sie. Für die Planche übernehmen sie viel Gewicht.',
      en: 'The shoulders lift the arms overhead and keep them stable. Pike push-ups and handstand variations strengthen them. In the planche they carry much of the weight.',
    },
    exerciseIds: ['pike-pushup', 'feet-elevated-pike-pushup', 'wall-handstand', 'freestanding-handstand', 'wall-handstand-pushup', 'handstand-pushup', 'frog-stand', 'planche-lean', 'tuck-planche', 'straddle-planche', 'planche'],
  },
  {
    id: 'arms',
    name: { de: 'Arme', en: 'Arms' },
    text: {
      de: 'Die Arme beugen und strecken sich beim Drücken und beim Ziehen. Dips treffen die Rückseite, Klimmzüge und enge Liegestütze beide Seiten. Hängen kräftigt den Griff.',
      en: 'The arms bend and straighten when pushing and pulling. Dips work the back of the arm, pull-ups and push-ups work both sides. Hanging strengthens the grip.',
    },
    exerciseIds: ['chair-dip', 'straight-leg-dip', 'wall-pushup', 'knee-pushup', 'pushup', 'pseudo-planche-pushup', 'negative-pullup', 'pullup', 'muscle-up', 'active-hang', 'dead-hang'],
  },
  {
    id: 'core',
    name: { de: 'Rumpf', en: 'Core' },
    text: {
      de: 'Der Rumpf hält den Körper gerade, während Arme und Beine arbeiten. Stützen und Halten trainieren diese Fähigkeit direkt. Beinheben trifft vor allem die Bauchmuskeln.',
      en: 'The core keeps the body straight while the arms and legs work. Planks and holds train this ability directly. Leg raises target the abdominal muscles.',
    },
    exerciseIds: ['plank', 'knee-plank', 'side-plank', 'hollow-tuck', 'hollow-hold', 'leg-raise', 'bent-knee-raise', 'hanging-knee-raise', 'hanging-leg-raise', 'superman-hold'],
  },
  {
    id: 'legs',
    name: { de: 'Beine', en: 'Legs' },
    text: {
      de: 'Die Beine tragen dich beim Gehen, Stehen und Treppensteigen. Kniebeugen und Ausfallschritte kräftigen Oberschenkel und Gesäß. Der Wandsitz hält die Spannung ohne Bewegung.',
      en: 'The legs carry you when walking, standing and climbing stairs. Squats and split squats strengthen thighs and glutes. The wall sit holds the tension without movement.',
    },
    exerciseIds: ['walk', 'squat', 'supported-squat', 'split-squat', 'supported-split-squat', 'pistol-squat', 'glute-bridge', 'wall-sit'],
  },
];

export function musclesForExercise(exerciseId: string): Muscle[] {
  return MUSCLES.filter((m) => m.exerciseIds.includes(exerciseId));
}
