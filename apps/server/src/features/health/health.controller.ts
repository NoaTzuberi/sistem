import { Request, Response } from 'express';
import { aiStatus } from '../ai/ai.config';

// The host's health check (render.yaml) and the "is the server awake" test. No database call:
// it must answer as soon as the process listens. `ai`: names and booleans only — never a key.
export function getHealth(req: Request, res: Response) {
  res.json({ ok: true, ai: aiStatus() });
}
