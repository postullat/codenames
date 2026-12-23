import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Team } from '../lib/game.ts';
import type { TvView } from '../lib/store.ts';
import { TEAM_GENITIVE, TEAM_NAME } from '../lib/labels.ts';
import { playSound, soundFor, stopSound, unlockSound } from '../lib/sounds.ts';

const STORAGE_KEY = 'codenames-room';
const POLL_MS = 2000;
const COLS = 5;
const ROWS = 5;
const TEAMS: Team[] = ['red', 'blue'];

// Vertical moves between the 5 card columns and the 3 footer buttons.
const COLUMN_TO_BUTTON = [0, 0, 1, 2, 2];
const BUTTON_TO_COLUMN = [0, 2, 4];

// keyCode is deprecated but is the one thing every TV browser reports correctly.
const KEY_LEFT = 37;
const KEY_UP = 38;
const KEY_RIGHT = 39;
const KEY_DOWN = 40;

const cardId = (index: number) => `card-${index}`;
const buttonId = (index: number) => `button-${index}`;

function focusById(id: string) {
  const element = document.getElementById(id);
  if (element) element.focus();
}

function moveFocus(keyCode: number) {
  const current = document.activeElement ? document.activeElement.id : '';
  const [kind, position] = current.split('-');
  const index = Number(position);

  if (kind === 'card') {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    if (keyCode === KEY_LEFT && col > 0) focusById(cardId(index - 1));
    if (keyCode === KEY_RIGHT && col < COLS - 1) focusById(cardId(index + 1));
    if (keyCode === KEY_UP && row > 0) focusById(cardId(index - COLS));
    if (keyCode === KEY_DOWN) {
      focusById(row < ROWS - 1 ? cardId(index + COLS) : buttonId(COLUMN_TO_BUTTON[col]));
    }
  } else if (kind === 'button') {
    if (keyCode === KEY_LEFT) focusById(buttonId(index - 1));
    if (keyCode === KEY_RIGHT) focusById(buttonId(index + 1));
    if (keyCode === KEY_UP) focusById(cardId((ROWS - 1) * COLS + BUTTON_TO_COLUMN[index]));
  } else {
    focusById(cardId(0));
  }
}

async function request(url: string, body?: object): Promise<TvView | null> {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function QrPanel({ room, onClose }: { room: TvView; onClose: () => void }) {
  const [codes, setCodes] = useState<Record<Team, string> | null>(null);
  const linkFor = (team: Team) => `${window.location.origin}/k/${team}/${room.key}`;

  useEffect(() => {
    Promise.all(TEAMS.map((team) => QRCode.toDataURL(linkFor(team), { width: 480, margin: 2 })))
      .then(([red, blue]) => setCodes({ red, blue }));
  }, [room.key]);

  useEffect(() => focusById('close-qr'), []);

  return (
    <div className="overlay">
      <h1>Капітани, скануйте свій код</h1>
      <p className="overlay-hint">На телефоні з’являться кольори всіх слів. Не показуйте їх команді!</p>
      <div className="qr-row">
        {TEAMS.map((team) => (
          <div key={team} className={`qr-box bg-${team}`}>
            <div className="qr-title">Капітан {TEAM_GENITIVE[team]}</div>
            {codes ? <img src={codes[team]} alt="" /> : <div className="qr-empty" />}
            <div className="qr-link">{linkFor(team).replace(/^https?:\/\//, '')}</div>
            <div className="qr-status">{room.captains[team] ? '✓ Підключено' : 'Очікуємо…'}</div>
          </div>
        ))}
      </div>
      <button id="close-qr" className="button" onClick={onClose}>До гри</button>
    </div>
  );
}

export default function TvPage() {
  const [room, setRoom] = useState<TvView | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [offline, setOffline] = useState(false);
  // "Нова гра" in the middle of a game needs a second OK press.
  const [confirmRestart, setConfirmRestart] = useState(false);
  const busy = useRef(false);

  function apply(next: TvView) {
    setOffline(false);
    // A slow poll must not overwrite the result of a newer move.
    setRoom((prev) => (prev && prev.id === next.id && prev.version > next.version ? prev : next));
  }

  useEffect(() => {
    let stopped = false;
    let timer = 0;

    async function sync() {
      const savedId = localStorage.getItem(STORAGE_KEY);
      let next = savedId ? await request(`/api/room/${savedId}`) : null;
      if (!next) {
        next = await request('/api/room', {});
        if (!next) throw new Error('Could not create a room');
        localStorage.setItem(STORAGE_KEY, next.id);
        setShowQr(true);
      }
      if (!stopped) apply(next);
    }

    async function loop() {
      try {
        await sync();
      } catch {
        setOffline(true);
      }
      if (!stopped) timer = window.setTimeout(loop, POLL_MS);
    }

    loop();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.keyCode < KEY_LEFT || event.keyCode > KEY_DOWN) return;
      event.preventDefault();
      if (showQr) focusById('close-qr');
      else moveFocus(event.keyCode);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQr]);

  const loaded = room !== null;
  const winner = room ? room.winner : null;

  useEffect(() => {
    if (loaded && !showQr) focusById(winner ? buttonId(2) : cardId(12));
  }, [loaded, showQr, winner]);

  if (!room) {
    return <div className="message">{offline ? 'Немає зв’язку із сервером…' : 'Завантаження…'}</div>;
  }

  async function act(body: object): Promise<TvView | null> {
    if (busy.current || !room) return null;
    busy.current = true;
    setConfirmRestart(false);
    let next: TvView | null = null;
    try {
      next = await request(`/api/room/${room.id}`, body);
      if (next) apply(next);
    } catch {
      setOffline(true);
    }
    busy.current = false;
    return next;
  }

  async function openCard(index: number) {
    if (!room || room.winner || room.cards[index].revealed) return;
    unlockSound();
    const next = await act({ action: 'reveal', index });
    const color = next && next.cards[index].color;
    if (next && color) playSound(soundFor(color, room.turn, next.winner));
  }

  /** Works for both remote modes: arrow-key focus and the on-screen pointer. */
  function focusProps(id: string) {
    return {
      id,
      onFocus: () => setConfirmRestart(false),
      onMouseEnter: () => focusById(id),
    };
  }

  const assassinHit = room.cards.some((card) => card.revealed && card.color === 'assassin');
  const active = winner || room.turn;
  let status = `Хід ${TEAM_GENITIVE[room.turn]}`;
  if (winner) {
    status = assassinHit
      ? `Вбивця! Перемогли ${TEAM_NAME[winner].toLowerCase()}`
      : `Перемогли ${TEAM_NAME[winner].toLowerCase()}!`;
  }

  return (
    <div className="tv">
      <header className="header">
        <div className="score bg-red">{TEAM_NAME.red}<b>{room.left.red}</b></div>
        <div className={`status text-${active}`}>{offline ? 'Немає зв’язку…' : status}</div>
        <div className="score bg-blue"><b>{room.left.blue}</b>{TEAM_NAME.blue}</div>
      </header>

      <main className="board">
        {Array.from({ length: ROWS }, (_, row) => (
          <div key={row} className="board-row">
            {room.cards.slice(row * COLS, (row + 1) * COLS).map((card, col) => {
              const index = row * COLS + col;
              const id = cardId(index);
              const classes = ['card'];
              if (card.color) classes.push(`bg-${card.color}`);
              if (card.word.length > 9) classes.push('card-long');
              if (winner && !card.revealed) classes.push('card-missed');
              return (
                <button
                  key={id}
                  {...focusProps(id)}
                  className={classes.join(' ')}
                  onClick={() => openCard(index)}
                >
                  {card.word}
                </button>
              );
            })}
          </div>
        ))}
      </main>

      <footer className="footer">
        <button {...focusProps(buttonId(0))} className="button" onClick={() => act({ action: 'endTurn' })}>
          Завершити хід
        </button>
        <button {...focusProps(buttonId(1))} className="button" onClick={() => setShowQr(true)}>
          QR для капітанів
        </button>
        <button
          {...focusProps(buttonId(2))}
          className="button"
          onClick={() => {
            if (winner || confirmRestart) {
              stopSound();
              act({ action: 'restart' });
            } else {
              setConfirmRestart(true);
            }
          }}
        >
          {confirmRestart ? 'Точно почати нову?' : 'Нова гра'}
        </button>
      </footer>

      {showQr && <QrPanel room={room} onClose={() => setShowQr(false)} />}
    </div>
  );
}
