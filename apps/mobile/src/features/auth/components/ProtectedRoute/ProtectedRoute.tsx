import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../../../../services/auth/AuthContext';
import { ROUTES } from '../../../../app/config/routes';
import { SplashScreen } from '../../../../components/common/SplashScreen/SplashScreen';

// Authentication only. Where an authenticated user may go is AppStateGuard's job.
export function ProtectedRoute() {
  const { isAuthenticated, isLoading, connection } = useAuth();

  if (isLoading) return <SplashScreen session={connection} />;

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}
