import { useState } from 'react';
import { useCopy } from '@sistem/shared';
import type { BankTemplate } from '@sistem/types';
import { SideSheet } from '../../../../components/common/SideSheet/SideSheet';
import { useAuth } from '../../../../services/auth/AuthContext';
import { hasRole } from '../../../auth/data/roles';
import { useBankTemplate } from '../../hooks/useBankTemplate';
import { useWorkoutBank } from '../../hooks/useWorkoutBank';
import { BankBrowser } from '../BankBrowser/BankBrowser';
import { BankDetailSheet } from '../BankDetailSheet/BankDetailSheet';
import { workoutBankCopy } from '../../copy';
import './BankPickerSheet.css';

interface BankPickerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** "הוספה לאימון": the chosen workout (and its warm-up switch). */
  onAdd: (template: BankTemplate, withWarmup: boolean) => void;
  onNotice: (message: string) => void;
}

/** "+ אימון → מהבנק" in the plan builder: the bank in a wide sheet; a card opens its detail, "הוספה לאימון" copies it in. */
export function BankPickerSheet({ isOpen, onClose, onAdd, onNotice }: BankPickerSheetProps) {
  const copy = useCopy(workoutBankCopy);
  const { user } = useAuth();
  const bank = useWorkoutBank();
  const [openId, setOpenId] = useState<string | null>(null);
  const detail = useBankTemplate(openId, bank.reload);

  async function handleDuplicate() {
    const made = await detail.duplicate();
    if (!made) return;
    onNotice(copy.duplicated);
    bank.setScope('mine');
    setOpenId(made.id);
  }

  return (
    <>
      <SideSheet isOpen={isOpen && openId === null} onClose={onClose} title={copy.title} subtitle={copy.intro} className="bank-picker-sheet">
        <BankBrowser bank={bank} onOpen={setOpenId} />
      </SideSheet>
      <BankDetailSheet
        isOpen={isOpen && openId !== null}
        detail={detail}
        isAdmin={hasRole(user, 'admin')}
        onClose={() => setOpenId(null)}
        onAdd={(withWarmup) => {
          if (!detail.template) return;
          onAdd(detail.template, withWarmup);
          setOpenId(null);
        }}
        onDuplicate={() => void handleDuplicate()}
      />
    </>
  );
}
