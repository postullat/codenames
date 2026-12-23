import { CHOSEN, OPTIONS, playSound, stopSound, unlockSound } from '../lib/sounds.ts';
import type { Sound } from '../lib/sounds.ts';

const TITLES: [Sound, string][] = [
  ['right', 'Своє слово'],
  ['neutral', 'Сіре слово'],
  ['opponent', 'Слово суперника'],
  ['assassin', 'Чорне слово'],
  ['win', 'Перемога'],
];

export default function SoundsPage() {
  return (
    <div className="sounds">
      <h1>Звуки гри</h1>
      <p>Натисніть, щоб послухати. Зеленим позначено звук, який зараз у грі.</p>
      {TITLES.map(([sound, title]) => (
        <section key={sound}>
          <h2>{title}</h2>
          {OPTIONS[sound].map((option, i) => (
            <button
              key={option.name}
              className={CHOSEN[sound] === i ? 'sound-chosen' : ''}
              onClick={() => {
                unlockSound();
                playSound(sound, i);
              }}
            >
              {i + 1}. {option.name}
            </button>
          ))}
        </section>
      ))}
      <h2>&nbsp;</h2>
      <button onClick={stopSound}>Зупинити</button>
    </div>
  );
}
