import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  role?: string;
  requireCustomer?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, role, requireCustomer }) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      console.log('Not authenticated, redirecting to login');
    }
    if (!isLoading && isAuthenticated && role && user?.role !== role) {
      console.warn('User role', user?.role, 'does not match required', role);
    }
  }, [isAuthenticated, isLoading, role, user]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // If a specific role is required, check it
  if (role) {
    // Normalize role comparison - handle potential case issues
    const userRole = user?.role?.toLowerCase();
    const requiredRole = role.toLowerCase();
    
    if (userRole !== requiredRole) {
      // Redirect to the appropriate dashboard based on user role
      if (userRole === 'admin') {
        return <Navigate to="/admin/dashboard" replace />;
      }
      if (userRole === 'manager') {
        return <Navigate to="/manager/dashboard" replace />;
      }
      if (userRole === 'accountant') {
        return <Navigate to="/accountant/dashboard" replace />;
      }
      // Redirect to unauthorized for other roles
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // If this is a customer-only route
  if (requireCustomer) {
    // Staff users (admin, manager, accountant) should not access customer pages
    if (user?.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user?.role === "manager") {
      return <Navigate to="/manager/dashboard" replace />;
    }
    if (user?.role === "accountant") {
      return <Navigate to="/accountant/dashboard" replace />;
    }
    // Only user, customer, and business roles can access customer pages
    if (user?.role !== "user" && user?.role !== "customer" && user?.role !== "business") {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;

