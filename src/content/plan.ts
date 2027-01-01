import type { Pair } from '../types';

export interface PlanExercise {
  /** Target exercise shown as the heading. */
  id: string;
  /** Easier to harder progressions, ending at the target. */
  chain: string[];
  rule: Pair;
}

export interface PlanLevel {
  id: number;
  title: Pair;
  exercises: PlanExercise[];
}

export const PLAN_LEVELS: PlanLevel[] = [
  {
    id: 1,
    title: { de: 'Erster Liegestütz', en: 'First push-up' },
    exercises: [
      {
        id: 'pushup',
        chain: ['wall-pushup', 'knee-pushup', 'pushup'],
        rule: {
          de: '3 Sätze mit 8 sauberen Liegestützen. Der Körper bleibt in einer Linie, die Hüfte sinkt nicht ab.',
          en: '3 sets of 8 clean push-ups. The body stays in one line, the hips do not drop.',
        },
      },
      {
        id: 'plank',
        chain: ['knee-plank', 'plank'],
        rule: {
          de: '3 Sätze mit 30 Sekunden Unterarmstütz.',
          en: '3 sets of 30 seconds in a plank.',
        },
      },
    ],
  },
  {
    id: 2,
    title: { de: 'Hängen und Rudern', en: 'Hanging and rowing' },
    exercises: [
      {
        id: 'low-row',
        chain: ['incline-row', 'low-row'],
        rule: {
          de: '3 Sätze mit 10 tiefen Ruderzügen. Die Brust berührt fast die Kante.',
          en: '3 sets of 10 low rows. The chest almost touches the edge.',
        },
      },
      {
        id: 'active-hang',
        chain: ['dead-hang', 'active-hang'],
        rule: {
          de: '3 Sätze mit 30 Sekunden passivem Hängen und 20 Sekunden aktivem Hängen.',
          en: '3 sets of 30 seconds dead hang and 20 seconds active hang.',
        },
      },
    ],
  },
  {
    id: 3,
    title: { de: 'Rumpf', en: 'Core' },
    exercises: [
      {
        id: 'leg-raise',
        chain: ['bent-knee-raise', 'leg-raise'],
        rule: {
          de: '3 Sätze mit 10 gestreckten Beinhebungen. Der untere Rücken bleibt am Boden.',
          en: '3 sets of 10 straight leg raises. The lower back stays on the floor.',
        },
      },
      {
        id: 'hollow-hold',
        chain: ['hollow-tuck', 'hollow-hold'],
        rule: {
          de: '3 Sätze mit 20 Sekunden Hollow Hold, Arme über dem Kopf.',
          en: '3 sets of 20 seconds in a hollow hold, arms overhead.',
        },
      },
    ],
  },
  {
    id: 4,
    title: { de: 'Beine', en: 'Legs' },
    exercises: [
      {
        id: 'squat',
        chain: ['supported-squat', 'squat'],
        rule: {
          de: '3 Sätze mit 15 sauberen Kniebeugen. Die Fersen bleiben am Boden.',
          en: '3 sets of 15 clean squats. The heels stay on the floor.',
        },
      },
      {
        id: 'split-squat',
        chain: ['supported-split-squat', 'split-squat'],
        rule: {
          de: '3 Sätze mit 10 Ausfallschritten pro Bein. Das hintere Knie berührt fast den Boden.',
          en: '3 sets of 10 split squats per leg. The back knee almost touches the floor.',
        },
      },
    ],
  },
  {
    id: 5,
    title: { de: 'Erster Klimmzug', en: 'First pull-up' },
    exercises: [
      {
        id: 'pullup',
        chain: ['active-hang', 'negative-pullup', 'pullup'],
        rule: {
          de: '3 Sätze mit 5 Klimmzügen. Das Kinn kommt über die Stange.',
          en: '3 sets of 5 pull-ups. The chin goes over the bar.',
        },
      },
    ],
  },
  {
    id: 6,
    title: { de: 'Dips und Pike', en: 'Dips and pike' },
    exercises: [
      {
        id: 'straight-leg-dip',
        chain: ['chair-dip', 'straight-leg-dip'],
        rule: {
          de: '3 Sätze mit 8 Dips. Die Oberarme kommen mindestens bis waagerecht.',
          en: '3 sets of 8 dips. The upper arms reach at least level.',
        },
      },
      {
        id: 'feet-elevated-pike-pushup',
        chain: ['pike-pushup', 'feet-elevated-pike-pushup'],
        rule: {
          de: '3 Sätze mit 8 erhöhten Pike-Liegestützen. Der Kopf berührt fast den Boden.',
          en: '3 sets of 8 feet-elevated pike push-ups. The head almost touches the floor.',
        },
      },
    ],
  },
  {
    id: 7,
    title: { de: 'Handstand', en: 'Handstand' },
    exercises: [
      {
        id: 'freestanding-handstand',
        chain: ['wall-handstand', 'freestanding-handstand'],
        rule: {
          de: '3 Sätze mit 30 Sekunden an der Wand und 10 Sekunden frei.',
          en: '3 sets of 30 seconds at the wall and 10 seconds freestanding.',
        },
      },
    ],
  },
  {
    id: 8,
    title: { de: 'Front Lever', en: 'Front lever' },
    exercises: [
      {
        id: 'front-lever',
        chain: ['tuck-front-lever', 'advanced-tuck-front-lever', 'straddle-front-lever', 'front-lever'],
        rule: {
          de: 'Du hältst 10 Sekunden Tuck, 10 Sekunden Advanced Tuck und 5 Sekunden Straddle.',
          en: 'You hold 10 seconds tuck, 10 seconds advanced tuck and 5 seconds straddle.',
        },
      },
      {
        id: 'hanging-leg-raise',
        chain: ['hanging-knee-raise', 'hanging-leg-raise'],
        rule: {
          de: '3 Sätze mit 10 Knieheben am Hang und 8 gestreckten Beinheben.',
          en: '3 sets of 10 hanging knee raises and 8 straight leg raises.',
        },
      },
    ],
  },
  {
    id: 9,
    title: { de: 'Planche', en: 'Planche' },
    exercises: [
      {
        id: 'planche',
        chain: ['planche-lean', 'frog-stand', 'tuck-planche', 'straddle-planche', 'planche'],
        rule: {
          de: 'Du hältst 20 Sekunden Planche Lean, 10 Sekunden Tuck-Planche und 5 Sekunden Straddle-Planche.',
          en: 'You hold 20 seconds planche lean, 10 seconds tuck planche and 5 seconds straddle planche.',
        },
      },
      {
        id: 'pseudo-planche-pushup',
        chain: ['pushup', 'pseudo-planche-pushup'],
        rule: {
          de: '3 Sätze mit 8 Pseudo-Planche-Liegestützen.',
          en: '3 sets of 8 pseudo planche push-ups.',
        },
      },
    ],
  },
  {
    id: 10,
    title: { de: 'Meisterschaft', en: 'Mastery' },
    exercises: [
      {
        id: 'muscle-up',
        chain: ['pullup', 'muscle-up'],
        rule: {
          de: '3 Sätze mit 3 Muscle-ups.',
          en: '3 sets of 3 muscle-ups.',
        },
      },
      {
        id: 'handstand-pushup',
        chain: ['feet-elevated-pike-pushup', 'wall-handstand-pushup', 'handstand-pushup'],
        rule: {
          de: '3 Sätze mit 3 Handstand-Liegestützen an der Wand und 3 frei.',
          en: '3 sets of 3 wall handstand push-ups and 3 freestanding.',
        },
      },
    ],
  },
];
