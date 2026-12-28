
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

// Fix: Explicitly define props interface and use React.FC to ensure the 'children' prop is correctly typed and recognized as required by the TypeScript compiler when used in JSX.
interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const location = useLocation();
  const isAuthenticated = localStorage.getItem('3b_session_active') === 'true';

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
