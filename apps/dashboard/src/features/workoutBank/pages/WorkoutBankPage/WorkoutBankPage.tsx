import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fill, getActiveLanguage, useCopy } from '@sistem/shared';
import { ROUTES, bankEditPath, traineePath } from '../../../../app/config/routes';
import { Icon } from '../../../../components/common/Icon/Icon';
import { Toast } from '../../../../components/common/Toast/Toast';
import { useToast } from '../../../../hooks/useToast';
import { useAuth } from '../../../../services/auth/AuthContext';
import { hasRole } from '../../../auth/data/roles';
import type { BankStart } from '../../../planBuilder/types';
import { BankBrowser } from '../../components/BankBrowser/BankBrowser';
import { BankDetailSheet } from '../../components/BankDetailSheet/BankDetailSheet';
import { BankTraineeSheet } from '../../components/BankTraineeSheet/BankTraineeSheet';
import { useBankTemplate } from '../../hooks/useBankTemplate';
import { useWorkoutBank } from '../../hooks/useWorkoutBank';
import { workoutBankCopy } from '../../copy';
import './WorkoutBankPage.css';

/** "בנק אימונים": Sistem's ready workouts and her own — open one, add it to a trainee's plan, or copy it to edit. */
export function WorkoutBankPage() {
  const copy = useCopy(workoutBankCopy);
  const navigate = useNavigate();
  const { user } = useAuth();
  const bank = useWorkoutBank();
  const [openId, setOpenId] = useState<string | null>(null);
  const detail = useBankTemplate(openId, bank.reload);
  const [pending, setPending] = useState<BankStart | null>(null);
  const { toastMessage, showToast } = useToast();

  async function handleDuplicate() {
    const copyMade = await detail.duplicate();
    if (!copyMade) return;
    // "שכפול ועריכה": the copy opens in her editor.
    navigate(bankEditPath(copyMade.id));
  }

  async function handleDelete() {
    if (!detail.template || !window.confirm(fill(workoutBankCopy[getActiveLanguage()].deleteConfirm, { name: detail.template.title }))) return;
    if ((await detail.remove()) !== null) {
      setOpenId(null);
      showToast(copy.deleted);
    }
  }

  return (
    <div className="bank-page">
      <header className="bank-page-head">
        <div>
          <h1 className="bank-page-title">{copy.title}</h1>
          <p className="bank-page-intro">{copy.intro}</p>
        </div>
        <button className="bank-page-new" type="button" onClick={() => navigate(ROUTES.WORKOUT_BANK_NEW)}>
          <Icon name="plus" size="sm" />
          {copy.addNew}
        </button>
      </header>

      <BankBrowser bank={bank} onOpen={setOpenId} />

      <BankDetailSheet
        isOpen={openId !== null && pending === null}
        detail={detail}
        isAdmin={hasRole(user, 'admin')}
        onClose={() => setOpenId(null)}
        onAdd={(withWarmup) => openId && setPending({ templateId: openId, withWarmup })}
        onDuplicate={() => void handleDuplicate()}
        onDelete={() => void handleDelete()}
      />
      <BankTraineeSheet
        isOpen={pending !== null}
        workoutName={detail.template?.title ?? ''}
        onClose={() => setPending(null)}
        onPick={(traineeId) => navigate(traineePath(traineeId, 'plans'), { state: { newPlan: true, bankStart: pending } })}
      />
      <Toast message={toastMessage} />
    </div>
  );
}
