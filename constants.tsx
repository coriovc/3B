import { NavItem } from './types';

export const COLORS = {
  NAVY: '#05080F',
  GOLD: '#C5A059',
  CREAM: '#F5F5DC',
  GLASS_BG: 'rgba(255, 255, 255, 0.03)',
  GLASS_BORDER: 'rgba(197, 160, 89, 0.15)',
};

export const DASHBOARD_NAV: NavItem[] = [
  { id: 'overview', label: 'Dasboard', icon: 'LayoutDashboard', path: '/dashboard' },
  { id: 'clients', label: 'Clientes', icon: 'Users', path: '/dashboard/clients', category: 'Operations' },
  { id: 'quotations', label: 'Cotizaciones', icon: 'FileText', path: '/dashboard/quotations', category: 'Operations' },
  { id: 'landing-quotes', label: 'Landing Cotizaciones', icon: 'MessageCircle', path: '/dashboard/landing-cotizaciones', category: 'Operations' },
  { id: 'events', label: 'Eventos', icon: 'Sparkles', path: '/dashboard/events', category: 'Operations' },
  { id: 'calendar', label: 'Calendario', icon: 'Calendar', path: '/dashboard/calendar', category: 'Operations' },
  { id: 'invoices', label: 'Facturas', icon: 'Receipt', path: '/dashboard/invoices', category: 'Admin' },
  { id: 'financial', label: 'Finanzas', icon: 'TrendingUp', path: '/dashboard/financial', category: 'Admin' },
  { id: 'inventario', label: 'Inventario', icon: 'inventory', path: '/dashboard/inventario', category: 'Admin' },
  { id: 'suppliers', label: 'Proveedores', icon: 'Truck', path: '/dashboard/suppliers', category: 'Communication' },
  { id: 'staff', label: 'Staff', icon: 'User', path: '/dashboard/staff', category: 'Communication' },
];
