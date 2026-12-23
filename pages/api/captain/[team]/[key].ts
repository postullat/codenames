import type { NextApiRequest, NextApiResponse } from 'next';
import { captainView, findRoomByKey } from '../../../../lib/store.ts';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();

  const { team, key } = req.query;
  const room = findRoomByKey(String(key));
  if (!room || (team !== 'red' && team !== 'blue')) {
    return res.status(404).json({ error: 'not found' });
  }

  room.captainSeenAt[team] = Date.now();
  res.json(captainView(room));
}
