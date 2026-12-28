export enum AppView {
  LANDING = 'LANDING',
  DASHBOARD = 'DASHBOARD'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Staff';
  avatar?: string;
}

export interface Client {
  id: string;
  name: string;
  company?: string;
  phone: string;
  email: string;
  type: 'Persona' | 'Empresa';
  gender?: 'Masculino' | 'Femenino';
  address?: string;
  city?: string;
  eventInterest: string; // 'Boda', 'XV Años', 'Corporativo', 'Aniversario', 'Graduación', 'Otro'
  budgetEstimate?: number;
  notes?: string;
  status: 'Activo' | 'Prospecto' | 'Inactivo';
  createdAt: string;
  totalSpent?: number;
  eventsCount?: number;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  salary: number;
  status: 'Activo' | 'Inactivo';
  department: 'Diseño' | 'Operaciones' | 'Técnica' | 'Administración';
  avatar?: string;
  notes?: string;
  specialty?: string;
}

export interface EventItem {
  id: string;
  title: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  date: string; // ISO format YYYY-MM-DD
  location: string;
  theme: string;
  guestCount: number;
  budget: number;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  notes: string;
  assignedTeam: string[];
  cardColor?: 'sky' | 'peach' | 'lavender' | 'mint' | 'amber';
}

export interface PaymentItem {
  id: string;
  title: string;
  amount: number;
  date: string;
  type: 'Supplier' | 'Employee' | 'Operational';
  recipient: string;
  category?: string;
  status: 'Pending' | 'Paid';
}

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  category?: 'Operations' | 'Admin' | 'Communication' | 'Content';
  badge?: number | string;
}

export interface QuotationLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Quotation {
  id: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  eventDate: string;
  eventType: string;
  items: QuotationLineItem[];
  total: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Cancelled' | 'Approved';
  createdAt: string;
  notes?: string;
}

export interface Invoice extends Quotation {
  invoiceNumber: string;
  dueDate: string;
  paymentStatus: 'Pending' | 'Paid' | 'Overdue';
}

export interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  cedula: string;
  salary: number;
  assignedEventId?: string;
  assignedEventTitle?: string;
  createdAt: string;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'SuperAdmin' | 'Admin' | 'Coordinador' | 'Staff';
  privileges: string[];
  status: 'Activo' | 'Suspendido';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  module: string;
  action: string;
  details: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
}

export interface LandingConfig {
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  phoneNumber: string;
  contactEmail: string;
  address: string;
  instagramUrl: string;
  facebookUrl: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  servicesSubtitle: string;
  servicesTitle: string;
  contactSubtitle: string;
  contactTitle: string;
  footerText: string;
}

export interface LandingQuoteRequest {
  id: string;
  name: string;
  phone: string;
  email?: string;
  eventDate?: string;
  guestCount?: string;
  serviceTitle: string;
  notes?: string;
  status: 'Pendiente' | 'Contactado' | 'Cotizado' | 'Archivado';
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  location: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface DispatchChecklistItem {
  inventoryId: string;
  name: string;
  description: string;
  location: string;
  color: string;
  quantity: number;
  picked: boolean;
  pickedBy?: string;
  pickedAt?: string;
}

export interface DispatchChecklist {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  items: DispatchChecklistItem[];
  status: 'Active' | 'Returned';
  createdBy: string;
  createdAt: string;
  returnedBy?: string;
  returnedAt?: string;
}
