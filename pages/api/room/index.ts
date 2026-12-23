import type { NextApiRequest, NextApiResponse } from 'next';
import { createRoom, tvView } from '../../../lib/store.ts';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  res.status(201).json(tvView(createRoom()));
}
