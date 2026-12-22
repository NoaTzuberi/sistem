import { IconLogout } from '@tabler/icons-react';
import { sharedCopy, useCopy } from '@sistem/shared';
import { ConfirmSheet } from '../ConfirmSheet/ConfirmSheet';

interface LogoutSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * THE log-out question of the app (trainee Settings / Profile, coach Profile, waiting, admin-only):
 * "להתנתק מהחשבון?" — the pink "התנתקות" over a soft "ביטול". Esc, the scrim and × cancel (ConfirmSheet).
 */
export function LogoutSheet({ isOpen, onClose, onConfirm }: LogoutSheetProps) {
  const shared = useCopy(sharedCopy);
  return (
    <ConfirmSheet
      isOpen={isOpen}
      icon={<IconLogout className="flip-rtl" size={22} />}
      title={shared.logoutConfirm.title}
      message={shared.logoutConfirm.text}
      confirmLabel={shared.common.logout}
      cancelLabel={shared.common.cancel}
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  );
}
