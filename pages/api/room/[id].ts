import type { NextApiRequest, NextApiResponse } from 'next';
import { endTurn, reveal } from '../../../lib/game.ts';
import { commit, findRoom, restart, tvView } from '../../../lib/store.ts';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  const room = findRoom(String(req.query.id));
  if (!room) return res.status(404).json({ error: 'not found' });

  if (req.method === 'POST') {
    const { action, index } = req.body ?? {};
    if (action === 'reveal') {
      if (reveal(room.game, Number(index))) commit(room);
    } else if (action === 'endTurn') {
      if (endTurn(room.game)) commit(room);
    } else if (action === 'restart') {
      restart(room);
    } else {
      return res.status(400).json({ error: 'unknown action' });
    }
  } else if (req.method !== 'GET') {
    return res.status(405).end();
  }

  res.json(tvView(room));
}
