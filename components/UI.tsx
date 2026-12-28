
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MaterialIcon } from './MaterialIcon';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', onClick, style }) => (
  <div 
    onClick={onClick}
    style={style}
    className={`liquid-glass rounded-2xl p-6 transition-all duration-500 hover:translate-y-[-2px] ${className}`}
  >
    {children}
  </div>
);

export const GoldButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
}> = ({ children, onClick, className = '', variant = 'solid', disabled }) => {
  const baseStyles = "px-6 py-2.5 rounded-full font-medium transition-all duration-300 transform active:scale-95 text-sm uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    solid: "bg-gold text-black hover:bg-[#D4AF37] hover:scale-[1.03] gold-glow shadow-lg",
    outline: "border border-gold text-gold hover:bg-gold/10 hover:scale-[1.03]"
  };

  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export const LuxuryHeading: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <h2 className={`luxury-font text-3xl md:text-4xl text-white font-bold animate-fade-in-up ${className}`}>
    {children}
  </h2>
);

export const SectionTitle: React.FC<{ title: string; subtitle?: string; align?: 'left' | 'center' }> = ({ 
  title, subtitle, align = 'center' 
}) => (
  <div className={`mb-12 ${align === 'center' ? 'text-center' : 'text-left'} animate-fade-in-up`}>
    <span className="text-gold text-sm font-semibold tracking-widest uppercase mb-2 block">{subtitle}</span>
    <LuxuryHeading>{title}</LuxuryHeading>
    <div className={`h-1 w-20 bg-gold mt-4 transition-soft hover:w-32 ${align === 'center' ? 'mx-auto' : ''}`} />
  </div>
);

export const Badge: React.FC<{
  status?: string;
  variant?: 'gold' | 'info' | 'success' | 'warning' | 'danger';
  children?: React.ReactNode;
}> = ({ status, variant, children }) => {
  const getColors = () => {
    if (variant) {
      switch (variant) {
        case 'gold': return 'bg-gold/15 text-gold border-gold/40';
        case 'success': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
        case 'warning': return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
        case 'info': return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
        case 'danger': return 'bg-red-500/20 text-red-400 border-red-500/40';
      }
    }
    switch (status) {
      case 'Confirmed': return 'bg-green-500/20 text-green-400 border-green-500/40';
      case 'Pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40';
      case 'Approved': return 'bg-blue-600/20 text-blue-400 border-blue-600/40';
      case 'Cancelled': return 'bg-red-500/20 text-red-400 border-red-500/40';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/40';
    }
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-soft ${getColors()}`}>
      {children ?? status}
    </span>
  );
};

export interface LuxurySelectOption {
  value: string;
  label: string;
}

interface LuxurySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: (LuxurySelectOption | string)[];
  placeholder?: string;
  className?: string;
  icon?: string;
  disabled?: boolean;
}

export const LuxurySelect: React.FC<LuxurySelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  className = '',
  icon,
  disabled = false
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 220
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const normalized: LuxurySelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );
  const selected = normalized.find((o) => o.value === value);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(normalized.length * 42 + 16, 260);
    const openUpwards = spaceBelow < estimatedHeight && rect.top > estimatedHeight;

    setCoords({
      top: openUpwards ? rect.top - estimatedHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, normalized.length]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl glass-input text-left transition-all duration-300 outline-none ${
          open ? 'border-gold/70 shadow-[0_0_18px_rgba(197,160,89,0.2)]' : 'hover:border-gold/40'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      >
        <span className="flex items-center gap-2 truncate">
          {icon && <MaterialIcon name={icon} size={16} className="text-gold shrink-0" />}
          <span className={`truncate ${selected ? '' : 'text-slate-400'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <MaterialIcon
          name="expand_more"
          size={18}
          className={`text-gold transition-transform duration-300 shrink-0 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 9999
            }}
            className="luxury-select-menu rounded-2xl p-1.5 max-h-64 overflow-y-auto animate-smooth-scale"
          >
            {normalized.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`luxury-select-option w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs text-left transition-all ${
                    isSelected
                      ? 'bg-gold/20 text-gold font-semibold border border-gold/30'
                      : 'text-slate-200 hover:bg-gold/10 hover:text-gold'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <MaterialIcon name="check_circle" size={15} className="text-gold shrink-0" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};
