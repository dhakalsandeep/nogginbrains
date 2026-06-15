/**
 * Streak routes: snapshot, calendar heatmap, freeze-token spend.
 */

import { Router, type Response } from 'express';
import { type AuthedRequest, requireAuth } from '../middleware/auth.js';
import { getCalendar, getStreak, spendFreezeToken } from '../services/streak-service.js';

export const streakRouter: Router = Router();

streakRouter.get('/', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const [streak, calendar] = await Promise.all([getStreak(userId), getCalendar(userId, 365)]);
    res.json({ streak, calendar });
  } catch (err) {
    next(err);
  }
});

streakRouter.post('/freeze', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const result = await spendFreezeToken(userId);
    if (!result) {
      res.json({ ok: false, reason: 'No freeze token available, or no missed day to fill' });
      return;
    }
    res.json({ ok: true, streak: result });
  } catch (err) {
    next(err);
  }
});
