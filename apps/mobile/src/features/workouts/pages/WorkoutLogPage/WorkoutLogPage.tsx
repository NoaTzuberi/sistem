import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { WorkoutLog } from '@sistem/types';
import { useCopy, useLoad } from '@sistem/shared';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { StateMessage } from '../../../../components/common/StateMessage/StateMessage';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';
import { workoutSummaryPath } from '../../../../app/config/routes';
import { useAuth } from '../../../../services/auth/AuthContext';
import { getWorkoutLog } from '../../../../services/workoutLogs/workoutLogsService';
import { BackButton } from '../../components/BackButton/BackButton';
import { LogStage } from '../../components/LogStage/LogStage';
import { LogStatCards } from '../../components/LogStatCards/LogStatCards';
import { PumpPhotoCard } from '../../components/PumpPhotoCard/PumpPhotoCard';
import { LogSummaryCard } from '../../components/LogSummaryCard/LogSummaryCard';
import { PersonalRecordList } from '../../components/PersonalRecordList/PersonalRecordList';
import { LogReactions } from '../../../messages/components/LogReactions/LogReactions';
import { WorkoutLogSets } from '../../components/WorkoutLogSets/WorkoutLogSets';
import { workoutCopy } from '../../copy';
import type { SummaryLocationState } from '../WorkoutSummaryPage/WorkoutSummaryPage';
import './WorkoutLogPage.css';

const DEFAULT_TIME_ZONE = 'Asia/Jerusalem';

// One workout log (PRD §5.4; Dec 23): the pink stage (name, date, the sets ring), the stat cards over its edge, the
// Daily Pump, the summary card, then what was performed. The summary itself is changed on the summary screen.
export function WorkoutLogPage() {
  const copy = useCopy(workoutCopy);
  const { logId = '' } = useParams();
  const navigate = useNavigate();
  const timeZone = useAuth().user?.timezone ?? DEFAULT_TIME_ZONE;
  const load = useCallback(() => getWorkoutLog(logId), [logId]);
  const { data, error, isLoading, reload } = useLoad(load, copy.list.logLoadError);
  // A photo added here updates the page at once.
  const [log, setLog] = useState<WorkoutLog | undefined>(data);
  useEffect(() => setLog(data), [data]);

  function openSummary() {
    const state: SummaryLocationState = { fromLog: true };
    navigate(workoutSummaryPath(logId), { state });
  }

  return (
    <AppShell bleed surface="soft" top="stage">
      <div className="wk-log">
        {isLoading && !log && <SplashScreen />}
        {error && !log && (
          <div className="wk-log-body">
            <BackButton variant="disc" />
            <StateMessage onRetry={reload}>{error}</StateMessage>
          </div>
        )}

        {log && (
          <>
            <LogStage log={log} />
            <div className="wk-log-body">
              {log.stats && <LogStatCards stats={log.stats} />}
              <LogReactions logId={log.id} />
              <PersonalRecordList log={log} title={copy.summary.personalRecords} />
              <PumpPhotoCard log={log} timeZone={timeZone} onLogChange={setLog} onLinkExpired={reload} />
              {log.status === 'completed' && <LogSummaryCard rating={log.rating} notes={log.notes} onOpen={openSummary} />}
              <WorkoutLogSets log={log} />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
