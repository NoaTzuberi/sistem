import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.middleware';
import {
  getCoaches,
  getUsers,
  patchCoach,
  patchUserEmail,
  postCoach,
  postOwnCoachMode,
  postPasswordLink,
  postResetLink,
  postUserResetLink,
} from './admin.controller';
import {
  deleteSystemFoodItem,
  getSystemFoods,
  patchSystemFood,
  postRestoreSystemFood,
  postSystemFood,
} from '../nutrition/nutrition.controller';

// Platform admin only (role read from the database on every request). Coach accounts, the account search
// (identity only) with its reset link / test-account email, and the system food bank — never trainee data.
import { patchBankStatus } from '../workoutBank/workoutBank.controller';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));
// The workout bank: publish / hide a Sistem workout (the import makes drafts).
adminRouter.patch('/workout-bank/:id/status', patchBankStatus);
adminRouter.get('/coaches', getCoaches);
adminRouter.post('/coaches', postCoach);
adminRouter.post('/coaches/:coachId/password-link', postPasswordLink);
adminRouter.post('/coaches/:coachId/reset-link', postResetLink);
adminRouter.patch('/coaches/:coachId', patchCoach);
// The admin coaches too: the coach role + profile on her own account (idempotent).
adminRouter.post('/me/coach-mode', postOwnCoachMode);
adminRouter.get('/users', getUsers);
adminRouter.post('/users/:userId/reset-link', postUserResetLink);
adminRouter.patch('/users/:userId/email', patchUserEmail);
// The system food bank (owner 2026-10-28): every coach and trainee sees it; coaches only copy, hide or restore.
adminRouter.get('/foods', getSystemFoods);
adminRouter.post('/foods', postSystemFood);
adminRouter.patch('/foods/:foodId', patchSystemFood);
adminRouter.delete('/foods/:foodId', deleteSystemFoodItem);
adminRouter.post('/foods/:foodId/restore', postRestoreSystemFood);
