import React from 'react';

const ICON_MAP: Record<string, string> = {
  LayoutDashboard: 'dashboard',
  Users: 'group',
  FileText: 'description',
  Sparkles: 'auto_awesome',
  Calendar: 'calendar_month',
  CalendarCheck: 'event_available',
  Receipt: 'receipt_long',
  TrendingUp: 'trending_up',
  inventory: 'inventory_2',
  Inventory: 'inventory_2',
  Truck: 'local_shipping',
  User: 'person',
  UserPlus: 'person_add',
  UserCog: 'manage_accounts',
  UserCheck: 'how_to_reg',
  Settings: 'settings',
  Globe: 'language',
  LogOut: 'logout',
  ChevronLeft: 'chevron_left',
  ChevronRight: 'chevron_right',
  Sun: 'light_mode',
  Moon: 'dark_mode',
  Menu: 'menu',
  X: 'close',
  ArrowUp: 'arrow_upward',
  Palette: 'palette',
  Database: 'database',
  HardDriveDownload: 'cloud_download',
  FileJson: 'data_object',
  Upload: 'upload_file',
  RotateCcw: 'restart_alt',
  AlertOctagon: 'gpp_maybe',
  AlertTriangle: 'warning',
  CheckCircle2: 'check_circle',
  Trash2: 'delete',
  Pencil: 'edit',
  Search: 'search',
  Save: 'save',
  ShieldCheck: 'verified_user',
  ShieldAlert: 'security',
  Activity: 'history',
  Crown: 'workspace_premium',
  Plus: 'add',
  Briefcase: 'work',
  Phone: 'call',
  PhoneCall: 'phone_in_talk',
  Mail: 'mail',
  MessageCircle: 'chat',
  Send: 'send',
  Construction: 'construction',
  HelpCircle: 'help'
};

interface MaterialIconProps {
  name: string;
  size?: number;
  className?: string;
}

export const MaterialIcon: React.FC<MaterialIconProps> = ({ name, size = 20, className = '' }) => {
  const symbol = ICON_MAP[name] || name.toLowerCase();
  return (
    <span
      className={`material-symbols-rounded ${className}`}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24"
      }}
      aria-hidden="true"
    >
      {symbol}
    </span>
  );
};

export default MaterialIcon;
