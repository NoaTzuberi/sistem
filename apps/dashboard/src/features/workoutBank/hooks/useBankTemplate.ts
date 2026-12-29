import { useCallback, useState } from 'react';
import { getActiveLanguage, useLoad } from '@sistem/shared';
import type { BankStatus, BankTemplate } from '@sistem/types';
import { deleteBankTemplate, duplicateBankTemplate, getBankTemplate, setBankStatus } from '../../../services/workoutBank/workoutBankService';
import { workoutBankCopy } from '../copy';

/** One bank workout for the detail sheet, its warm-up switch and its actions. `id` null = closed. */
export function useBankTemplate(id: string | null, onChanged: () => void) {
  const load = useCallback((): Promise<BankTemplate | null> => (id ? getBankTemplate(id) : Promise.resolve(null)), [id]);
  const { data, error, reload } = useLoad(load, workoutBankCopy[getActiveLanguage()].detailError);
  const template = data && data.id === id ? data : null;
  const [withWarmup, setWithWarmup] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();

  async function run<T>(action: () => Promise<T>): Promise<T | null> {
    setIsBusy(true);
    setActionError(undefined);
    try {
      const result = await action();
      onChanged();
      return result;
    } catch {
      setActionError(workoutBankCopy[getActiveLanguage()].actionError);
      return null;
    } finally {
      setIsBusy(false);
    }
  }

  return {
    template,
    error: id && !template ? error : undefined,
    reload,
    withWarmup: withWarmup && Boolean(template?.warmup),
    toggleWarmup: () => setWithWarmup((on) => !on),
    isBusy,
    actionError,
    duplicate: () => (template ? run(() => duplicateBankTemplate(template.id)) : Promise.resolve(null)),
    remove: () => (template ? run(() => deleteBankTemplate(template.id)) : Promise.resolve(null)),
    setStatus: async (status: BankStatus) => {
      if (!template) return;
      if (await run(() => setBankStatus(template.id, status))) reload();
    },
  };
}

export type BankTemplateState = ReturnType<typeof useBankTemplate>;
