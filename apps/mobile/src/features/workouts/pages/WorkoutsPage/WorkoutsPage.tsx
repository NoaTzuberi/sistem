import { useState } from 'react';
import { AppShell } from '../../../../components/layout/AppShell/AppShell';
import { WorkoutsScreen } from '../../components/WorkoutsScreen/WorkoutsScreen';

// Trainee Workouts tab (PRD §5.4): this week's plan, next week, and her history. An empty week and History sit on the
// soft surface under white cards (Dec 23).
export function WorkoutsPage() {
  const [isSoft, setIsSoft] = useState(false);
  return (
    <AppShell bleed surface={isSoft ? 'soft' : undefined}>
      <WorkoutsScreen onSoftGroundChange={setIsSoft} />
    </AppShell>
  );
}
