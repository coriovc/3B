
import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AuthPage from './pages/Auth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ThemeProvider, useTheme } from './components/ThemeContext';

const AppContent: React.FC = () => {
  const { isDark } = useTheme();
  const location = useLocation();
  const routeGroupKey = location.pathname.startsWith('/dashboard')
    ? 'dashboard'
    : location.pathname;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [routeGroupKey]);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDark ? 'bg-[#05080F] text-slate-100' : 'bg-[#F8FAFC] text-slate-800'
    }`}>
      <div key={routeGroupKey} className="page-transition-enter min-h-screen">
        <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route 
            path="/dashboard/*" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route path="/staff" element={<Navigate to="/dashboard/staff" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
