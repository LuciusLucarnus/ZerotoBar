import type { Pair, Unit } from '../types';

export interface Exercise {
  id: string;
  name: Pair;
  unit: Unit;
  /** Default target for custom routines. */
  target: number;
  /** Step size for the value stepper. */
  step: number;
  cue: Pair;
  /** Hold exercise: the set is timed with start, pause and saved hold time. */
  timed?: boolean;
}

export const EXERCISES: Exercise[] = [
  // Pre-phase
  {
    id: 'wall-pushup',
    name: { de: 'Wand-Liegestütz', en: 'Wall push-up' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'Hände auf Schulterhöhe an die Wand, Körper gerade, langsam absenken.',
      en: 'Hands on the wall at shoulder height, body straight, lower slowly.',
    },
  },
  {
    id: 'knee-pushup',
    name: { de: 'Knie-Liegestütz', en: 'Knee push-up' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Knie auf dem Boden, der Körper bildet eine Linie von Kopf bis Knie.',
      en: 'Knees on the floor, the body forms one line from head to knees.',
    },
  },
  {
    id: 'chair-dip',
    name: { de: 'Stuhl-Dip', en: 'Chair dip' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Hände an die Stuhlkante, Ellenbogen nach hinten, langsam beugen.',
      en: 'Hands on the chair edge, elbows back, bend slowly.',
    },
  },
  {
    id: 'incline-row',
    name: { de: 'Schräges Rudern', en: 'Incline row' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'Unter eine Tischkante greifen, Körper gerade, Brust zur Kante ziehen.',
      en: 'Grip a table edge, keep the body straight, pull the chest to the edge.',
    },
  },
  {
    id: 'walk',
    name: { de: 'Gehen', en: 'Walking' },
    unit: 'min',
    target: 25,
    step: 5,
    cue: {
      de: 'Zügig gehen, die Atmung bleibt ruhig. Jede Minute zählt.',
      en: 'Walk briskly, keep breathing calmly. Every minute counts.',
    },
  },
  {
    id: 'dead-hang',
    name: { de: 'Passives Hängen', en: 'Dead hang' },
    unit: 'sec',
    target: 20,
    step: 5,
    cue: {
      de: 'Stange fest greifen, Schultern locker lassen, ruhig atmen.',
      en: 'Grip the bar, let the shoulders relax, breathe calmly.',
    },
  },
  // Full-body session
  {
    id: 'pushup',
    name: { de: 'Liegestütz', en: 'Push-up' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Hände unter den Schultern, der Körper bleibt steif wie ein Brett.',
      en: 'Hands under the shoulders, keep the body stiff like a plank.',
    },
  },
  {
    id: 'squat',
    name: { de: 'Kniebeuge', en: 'Squat' },
    unit: 'reps',
    target: 12,
    step: 1,
    cue: {
      de: 'Füße hüftbreit, Knie über die Fußspitzen, Brust aufrecht.',
      en: 'Feet hip-width apart, knees over the toes, chest up.',
    },
  },
  {
    id: 'plank',
    name: { de: 'Unterarmstütz', en: 'Plank' },
    unit: 'sec',
    target: 30,
    step: 5,
    cue: {
      de: 'Ellenbogen unter den Schultern, den Po nicht hängen lassen.',
      en: 'Elbows under the shoulders, do not let the hips drop.',
    },
  },
  {
    id: 'split-squat',
    name: { de: 'Ausfallschritt', en: 'Split squat' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Großer Schritt nach hinten, hinteres Knie Richtung Boden, Oberkörper aufrecht.',
      en: 'Long step back, back knee toward the floor, torso upright.',
    },
  },
  {
    id: 'glute-bridge',
    name: { de: 'Gesäßbrücke', en: 'Glute bridge' },
    unit: 'reps',
    target: 12,
    step: 1,
    cue: {
      de: 'Fersen nah am Po, Hüfte heben, oben kurz halten.',
      en: 'Heels close to the hips, lift the hips, hold briefly at the top.',
    },
  },
  {
    id: 'leg-raise',
    name: { de: 'Beinheben', en: 'Leg raise' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'Flach auf dem Rücken, Beine gestreckt und langsam ablassen. Der untere Rücken bleibt am Boden.',
      en: 'Lie flat on your back, legs straight and lowered slowly. Keep the lower back on the floor.',
    },
  },
  // Step plan
  {
    id: 'knee-plank',
    name: { de: 'Knie-Unterarmstütz', en: 'Knee plank' },
    unit: 'sec',
    target: 20,
    step: 5,
    cue: {
      de: 'Auf den Knien abstützen, von den Knien bis zum Kopf eine gerade Linie.',
      en: 'Rest on the knees, one straight line from knees to head.',
    },
  },
  {
    id: 'supported-squat',
    name: { de: 'Kniebeuge mit Halten', en: 'Supported squat' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'An einem Türrahmen festhalten, langsam absenken, Fersen bleiben am Boden.',
      en: 'Hold a door frame, lower slowly, heels stay on the floor.',
    },
  },
  {
    id: 'low-row',
    name: { de: 'Tiefes Rudern', en: 'Low row' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'Körper flacher, Füße weiter vorn, Brust zieht fast an die Kante.',
      en: 'Body more horizontal, feet further forward, pull the chest close to the edge.',
    },
  },
  {
    id: 'active-hang',
    name: { de: 'Aktives Hängen', en: 'Active hang' },
    unit: 'sec',
    target: 20,
    step: 5,
    cue: {
      de: 'Schultern nach unten ziehen, die Arme bleiben gestreckt.',
      en: 'Pull the shoulders down, the arms stay straight.',
    },
  },
  {
    id: 'bent-knee-raise',
    name: { de: 'Angezogene Beine heben', en: 'Bent-knee leg raise' },
    unit: 'reps',
    target: 12,
    step: 1,
    cue: {
      de: 'Knie gebeugt, Beine langsam senken, der untere Rücken bleibt am Boden.',
      en: 'Knees bent, lower the legs slowly, the lower back stays on the floor.',
    },
  },
  {
    id: 'hollow-tuck',
    name: { de: 'Hollow Hold, Knie gebeugt', en: 'Tuck hollow hold' },
    unit: 'sec',
    target: 15,
    step: 5,
    cue: {
      de: 'Knie gebeugt, Schultern leicht abheben, der untere Rücken bleibt am Boden.',
      en: 'Knees bent, shoulders slightly lifted, the lower back stays on the floor.',
    },
  },
  {
    id: 'hollow-hold',
    name: { de: 'Hollow Hold', en: 'Hollow hold' },
    unit: 'sec',
    target: 20,
    step: 5,
    cue: {
      de: 'Unterer Rücken am Boden, Arme über dem Kopf und Beine lang ausgestreckt.',
      en: 'Lower back on the floor, arms overhead and legs long.',
    },
  },
  {
    id: 'supported-split-squat',
    name: { de: 'Ausfallschritt mit Halten', en: 'Supported split squat' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'An einer Wand oder einem Stuhl festhalten, Oberkörper aufrecht, langsam absenken.',
      en: 'Hold a wall or a chair, torso upright, lower slowly.',
    },
  },
  {
    id: 'pistol-squat',
    name: { de: 'Pistol Squat mit Halten', en: 'Assisted pistol squat' },
    unit: 'reps',
    target: 5,
    step: 1,
    cue: {
      de: 'An einer Stütze festhalten, ein Bein lang nach vorn, langsam auf einem Bein absenken.',
      en: 'Hold a support, one leg long in front, lower slowly on one leg.',
    },
  },
  {
    id: 'negative-pullup',
    name: { de: 'Negative Klimmzüge', en: 'Negative pull-up' },
    unit: 'reps',
    target: 3,
    step: 1,
    cue: {
      de: 'Oben an der Stange beginnen, drei bis fünf Sekunden langsam ablassen.',
      en: 'Start at the top of the bar, lower slowly for three to five seconds.',
    },
  },
  {
    id: 'pullup',
    name: { de: 'Klimmzug', en: 'Pull-up' },
    unit: 'reps',
    target: 3,
    step: 1,
    cue: {
      de: 'Kinn über die Stange, Schultern vom Ohr weg, kontrolliert ablassen.',
      en: 'Chin over the bar, shoulders away from the ears, lower with control.',
    },
  },
  {
    id: 'straight-leg-dip',
    name: { de: 'Gestreckter Stuhl-Dip', en: 'Straight-leg dip' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Beine lang nach vorn, Ellenbogen beugen, bis die Oberarme waagerecht sind.',
      en: 'Legs long in front, bend the elbows until the upper arms are level.',
    },
  },
  {
    id: 'pike-pushup',
    name: { de: 'Pike-Liegestütz', en: 'Pike push-up' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Hüfte hoch, den Kopf zwischen die Hände absenken.',
      en: 'Hips high, lower the head between the hands.',
    },
  },
  {
    id: 'feet-elevated-pike-pushup',
    name: { de: 'Erhöhter Pike-Liegestütz', en: 'Feet-elevated pike push-up' },
    unit: 'reps',
    target: 6,
    step: 1,
    cue: {
      de: 'Füße auf einer Stufe, Hüfte hoch, langsam absenken.',
      en: 'Feet on a step, hips high, lower slowly.',
    },
  },
  {
    id: 'wall-handstand',
    name: { de: 'Handstand an der Wand', en: 'Wall handstand' },
    unit: 'sec',
    target: 30,
    step: 5,
    cue: {
      de: 'Bauch zur Wand, Hände schulterbreit, den Körper lang machen.',
      en: 'Chest to the wall, hands shoulder-width, make the body long.',
    },
  },
  {
    id: 'freestanding-handstand',
    name: { de: 'Freier Handstand', en: 'Freestanding handstand' },
    unit: 'sec',
    target: 10,
    step: 5,
    cue: {
      de: 'Finger spreizen, mit den Fingerspitzen balancieren, Blick zwischen die Hände.',
      en: 'Spread the fingers, balance with the fingertips, look between the hands.',
    },
  },
  {
    id: 'tuck-front-lever',
    name: { de: 'Tuck-Front-Lever', en: 'Tuck front lever' },
    unit: 'sec',
    target: 10,
    step: 5,
    cue: {
      de: 'Knie eng an die Brust, Rücken rund, den Körper waagerecht halten.',
      en: 'Knees tight to the chest, back rounded, hold the body level.',
    },
  },
  {
    id: 'advanced-tuck-front-lever',
    name: { de: 'Advanced Tuck Front Lever', en: 'Advanced tuck front lever' },
    unit: 'sec',
    target: 10,
    step: 5,
    cue: {
      de: 'Rücken öffnen, Oberschenkel waagerecht, den Po nicht absinken lassen.',
      en: 'Open the back, thighs level, do not let the hips drop.',
    },
  },
  {
    id: 'straddle-front-lever',
    name: { de: 'Straddle-Front-Lever', en: 'Straddle front lever' },
    unit: 'sec',
    target: 5,
    step: 5,
    cue: {
      de: 'Beine weit gegrätscht, der Körper bildet eine Linie.',
      en: 'Legs wide apart, the body forms one line.',
    },
  },
  {
    id: 'front-lever',
    name: { de: 'Front Lever', en: 'Front lever' },
    unit: 'sec',
    target: 5,
    step: 5,
    cue: {
      de: 'Beine zusammen und gestreckt, Schultern tief, ruhig atmen.',
      en: 'Legs together and straight, shoulders low, breathe calmly.',
    },
  },
  {
    id: 'hanging-knee-raise',
    name: { de: 'Hängendes Knieheben', en: 'Hanging knee raise' },
    unit: 'reps',
    target: 10,
    step: 1,
    cue: {
      de: 'Knie bis zur Brust heben, ohne zu schwingen.',
      en: 'Raise the knees to the chest without swinging.',
    },
  },
  {
    id: 'hanging-leg-raise',
    name: { de: 'Hängendes Beinheben', en: 'Hanging leg raise' },
    unit: 'reps',
    target: 8,
    step: 1,
    cue: {
      de: 'Beine gestreckt bis zur Stange heben, ohne zu schwingen.',
      en: 'Raise straight legs to the bar without swinging.',
    },
  },
  {
    id: 'planche-lean',
    name: { de: 'Planche Lean', en: 'Planche lean' },
    unit: 'sec',
    target: 20,
    step: 5,
    cue: {
      de: 'Hände an der Hüfte, Schultern weit nach vorn, der Körper bleibt gerade.',
      en: 'Hands at the hips, shoulders far forward, the body stays straight.',
    },
  },
  {
    id: 'frog-stand',
    name: { de: 'Froschstand', en: 'Frog stand' },
    unit: 'sec',
    target: 30,
    step: 5,
    cue: {
      de: 'Knie auf die Ellenbogen legen, das Gewicht langsam nach vorn verlagern.',
      en: 'Rest the knees on the elbows, shift the weight forward slowly.',
    },
  },
  {
    id: 'tuck-planche',
    name: { de: 'Tuck-Planche', en: 'Tuck planche' },
    unit: 'sec',
    target: 10,
    step: 5,
    cue: {
      de: 'Knie eng zur Brust, Arme durchgestreckt, Schultern ruhig halten.',
      en: 'Knees tight to the chest, arms straight, keep the shoulders calm.',
    },
  },
  {
    id: 'straddle-planche',
    name: { de: 'Straddle-Planche', en: 'Straddle planche' },
    unit: 'sec',
    target: 5,
    step: 5,
    cue: {
      de: 'Beine weit gegrätscht, Arme gestreckt, Hüfte auf Schulterhöhe.',
      en: 'Legs wide apart, arms straight, hips at shoulder height.',
    },
  },
  {
    id: 'planche',
    name: { de: 'Planche', en: 'Planche' },
    unit: 'sec',
    target: 5,
    step: 5,
    cue: {
      de: 'Beine zusammen und gestreckt, Arme gestreckt, Körper waagerecht.',
      en: 'Legs together and straight, arms straight, body level.',
    },
  },
  {
    id: 'pseudo-planche-pushup',
    name: { de: 'Pseudo-Planche-Liegestütz', en: 'Pseudo planche push-up' },
    unit: 'reps',
    target: 6,
    step: 1,
    cue: {
      de: 'Hände an der Hüfte, Ellenbogen nah am Körper, Brust langsam absenken.',
      en: 'Hands at the hips, elbows close to the body, lower the chest slowly.',
    },
  },
  {
    id: 'muscle-up',
    name: { de: 'Muscle-up', en: 'Muscle-up' },
    unit: 'reps',
    target: 3,
    step: 1,
    cue: {
      de: 'Explosiv hochziehen, die Ellenbogen schnell über die Stange drehen.',
      en: 'Pull up explosively, roll the elbows over the bar quickly.',
    },
  },
  {
    id: 'wall-handstand-pushup',
    name: { de: 'Handstand-Liegestütz an der Wand', en: 'Wall handstand push-up' },
    unit: 'reps',
    target: 3,
    step: 1,
    cue: {
      de: 'Kopf langsam bis fast zum Boden absenken, Ellenbogen nach vorn.',
      en: 'Lower the head until just above the floor, elbows forward.',
    },
  },
  {
    id: 'handstand-pushup',
    name: { de: 'Freier Handstand-Liegestütz', en: 'Freestanding handstand push-up' },
    unit: 'reps',
    target: 3,
    step: 1,
    cue: {
      de: 'Langsam absenken, der Körper bleibt in einer Linie, kontrolliert hochdrücken.',
      en: 'Lower slowly, keep the body in one line, press up with control.',
    },
  },
  // Hold exercises with timer
  {
    id: 'wall-sit',
    name: { de: 'Wandsitz', en: 'Wall sit' },
    unit: 'sec',
    target: 30,
    step: 5,
    timed: true,
    cue: {
      de: 'Rücken an die Wand, Oberschenkel waagerecht, Knie über den Fußspitzen. Ruhig weiteratmen.',
      en: 'Back against the wall, thighs level, knees over the ankles. Keep breathing calmly.',
    },
  },
  {
    id: 'side-plank',
    name: { de: 'Seitstütz', en: 'Side plank' },
    unit: 'sec',
    target: 20,
    step: 5,
    timed: true,
    cue: {
      de: 'Auf einen Unterarm stützen, Ellenbogen unter der Schulter, Hüfte hoch. Der Körper bildet eine Linie.',
      en: 'Rest on one forearm, elbow under the shoulder, hips lifted. The body forms one line.',
    },
  },
  {
    id: 'superman-hold',
    name: { de: 'Superman-Halten', en: 'Superman hold' },
    unit: 'sec',
    target: 20,
    step: 5,
    timed: true,
    cue: {
      de: 'Bauchlage, Arme und Beine lang ausstrecken und leicht abheben. Der Nacken bleibt locker.',
      en: 'Lie on your stomach, reach arms and legs out and lift them slightly. Keep the neck relaxed.',
    },
  },
];

const byId: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export function getExercise(id: string): Exercise {
  const ex = byId[id];
  if (!ex) throw new Error(`Unknown exercise: ${id}`);
  return ex;
}

export function hasExercise(id: string): boolean {
  return id in byId;
}

/** Gentle plan for the pre-phase. */
export const PRE_PHASE_PLAN: { exerciseId: string; sets: number }[] = [
  { exerciseId: 'wall-pushup', sets: 3 },
  { exerciseId: 'knee-pushup', sets: 3 },
  { exerciseId: 'chair-dip', sets: 3 },
  { exerciseId: 'incline-row', sets: 3 },
  { exerciseId: 'walk', sets: 1 },
  { exerciseId: 'dead-hang', sets: 3 },
];
