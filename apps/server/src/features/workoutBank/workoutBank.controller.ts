import type { Response } from 'express';
import type { PlanIssuesBody } from '@sistem/types';
import type { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { localizeIssues, requestLanguage, sendError } from '../../i18n';
import type { PlanProblem } from '../plans/plan.validation';
import { isBankId, parseBankSavePayload, parseBankStatus } from './workoutBank.validation';
import {
  BankForbiddenError,
  BankNotFoundError,
  BankValidationError,
  bankViewer,
  deleteBankTemplate,
  duplicateToMine,
  getBankTemplate,
  listBank,
  saveToBank,
  setBankStatus,
  updateBankTemplate,
} from './workoutBank.service';

function sendIssues(res: Response, problems: PlanProblem[]): void {
  const issues = localizeIssues(problems, requestLanguage(res.req));
  const body: PlanIssuesBody = { code: issues[0].code, message: issues[0].message, issues };
  res.status(400).json(body);
}

function sendBankError(res: Response, error: unknown): void {
  if (error instanceof BankNotFoundError) return sendError(res, 404, error.serverMessage);
  if (error instanceof BankForbiddenError) return sendError(res, 403, error.serverMessage);
  if (error instanceof BankValidationError) return sendError(res, 400, error.serverMessage);
  throw error;
}

function readId(req: AuthenticatedRequest, res: Response): string | null {
  if (isBankId(req.params.id)) return req.params.id;
  sendError(res, 404, 'bank_not_found');
  return null;
}

export async function getBank(req: AuthenticatedRequest, res: Response) {
  const scope = req.query.scope === 'mine' ? 'mine' : 'system';
  res.status(200).json(await listBank(await bankViewer(req.userId!), scope));
}

export async function getBankItem(req: AuthenticatedRequest, res: Response) {
  const id = readId(req, res);
  if (!id) return;
  try {
    res.status(200).json({ template: await getBankTemplate(id, await bankViewer(req.userId!)) });
  } catch (error) {
    sendBankError(res, error);
  }
}

export async function postBankItem(req: AuthenticatedRequest, res: Response) {
  const { value, issues } = parseBankSavePayload(req.body, true);
  if (!value) return sendIssues(res, issues);
  try {
    res.status(201).json({ template: await saveToBank(await bankViewer(req.userId!), value) });
  } catch (error) {
    sendBankError(res, error);
  }
}

export async function postBankDuplicate(req: AuthenticatedRequest, res: Response) {
  const id = readId(req, res);
  if (!id) return;
  try {
    res.status(201).json({ template: await duplicateToMine(await bankViewer(req.userId!), id) });
  } catch (error) {
    sendBankError(res, error);
  }
}

export async function putBankItem(req: AuthenticatedRequest, res: Response) {
  const id = readId(req, res);
  if (!id) return;
  const { value, issues } = parseBankSavePayload(req.body, false);
  if (!value) return sendIssues(res, issues);
  try {
    res.status(200).json({ template: await updateBankTemplate(await bankViewer(req.userId!), id, value) });
  } catch (error) {
    sendBankError(res, error);
  }
}

export async function deleteBankItem(req: AuthenticatedRequest, res: Response) {
  const id = readId(req, res);
  if (!id) return;
  try {
    await deleteBankTemplate(await bankViewer(req.userId!), id);
    res.status(204).end();
  } catch (error) {
    sendBankError(res, error);
  }
}

/** Admin: PATCH /api/admin/workout-bank/:id/status { status: 'draft' | 'published' }. */
export async function patchBankStatus(req: AuthenticatedRequest, res: Response) {
  const id = readId(req, res);
  if (!id) return;
  const status = parseBankStatus(req.body);
  if (!status) return sendError(res, 400, 'bank_field_invalid');
  try {
    res.status(200).json({ template: await setBankStatus(id, status) });
  } catch (error) {
    sendBankError(res, error);
  }
}
