import { useCallback, useState } from 'react';
import { useAuth } from '../services/auth/AuthContext';

/** Log out, asked first (Dec 22): `ask` opens LogoutDialog, `confirm` signs out (the route guard then shows the login). */
export function useLogout() {
  const { logout } = useAuth();
  const [isAsking, setIsAsking] = useState(false);

  const ask = useCallback(() => setIsAsking(true), []);
  const cancel = useCallback(() => setIsAsking(false), []);
  const confirm = useCallback(() => {
    setIsAsking(false);
    logout();
  }, [logout]);

  return { isAsking, ask, cancel, confirm };
}
