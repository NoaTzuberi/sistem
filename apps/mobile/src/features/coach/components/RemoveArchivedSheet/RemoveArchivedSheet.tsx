import { fill, sharedCopy, useCopy } from '@sistem/shared';
import { CoachSheet } from '../CoachSheet/CoachSheet';
import { SheetButton, SheetButtonRow } from '../SheetButton/SheetButton';
import './RemoveArchivedSheet.css';

interface RemoveArchivedSheetProps {
  name: string;
  isOpen: boolean;
  isRemoving: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "למחוק את <name> מהארכיון?" — what goes and what stays, then Cherry "מחיקה" / "ביטול". */
export function RemoveArchivedSheet({ name, isOpen, isRemoving, error, onConfirm, onCancel }: RemoveArchivedSheetProps) {
  const copy = useCopy(sharedCopy).coach.archive.remove;
  return (
    <CoachSheet isOpen={isOpen} onClose={onCancel} title={fill(copy.title, { name })} subtitle={copy.explanation}>
      {error && (
        <p className="remove-archived-error" role="alert">
          {error}
        </p>
      )}
      <SheetButtonRow>
        <SheetButton variant="danger" onClick={onConfirm} disabled={isRemoving} aria-busy={isRemoving || undefined}>
          {copy.confirm}
        </SheetButton>
        <SheetButton onClick={onCancel} disabled={isRemoving}>
          {copy.cancel}
        </SheetButton>
      </SheetButtonRow>
    </CoachSheet>
  );
}
