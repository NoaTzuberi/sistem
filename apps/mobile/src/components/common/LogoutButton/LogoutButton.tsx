import { sharedCopy, useCopy } from '@sistem/shared';
import { useLogout } from '../../../hooks/useLogout';
import { Button } from '../Button/Button';
import type { ButtonVariant } from '../Button/Button';
import { LogoutSheet } from '../LogoutSheet/LogoutSheet';
import './LogoutButton.css';

interface LogoutButtonProps {
  /** `ghost` = the quiet text button (waiting screen). */
  variant?: ButtonVariant;
  className?: string;
}

// Log out lives on Profile (PRD §5.5) now that the Sidebar is gone; this button is for screens without
// one (waiting, admin-only). Like every log out, it asks first.
export function LogoutButton({ variant = 'secondary', className }: LogoutButtonProps) {
  const logout = useLogout();
  const copy = useCopy(sharedCopy);

  return (
    <>
      <Button variant={variant} className={['logout-button', className].filter(Boolean).join(' ')} onClick={logout.ask}>
        {copy.common.logout}
      </Button>
      <LogoutSheet isOpen={logout.isAsking} onClose={logout.cancel} onConfirm={logout.confirm} />
    </>
  );
}
