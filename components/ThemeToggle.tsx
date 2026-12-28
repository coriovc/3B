import React from 'react';
import { useTheme } from './ThemeContext';
import { MaterialIcon } from './MaterialIcon';

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  showLabel = false, 
  className = '',
  size = 'md' 
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label={isDark ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
      title={isDark ? "Cambiar a Modo Claro (Para eventos y luz diurna)" : "Cambiar a Modo Oscuro (Elegancia nocturna)"}
      className={`group relative flex items-center justify-center gap-2 rounded-2xl transition-all duration-300 active:scale-95 ${
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
      } ${
        isDark
          ? 'bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 border border-amber-400/30 hover:border-amber-400/60 shadow-lg shadow-amber-400/5'
          : 'bg-slate-900 text-amber-300 hover:bg-slate-800 border border-slate-700 shadow-md shadow-slate-400/20'
      } ${className}`}
    >
      {isDark ? (
        <>
          <MaterialIcon name="Sun" size={size === 'sm' ? 16 : 18} className="text-amber-400 transition-transform duration-500 group-hover:rotate-90" />
          {showLabel && <span className="font-semibold tracking-wide">Modo Claro</span>}
        </>
      ) : (
        <>
          <MaterialIcon name="Moon" size={size === 'sm' ? 16 : 18} className="text-indigo-300 transition-transform duration-500 group-hover:-rotate-45" />
          {showLabel && <span className="font-semibold tracking-wide text-white">Modo Oscuro</span>}
        </>
      )}
    </button>
  );
};

export default ThemeToggle;
