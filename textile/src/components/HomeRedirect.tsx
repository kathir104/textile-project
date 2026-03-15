import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import Index from '@/pages/Index';

/**
 * HomeRedirect component
 * Redirects authenticated users based on their role:
 * - Admin -> /admin/dashboard
 * - Manager -> /manager/dashboard  
 * - Accountant -> /accountant/dashboard
 * - User/Business -> / (store page, not dashboard)
 * - Unauthenticated -> Index page (regular store)
 */
const HomeRedirect = () => {
  const { isAuthenticated, user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      console.log('HomeRedirect: User role detected:', user.role);
    }
  }, [isAuthenticated, isLoading, user]);

  if (isLoading) {
    // Return null or a loading spinner while checking auth state
    return null;
  }

  if (!isAuthenticated) {
    // Not authenticated, show the regular Index page
    return <Index />;
  }

  // Redirect based on user role
  switch (user?.role) {
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />;
    case 'manager':
      return <Navigate to="/manager/dashboard" replace />;
    case 'accountant':
      return <Navigate to="/accountant/dashboard" replace />;
    case 'user':
    case 'business':
      // Regular customers see the store page, not dashboard
      return <Index />;
    default:
      // Unknown role - show store
      return <Index />;
  }
};

export default HomeRedirect;

