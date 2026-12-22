import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../app/config/routes';
import { useAuth } from '../services/auth/AuthContext';

/** Log out, asked first (Dec 22): `ask` opens the confirm sheet, `confirm` signs out and goes to the login screen. */
export function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isAsking, setIsAsking] = useState(false);

  const ask = useCallback(() => setIsAsking(true), []);
  const cancel = useCallback(() => setIsAsking(false), []);
  const confirm = useCallback(() => {
    setIsAsking(false);
    logout();
    navigate(ROUTES.LOGIN, { replace: true });
  }, [logout, navigate]);

  return { isAsking, ask, cancel, confirm };
}
