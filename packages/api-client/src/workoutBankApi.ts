import type { AxiosInstance } from 'axios';
import type {
  BankListResponse,
  BankStatus,
  BankTemplate,
  BankTemplateSummary,
  SaveToBankPayload,
  UpdateBankTemplatePayload,
} from '@sistem/types';
import { toPlanRequestError } from './coachApi';

// The workout bank (Dec 29): /api/coach/workout-bank (+ the admin's publish switch). Errors are
// PlanRequestErrors: a refused workout answers with the same per-exercise issues as a plan.
export function createWorkoutBankApi(client: AxiosInstance) {
  async function call<T>(fallback: string, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      throw toPlanRequestError(error, fallback);
    }
  }

  function listBank(scope: 'system' | 'mine'): Promise<BankListResponse> {
    return call("Couldn't load the workout bank.", async () => (await client.get<BankListResponse>('/coach/workout-bank', { params: { scope } })).data);
  }

  function getBankTemplate(id: string): Promise<BankTemplate> {
    return call("Couldn't load the workout.", async () => (await client.get<{ template: BankTemplate }>(`/coach/workout-bank/${id}`)).data.template);
  }

  function saveToBank(payload: SaveToBankPayload): Promise<BankTemplateSummary> {
    return call("Couldn't save the workout to the bank.", async () => (await client.post<{ template: BankTemplateSummary }>('/coach/workout-bank', payload)).data.template);
  }

  function duplicateBankTemplate(id: string): Promise<BankTemplateSummary> {
    return call("Couldn't copy the workout.", async () => (await client.post<{ template: BankTemplateSummary }>(`/coach/workout-bank/${id}/duplicate`)).data.template);
  }

  function updateBankTemplate(id: string, payload: UpdateBankTemplatePayload): Promise<BankTemplate> {
    return call("Couldn't save the workout.", async () => (await client.put<{ template: BankTemplate }>(`/coach/workout-bank/${id}`, payload)).data.template);
  }

  function deleteBankTemplate(id: string): Promise<void> {
    return call("Couldn't delete the workout.", async () => {
      await client.delete(`/coach/workout-bank/${id}`);
    });
  }

  /** Admin only: publish a Sistem workout (coaches see it) or hide it again. */
  function setBankStatus(id: string, status: BankStatus): Promise<BankTemplateSummary> {
    return call("Couldn't change the workout.", async () => (await client.patch<{ template: BankTemplateSummary }>(`/admin/workout-bank/${id}/status`, { status })).data.template);
  }

  return { listBank, getBankTemplate, saveToBank, duplicateBankTemplate, updateBankTemplate, deleteBankTemplate, setBankStatus };
}

export type WorkoutBankApi = ReturnType<typeof createWorkoutBankApi>;
