import { useEffect, useState } from 'react';
import type { GetServerSideProps } from 'next';
import type { Team } from '../../../lib/game.ts';
import type { CaptainView } from '../../../lib/store.ts';
import { TEAM_GENITIVE, TEAM_NAME } from '../../../lib/labels.ts';

const POLL_MS = 1500;

interface Props {
  team: Team;
  roomKey: string;
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ params }) => {
  const team = params?.team;
  if (team !== 'red' && team !== 'blue') return { notFound: true };
  return { props: { team, roomKey: String(params?.key) } };
};

export default function CaptainPage({ team, roomKey }: Props) {
  const [view, setView] = useState<CaptainView | null>(null);
  const [problem, setProblem] = useState<'missing' | 'offline' | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer = 0;

    async function loop() {
      try {
        const response = await fetch(`/api/captain/${team}/${encodeURIComponent(roomKey)}`);
        if (stopped) return;
        if (response.ok) {
          setView(await response.json());
          setProblem(null);
        } else {
          setProblem(response.status === 404 ? 'missing' : 'offline');
        }
      } catch {
        setProblem('offline');
      }
      if (!stopped) timer = window.setTimeout(loop, POLL_MS);
    }

    loop();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [team, roomKey]);

  if (problem === 'missing') {
    return <div className="message">Гру не знайдено. Відскануйте QR-код на телевізорі ще раз.</div>;
  }
  if (!view) {
    return <div className="message">{problem ? 'Немає зв’язку…' : 'Завантаження…'}</div>;
  }

  let status = view.turn === team ? 'Ваш хід — дайте підказку' : `Хід ${TEAM_GENITIVE[view.turn]}`;
  if (view.winner) status = view.winner === team ? 'Ви перемогли!' : `Перемогли ${TEAM_NAME[view.winner].toLowerCase()}`;
  if (problem === 'offline') status = 'Немає зв’язку…';

  return (
    <div className="captain">
      <header className={`captain-header bg-${team}`}>
        <div>Капітан {TEAM_GENITIVE[team]}</div>
        <strong>{status}</strong>
      </header>

      <div className="key-grid">
        {view.cards.map((card) => (
          <div key={card.word} className={`key-cell${card.revealed ? ' key-revealed' : ''}`}>
            <div className={`bg-${card.color}`}>{card.word}</div>
          </div>
        ))}
      </div>

      <footer className="captain-footer">
        <span className="text-red">{TEAM_NAME.red}: {view.left.red}</span>
        <span className="text-blue">{TEAM_NAME.blue}: {view.left.blue}</span>
        <span>Чорне слово — вбивця</span>
      </footer>
    </div>
  );
}
