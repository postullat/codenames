import type { Color, Team } from './game.ts';

export type Sound = 'right' | 'neutral' | 'opponent' | 'assassin' | 'win';

interface Note {
  /** Seconds from the start of the sound. */
  at: number;
  length: number;
  from: number;
  /** Final frequency, when the note slides. */
  to?: number;
  type: OscillatorType | 'noise';
  volume: number;
  /** Grows until the end instead of fading from the start. */
  swell?: boolean;
  /** Keeps its volume like an organ key instead of fading like a bell. */
  sustain?: boolean;
}

/** Several brass-like voices at once. */
function brass(at: number, length: number, volume: number, frequencies: number[]): Note[] {
  return frequencies.map((from) => ({ at, length, from, type: 'sawtooth', volume }));
}

/** A big drum with a crash on top. */
function boom(at: number, length: number): Note[] {
  return [
    { at, length, from: 160, to: 42, type: 'triangle', volume: 0.4 },
    { at, length: length * 0.8, from: 0, type: 'noise', volume: 0.12 },
  ];
}

function heartbeat(at: number): Note[] {
  return [
    { at, length: 0.17, from: 130, to: 60, type: 'triangle', volume: 0.5 },
    { at: at + 0.2, length: 0.2, from: 110, to: 50, type: 'triangle', volume: 0.4 },
  ];
}

/** A church bell: its overtones are deliberately not in tune with each other. */
function bell(at: number, length: number): Note[] {
  return [
    { at, length, from: 110, type: 'sine', volume: 0.15 },
    { at, length, from: 220, type: 'sine', volume: 0.16 },
    { at, length: length * 0.8, from: 262, type: 'sine', volume: 0.12 },
    { at, length: length * 0.6, from: 440, type: 'sine', volume: 0.08 },
    { at, length: length * 0.4, from: 594, type: 'sine', volume: 0.06 },
  ];
}

// Option 1: a crash, the "fate" motif of Beethoven's Fifth, and a heavy final chord.
const ASSASSIN_ORCHESTRA: Note[] = [
  ...boom(0, 1.3),
  ...brass(0, 1.3, 0.1, [131, 185, 220, 311]),

  ...brass(1.4, 0.24, 0.14, [98, 196, 392]),
  ...brass(1.65, 0.24, 0.14, [98, 196, 392]),
  ...brass(1.9, 0.24, 0.14, [98, 196, 392]),
  ...boom(2.15, 1.3),
  ...brass(2.15, 1.3, 0.14, [78, 156, 311]),

  ...brass(3.5, 0.24, 0.14, [87, 175, 349]),
  ...brass(3.75, 0.24, 0.14, [87, 175, 349]),
  ...brass(4, 0.24, 0.14, [87, 175, 349]),
  ...boom(4.25, 1.4),
  ...brass(4.25, 1.4, 0.14, [73, 147, 294]),

  ...boom(5.75, 3),
  ...brass(5.75, 3.4, 0.09, [65, 131, 156, 196, 262]),
];

// Option 2: a quickening heartbeat under a rising scream, silence, a blow, and a funeral bell.
const ASSASSIN_SUSPENSE: Note[] = [
  ...heartbeat(0),
  ...heartbeat(0.9),
  ...heartbeat(1.7),
  ...heartbeat(2.35),
  ...heartbeat(2.85),
  { at: 0, length: 3.3, from: 110, to: 622, type: 'sawtooth', volume: 0.12, swell: true },
  { at: 0, length: 3.3, from: 117, to: 659, type: 'sawtooth', volume: 0.12, swell: true },
  { at: 0.8, length: 2.5, from: 0, type: 'noise', volume: 0.12, swell: true },

  ...boom(3.65, 2.2),
  ...brass(3.65, 2.2, 0.09, [69, 104, 147, 208, 311]),

  ...bell(5.4, 2.4),
  ...bell(7, 2.4),
  ...bell(8.6, 3.4),
];

const FANFARE: Note[] = [
  ...brass(0, 0.16, 0.16, [196, 392]),
  ...brass(0.15, 0.16, 0.16, [196, 392]),
  ...brass(0.3, 0.16, 0.16, [196, 392]),
  ...brass(0.45, 0.6, 0.12, [262, 330, 392, 523]),
  ...brass(1.05, 0.35, 0.13, [175, 349, 440, 523]),
  ...brass(1.4, 0.35, 0.13, [196, 392, 494, 587]),
  ...boom(1.75, 1.6),
  ...brass(1.75, 2.8, 0.07, [131, 262, 330, 392, 523, 659]),
  ...[1047, 1319, 1568, 2093, 1568, 2093, 2637].map((from, i): Note => (
    { at: 2 + i * 0.12, length: 0.6, from, type: 'triangle', volume: 0.12 }
  )),
];

function organ(at: number, length: number, volume: number, frequencies: number[]): Note[] {
  return frequencies.reduce<Note[]>((notes, from) => notes.concat(
    { at, length, from, type: 'triangle', volume, sustain: true },
    { at, length, from: from * 2, type: 'sine', volume: volume * 0.4, sustain: true },
    { at, length, from, type: 'square', volume: volume * 0.1, sustain: true },
  ), []);
}

/** Quick separate notes, one after another. */
function run(at: number, step: number, length: number, volume: number, frequencies: number[]): Note[] {
  return frequencies.map((from, i) => ({ at: at + i * step, length, from, type: 'triangle', volume }));
}

/** A small clear bell, like in a music box. */
function chime(at: number, length: number, volume: number, frequencies: number[]): Note[] {
  return frequencies.reduce<Note[]>((notes, from) => notes.concat(
    { at, length, from, type: 'triangle', volume },
    { at, length: length * 0.6, from: from * 2, type: 'sine', volume: volume * 0.4 },
  ), []);
}

// The opening of Bach's Toccata in D minor, a chord that piles up, and thunder.
const ORGAN: Note[] = [
  ...organ(0, 0.13, 0.2, [440, 880]),
  ...organ(0.13, 0.13, 0.2, [392, 784]),
  ...organ(0.26, 1.1, 0.2, [440, 880]),

  ...organ(1.65, 0.14, 0.2, [392, 784]),
  ...organ(1.79, 0.14, 0.2, [349, 698]),
  ...organ(1.93, 0.14, 0.2, [330, 659]),
  ...organ(2.07, 0.14, 0.2, [294, 587]),
  ...organ(2.21, 0.5, 0.2, [277, 554]),
  ...organ(2.71, 0.9, 0.2, [294, 587]),

  ...organ(3.9, 2.5, 0.09, [73]),
  ...organ(4.15, 2.25, 0.09, [139]),
  ...organ(4.4, 2, 0.09, [165]),
  ...organ(4.65, 1.75, 0.09, [196]),
  ...organ(4.9, 1.5, 0.09, [233]),
  ...organ(5.15, 1.25, 0.09, [277]),

  ...boom(6.45, 2.8),
  ...organ(6.45, 2.6, 0.045, [73, 147, 220, 294, 349, 440]),
];

// The harp again, but falling through a minor chord to a low string.
const SAD_HARP: Note[] = [
  ...run(0, 0.065, 0.8, 0.2, [1047, 932, 784, 622, 523, 466, 392, 311]),
  ...run(0.56, 0.02, 1.3, 0.25, [131, 156]),
];

const GONG: Note[] = [
  { at: 0, length: 2.2, from: 104, to: 98, type: 'triangle', volume: 0.3 },
  { at: 0, length: 1.8, from: 155, to: 147, type: 'sine', volume: 0.2 },
  { at: 0, length: 1.3, from: 247, to: 233, type: 'sine', volume: 0.16 },
  { at: 0, length: 0.9, from: 349, type: 'sine', volume: 0.1 },
  { at: 0, length: 0.5, from: 523, type: 'sine', volume: 0.06 },
];

// Beethoven's "Ode to Joy" on the organ. Times are in beats.
const BEAT = 0.27;
const ODE_MELODY = [
  [0, 1, 659], [1, 1, 659], [2, 1, 698], [3, 1, 784],
  [4, 1, 784], [5, 1, 698], [6, 1, 659], [7, 1, 587],
  [8, 1, 523], [9, 1, 523], [10, 1, 587], [11, 1, 659],
  [12, 1.5, 587], [13.5, 0.5, 523],
];
const ODE_TO_JOY: Note[] = [
  ...ODE_MELODY.reduce<Note[]>((notes, [beat, beats, from]) => (
    notes.concat(organ(beat * BEAT, beats * BEAT - 0.03, 0.14, [from, from / 2]))
  ), []),
  ...organ(0, 4 * BEAT - 0.03, 0.05, [131, 165, 196]),
  ...organ(4 * BEAT, 4 * BEAT - 0.03, 0.05, [98, 147, 196]),
  ...organ(8 * BEAT, 4 * BEAT - 0.03, 0.05, [131, 165, 196]),
  ...organ(12 * BEAT, 2 * BEAT - 0.03, 0.05, [98, 147, 196]),
  ...organ(14 * BEAT, 2, 0.06, [65, 131, 262, 330, 392, 523]),
  ...run(14 * BEAT, 0.06, 1.2, 0.1, [523, 659, 784, 1047, 1319, 1568, 2093]),
];

// Leontovych's "Shchedryk" on bells, ending on a bright major chord.
const SHCHEDRYK: Note[] = [
  ...[392, 349, 311, 294].reduce<Note[]>((notes, bass, i) => {
    const at = i * 0.9;
    return notes.concat(
      chime(at, 0.9, 0.22, [932]),
      chime(at + 0.3, 0.6, 0.18, [880]),
      chime(at + 0.45, 0.6, 0.18, [932]),
      chime(at + 0.6, 0.9, 0.2, [784]),
      chime(at, 1.1, 0.14, [bass, bass / 2]),
    );
  }, []),
  ...chime(3.6, 2.6, 0.1, [98, 196, 392, 494, 587, 784]),
  ...run(3.7, 0.08, 1.2, 0.1, [784, 988, 1175, 1568, 1976]),
];

// Harp waves over four major chords, each one higher, with a bell on top.
const HARP_WAVES: Note[] = [
  ...run(0, 0.06, 0.9, 0.17, [262, 330, 392, 523, 659, 784, 1047]),
  ...run(0.7, 0.06, 0.9, 0.17, [349, 440, 523, 698, 880, 1047, 1397]),
  ...run(1.4, 0.06, 0.9, 0.17, [392, 494, 587, 784, 988, 1175, 1568]),
  ...run(2.1, 0.06, 1.4, 0.17, [262, 392, 523, 659, 784, 1047, 1319, 1568, 2093]),
  ...chime(2.7, 2.4, 0.08, [131, 262, 523, 659, 784, 1047]),
];

/** All sounds to choose from. Listen to them at /sounds. */
export const OPTIONS: Record<Sound, { name: string; notes: Note[] }[]> = {
  right: [
    {
      name: 'Три ноти',
      notes: [
        { at: 0, length: 0.18, from: 523, type: 'triangle', volume: 0.5 },
        { at: 0.11, length: 0.18, from: 659, type: 'triangle', volume: 0.5 },
        { at: 0.22, length: 0.5, from: 784, type: 'triangle', volume: 0.5 },
      ],
    },
    {
      name: 'Монетка',
      notes: [
        { at: 0, length: 0.09, from: 988, type: 'square', volume: 0.18, sustain: true },
        { at: 0.09, length: 0.6, from: 1319, type: 'square', volume: 0.18 },
      ],
    },
    { name: 'Арфа', notes: run(0, 0.05, 0.9, 0.2, [523, 587, 659, 784, 880, 1047, 1319, 1568]) },
  ],
  neutral: [
    {
      name: 'Глухий стук',
      notes: [
        { at: 0, length: 0.16, from: 294, type: 'sine', volume: 0.6 },
        { at: 0.18, length: 0.3, from: 247, type: 'sine', volume: 0.6 },
      ],
    },
    {
      name: 'Крапля',
      notes: [
        { at: 0, length: 0.12, from: 350, to: 1100, type: 'sine', volume: 0.6, sustain: true },
        { at: 0.2, length: 0.1, from: 500, to: 1500, type: 'sine', volume: 0.4, sustain: true },
        { at: 0.36, length: 0.16, from: 280, to: 800, type: 'sine', volume: 0.5, sustain: true },
      ],
    },
    {
      name: 'Хм-м?',
      notes: [
        { at: 0, length: 0.28, from: 330, to: 208, type: 'triangle', volume: 0.5, sustain: true },
        { at: 0.36, length: 0.4, from: 208, to: 392, type: 'triangle', volume: 0.5, sustain: true },
      ],
    },
  ],
  opponent: [
    {
      name: 'Зумер',
      notes: [
        { at: 0, length: 0.22, from: 311, type: 'square', volume: 0.2 },
        { at: 0.24, length: 0.6, from: 233, to: 156, type: 'square', volume: 0.2 },
      ],
    },
    {
      name: 'Падіння',
      notes: [
        { at: 0, length: 0.95, from: 1300, to: 180, type: 'sine', volume: 0.35, sustain: true },
        ...boom(1, 0.6),
      ],
    },
    { name: 'Сумна арфа', notes: SAD_HARP },
    {
      name: 'Ой-ой',
      notes: [...chime(0, 0.3, 0.4, [370]), ...chime(0.22, 0.8, 0.3, [262, 131])],
    },
    { name: 'Гонг', notes: GONG },
  ],
  assassin: [
    { name: 'Оркестр', notes: ASSASSIN_ORCHESTRA },
    { name: 'Саспенс', notes: ASSASSIN_SUSPENSE },
    { name: 'Орган і грім', notes: ORGAN },
  ],
  win: [
    { name: 'Фанфари', notes: FANFARE },
    { name: 'Ода радості', notes: ODE_TO_JOY },
    { name: 'Щедрик', notes: SHCHEDRYK },
    { name: 'Хвилі арфи', notes: HARP_WAVES },
  ],
};

/** Which option the game plays: positions in the lists above, counting from 0. */
export const CHOSEN: Record<Sound, number> = {
  right: 2,
  neutral: 1,
  opponent: 2,
  assassin: 2,
  win: 1,
};

let context: AudioContext | null = null;
let output: GainNode | null = null;
let noise: AudioBuffer | null = null;

/** Browsers allow sound only after a key press or click, so call this right inside its handler. */
export function unlockSound(): void {
  try {
    if (!context) context = new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch {
    // No audio support: the game goes on silently.
  }
}

/** `turn` is the team that opened the card, `winner` is set if that ended the game. */
export function soundFor(color: Color, turn: Team, winner: Team | null): Sound {
  if (color === 'assassin' || color === 'neutral') return color;
  if (winner) return 'win';
  return color === turn ? 'right' : 'opponent';
}

function createSource(audio: AudioContext, note: Note, start: number, end: number) {
  if (note.type === 'noise') {
    if (!noise) {
      noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = audio.createBufferSource();
    source.buffer = noise;
    return source;
  }
  const oscillator = audio.createOscillator();
  oscillator.type = note.type;
  oscillator.frequency.setValueAtTime(note.from, start);
  if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
  return oscillator;
}

/** Fades out whatever is playing now. */
export function stopSound(): void {
  if (context && output) output.gain.setTargetAtTime(0, context.currentTime, 0.1);
  output = null;
}

export function playSound(sound: Sound, option = CHOSEN[sound]): void {
  if (!context) return;
  stopSound();
  output = context.createGain();
  output.connect(context.destination);

  for (const note of OPTIONS[sound][option].notes) {
    const start = context.currentTime + note.at;
    const end = start + note.length;
    const source = createSource(context, note, start, end);
    const gain = context.createGain();

    // Short fades prevent clicks at the edges of a note.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(note.volume, note.swell ? end - 0.03 : start + 0.015);
    if (note.sustain) gain.gain.setValueAtTime(note.volume, end - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    source.connect(gain);
    gain.connect(output);
    source.start(start);
    source.stop(end);
  }
}
