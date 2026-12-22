import { useState } from 'react';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { WorkoutsScreen } from '../../components/WorkoutsScreen/WorkoutsScreen';

// Trainee Workouts tab (PRD §5.4): this week's plan, next week, and her history. An empty week (no plan) sits on
// the soft surface under white cards (Dec 23).
export function WorkoutsPage() {
  const [isEmptyWeek, setIsEmptyWeek] = useState(false);
  return (
    <AppShell bleed surface={isEmptyWeek ? 'soft' : undefined}>
      <WorkoutsScreen onEmptyWeekChange={setIsEmptyWeek} />
    </AppShell>
  );
}
