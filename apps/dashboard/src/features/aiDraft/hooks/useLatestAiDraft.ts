import { useCallback, useEffect, useState } from 'react';
import type { AiRecommendation, AiRecommendationType } from '@sistem/types';
import { getActiveLanguage, sharedCopy, useLoad } from '@sistem/shared';
import { generateAiRecommendation, getLatestAiRecommendation } from '../../../services/coach/coachService';
import {AI_DRAFT_POLL_MS} from '../data/aiDraftDisplay';
import { aiDraftCopy } from '../copy';
import { describeAiFailure, describeAiStartError } from '../data/aiDraftErrors';

function isRunning(recommendation: AiRecommendation | null | undefined): boolean {
  return recommendation?.status === 'pending' || recommendation?.status === 'running';
}

/** The trainee's newest AI draft of that type (training plan by default); polls while it is being generated. */
export function useLatestAiDraft<T extends AiRecommendationType = 'training_plan'>(traineeId: string, type: T = 'training_plan' as T) {
  const load = useCallback(() => getLatestAiRecommendation(traineeId, type), [traineeId, type]);
  const { data, error, isLoading, reload } = useLoad(load, aiDraftCopy[getActiveLanguage()].training.loadError);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string>();

  const latest = data?.recommendation ?? null;
  const running = isRunning(latest);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(reload, AI_DRAFT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [running, reload]);

  /** `splitId` (training plan, Phase 12b): build the plan for that split. */
  const generate = useCallback(async (options: { splitId?: string } = {}) => {
    setIsStarting(true);
    setStartError(undefined);
    try {
      await generateAiRecommendation(traineeId, type, options);
      reload();
    } catch (failure) {
      const language = getActiveLanguage();
      setStartError(describeAiStartError(failure, aiDraftCopy[language].training, sharedCopy[language].common.noConnection));
    } finally {
      setIsStarting(false);
    }
  }, [traineeId, type, reload]);

  const training = aiDraftCopy[getActiveLanguage()].training;
  // The one line every screen shows when there is no draft to use: AI off on the server, the start failed, or the last run failed.
  const problem = startError ?? (data?.unavailableReason ? training.unavailable : latest?.status === 'failed' ? describeAiFailure(latest.error, training) : null);

  return {
    latest,
    problem,
    /** Admins only (the server sends it to them alone): the failed run's sanitized provider reason. */
    technical: !startError && latest?.status === 'failed' ? (latest.error?.technical ?? null) : null,
    /** The newest draft when it is ready to load. */
    ready: latest?.status === 'ready' && latest.output ? latest : null,
    running,
    unavailableReason: data?.unavailableReason ?? null,
    error,
    // Only the first load shows as loading; polls keep the last answer on screen.
    isLoading: isLoading && !data,
    generate,
    isStarting,
    startError,
  };
}
