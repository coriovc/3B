import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getSystemUsers } from '../services/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const location = useLocation();
  const isAuthenticated = localStorage.getItem('3b_session_active') === 'true';
  const rawUser = localStorage.getItem('3b_user');

  if (!isAuthenticated || !rawUser) {
    localStorage.removeItem('3b_session_active');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  try {
    const parsed = JSON.parse(rawUser);
    const sysUsers = getSystemUsers();
    const matched = sysUsers.find(
      (u) => u.id === parsed.id || u.email.toLowerCase() === (parsed.email || '').toLowerCase()
    );
    if (matched && matched.status === 'Suspendido') {
      localStorage.removeItem('3b_session_active');
      localStorage.removeItem('3b_user');
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
  } catch {
    localStorage.removeItem('3b_session_active');
    localStorage.removeItem('3b_user');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
