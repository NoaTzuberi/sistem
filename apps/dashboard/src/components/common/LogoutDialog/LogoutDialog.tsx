import { sharedCopy, useCopy } from '@sistem/shared';
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog';

interface LogoutDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * THE log-out question of the dashboard (sidebar, admin bar): "להתנתק מהחשבון?" — the pink "התנתקות" over a
 * soft "ביטול"; Esc and the scrim cancel (ConfirmDialog). The same words as the app's LogoutSheet.
 */
export function LogoutDialog({ isOpen, onCancel, onConfirm }: LogoutDialogProps) {
  const shared = useCopy(sharedCopy);
  return (
    <ConfirmDialog
      isOpen={isOpen}
      icon="logout"
      iconFlip
      title={shared.logoutConfirm.title}
      text={shared.logoutConfirm.text}
      confirmLabel={shared.common.logout}
      cancelLabel={shared.common.cancel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
