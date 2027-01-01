import type { Pair, RoutineItem } from '../types';

export interface BuiltinWorkout {
  id: string;
  title: Pair;
  /** Short sentence that says what the session is for. */
  purpose: Pair;
  /** Plan levels this session fits, inclusive. */
  levelMin: number;
  levelMax: number;
  /** Approximate duration in minutes. */
  minutes: number;
  rounds: number;
  restSec: number;
  items: RoutineItem[];
}

/** Six ready-made sessions. Five take about 25 minutes, the short one about 12. */
export const WORKOUTS: BuiltinWorkout[] = [
  {
    id: 'full-body',
    title: { de: 'Ganzkörper ohne Geräte', en: 'Full body, no equipment' },
    purpose: {
      de: 'Drücken, Ziehen, Beine und Rumpf in einer Einheit. Gut für drei Tage pro Woche.',
      en: 'Push, pull, legs and core in one session. Good for three days a week.',
    },
    levelMin: 1,
    levelMax: 10,
    minutes: 25,
    rounds: 3,
    restSec: 30,
    items: [
      { exerciseId: 'pushup', target: 8 },
      { exerciseId: 'squat', target: 12 },
      { exerciseId: 'incline-row', target: 10 },
      { exerciseId: 'plank', target: 30 },
      { exerciseId: 'split-squat', target: 8 },
      { exerciseId: 'glute-bridge', target: 12 },
      { exerciseId: 'leg-raise', target: 10 },
    ],
  },
  {
    id: 'push-arms',
    title: { de: 'Drücken und Arme', en: 'Push and arms' },
    purpose: {
      de: 'Brust, Schultern und Arme. Der Rumpf hält mit.',
      en: 'Chest, shoulders and arms. The core holds with them.',
    },
    levelMin: 1,
    levelMax: 9,
    minutes: 25,
    rounds: 3,
    restSec: 30,
    items: [
      { exerciseId: 'pushup', target: 8 },
      { exerciseId: 'knee-pushup', target: 10 },
      { exerciseId: 'chair-dip', target: 8 },
      { exerciseId: 'pike-pushup', target: 6 },
      { exerciseId: 'pseudo-planche-pushup', target: 5 },
      { exerciseId: 'plank', target: 30 },
      { exerciseId: 'hollow-tuck', target: 15 },
    ],
  },
  {
    id: 'pull-back',
    title: { de: 'Ziehen und Rücken', en: 'Pull and back' },
    purpose: {
      de: 'Rücken, Schultern und Griffkraft für den ersten Klimmzug.',
      en: 'Back, shoulders and grip strength for your first pull-up.',
    },
    levelMin: 1,
    levelMax: 8,
    minutes: 25,
    rounds: 3,
    restSec: 30,
    items: [
      { exerciseId: 'incline-row', target: 10 },
      { exerciseId: 'low-row', target: 10 },
      { exerciseId: 'dead-hang', target: 20 },
      { exerciseId: 'active-hang', target: 20 },
      { exerciseId: 'negative-pullup', target: 3 },
      { exerciseId: 'plank', target: 30 },
      { exerciseId: 'glute-bridge', target: 12 },
    ],
  },
  {
    id: 'legs-core',
    title: { de: 'Beine und Core', en: 'Legs and core' },
    purpose: {
      de: 'Beine, Gesäß und Rumpf. Ergänzt die Drück- und Ziehtage.',
      en: 'Legs, glutes and core. Rounds out your push and pull days.',
    },
    levelMin: 1,
    levelMax: 8,
    minutes: 25,
    rounds: 3,
    restSec: 30,
    items: [
      { exerciseId: 'squat', target: 12 },
      { exerciseId: 'supported-squat', target: 10 },
      { exerciseId: 'split-squat', target: 8 },
      { exerciseId: 'glute-bridge', target: 12 },
      { exerciseId: 'leg-raise', target: 10 },
      { exerciseId: 'bent-knee-raise', target: 12 },
      { exerciseId: 'hollow-hold', target: 15 },
    ],
  },
  {
    id: 'skills',
    title: { de: 'Skills', en: 'Skills' },
    purpose: {
      de: 'Handstand, Planche und Front Lever vorbereiten. Für Stufe 5 und höher.',
      en: 'Prepare the handstand, planche and front lever. For level 5 and up.',
    },
    levelMin: 5,
    levelMax: 10,
    minutes: 25,
    rounds: 3,
    restSec: 45,
    items: [
      { exerciseId: 'wall-handstand', target: 20 },
      { exerciseId: 'pike-pushup', target: 6 },
      { exerciseId: 'planche-lean', target: 15 },
      { exerciseId: 'frog-stand', target: 20 },
      { exerciseId: 'tuck-front-lever', target: 8 },
      { exerciseId: 'hollow-hold', target: 15 },
      { exerciseId: 'active-hang', target: 20 },
    ],
  },
  {
    id: 'short',
    title: { de: 'Kurze Einheit', en: 'Short session' },
    purpose: {
      de: 'Für volle Tage. Fünf Übungen, zwei Runden, etwa 12 Minuten.',
      en: 'For full days. Five exercises, two rounds, about 12 minutes.',
    },
    levelMin: 1,
    levelMax: 10,
    minutes: 12,
    rounds: 2,
    restSec: 20,
    items: [
      { exerciseId: 'squat', target: 12 },
      { exerciseId: 'pushup', target: 8 },
      { exerciseId: 'incline-row', target: 10 },
      { exerciseId: 'plank', target: 30 },
      { exerciseId: 'glute-bridge', target: 12 },
    ],
  },
];

/** Extra sessions used only inside guided programs. They do not appear as cards on the training tab. */
export const PROGRAM_WORKOUTS: BuiltinWorkout[] = [
  {
    id: 'start-a',
    title: { de: 'Sanfter Start A', en: 'Gentle start A' },
    purpose: {
      de: 'Drücken, Beine und Rudern mit Wand und Stuhl. Danach Gehen.',
      en: 'Push, legs and rowing with wall and chair. Then walking.',
    },
    levelMin: 1,
    levelMax: 2,
    minutes: 20,
    rounds: 2,
    restSec: 40,
    items: [
      { exerciseId: 'wall-pushup', target: 10 },
      { exerciseId: 'supported-squat', target: 10 },
      { exerciseId: 'incline-row', target: 10 },
      { exerciseId: 'knee-plank', target: 20 },
      { exerciseId: 'walk', target: 15 },
    ],
  },
  {
    id: 'start-b',
    title: { de: 'Sanfter Start B', en: 'Gentle start B' },
    purpose: {
      de: 'Arme, Gesäß und Wandsitz. Danach eine Runde Gehen.',
      en: 'Arms, glutes and wall sit. Then a walk.',
    },
    levelMin: 1,
    levelMax: 2,
    minutes: 20,
    rounds: 2,
    restSec: 40,
    items: [
      { exerciseId: 'wall-pushup', target: 10 },
      { exerciseId: 'chair-dip', target: 8 },
      { exerciseId: 'glute-bridge', target: 12 },
      { exerciseId: 'wall-sit', target: 20 },
      { exerciseId: 'dead-hang', target: 15 },
      { exerciseId: 'walk', target: 20 },
    ],
  },
  {
    id: 'start-walk',
    title: { de: 'Gehen und Haltung', en: 'Walking and posture' },
    purpose: {
      de: 'Lange Gehstrecke mit leichter Kräftigung.',
      en: 'A longer walk with light strengthening.',
    },
    levelMin: 1,
    levelMax: 2,
    minutes: 30,
    rounds: 2,
    restSec: 40,
    items: [
      { exerciseId: 'walk', target: 30 },
      { exerciseId: 'supported-squat', target: 10 },
      { exerciseId: 'wall-pushup', target: 10 },
      { exerciseId: 'knee-plank', target: 20 },
      { exerciseId: 'dead-hang', target: 15 },
    ],
  },
  {
    id: 'start-a2',
    title: { de: 'Sanfter Start A plus', en: 'Gentle start A plus' },
    purpose: {
      de: 'Die zweite Hälfte des Programms. Knie-Liegestütze und längere Wege.',
      en: 'The second half of the program. Knee push-ups and longer walks.',
    },
    levelMin: 1,
    levelMax: 3,
    minutes: 22,
    rounds: 2,
    restSec: 40,
    items: [
      { exerciseId: 'knee-pushup', target: 6 },
      { exerciseId: 'supported-squat', target: 12 },
      { exerciseId: 'incline-row', target: 12 },
      { exerciseId: 'knee-plank', target: 25 },
      { exerciseId: 'walk', target: 20 },
    ],
  },
  {
    id: 'start-b2',
    title: { de: 'Sanfter Start B plus', en: 'Gentle start B plus' },
    purpose: {
      de: 'Mehr Wandsitz, mehr Gehen. Der Abschluss jeder Woche.',
      en: 'More wall sit, more walking. The close of every week.',
    },
    levelMin: 1,
    levelMax: 3,
    minutes: 25,
    rounds: 2,
    restSec: 40,
    items: [
      { exerciseId: 'knee-pushup', target: 6 },
      { exerciseId: 'chair-dip', target: 10 },
      { exerciseId: 'glute-bridge', target: 15 },
      { exerciseId: 'wall-sit', target: 30 },
      { exerciseId: 'dead-hang', target: 20 },
      { exerciseId: 'walk', target: 25 },
    ],
  },
  {
    id: 'spider-core',
    title: { de: 'Zug und Rumpf', en: 'Pull and core' },
    purpose: {
      de: 'Klimmzüge, Hängen und Rumpf. Der Kern des Programms.',
      en: 'Pull-ups, hanging and core. The core of the program.',
    },
    levelMin: 6,
    levelMax: 10,
    minutes: 28,
    rounds: 3,
    restSec: 45,
    items: [
      { exerciseId: 'pullup', target: 3 },
      { exerciseId: 'active-hang', target: 20 },
      { exerciseId: 'hanging-knee-raise', target: 10 },
      { exerciseId: 'hollow-hold', target: 15 },
      { exerciseId: 'hanging-leg-raise', target: 6 },
      { exerciseId: 'leg-raise', target: 12 },
      { exerciseId: 'plank', target: 40 },
    ],
  },
];

export function getWorkout(id: string): BuiltinWorkout | null {
  return WORKOUTS.find((w) => w.id === id) ?? PROGRAM_WORKOUTS.find((w) => w.id === id) ?? null;
}
