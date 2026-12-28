import React, { useState, useEffect, useMemo } from 'react';
import { Routes, Route, Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { jsPDF } from 'jspdf';
import { DASHBOARD_NAV } from '../constants';
import { GlassCard, GoldButton, Badge, LuxuryHeading, LuxurySelect } from '../components/UI';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, Legend 
} from 'recharts';
import { Quotation, QuotationLineItem, Invoice, EventItem, PaymentItem, User, Client } from '../types';
import { generateEventIdeas } from '../services/geminiService';
import { ClientsView } from '../components/ClientsView';
import { ClientModal } from '../components/ClientModal';
import { CreateClient } from '../components/CreateClient';
import { StaffPortal } from '../components/StaffPortal';
import { SettingsView } from '../components/SettingsView';
import { LandingQuotesView } from '../components/LandingQuotesView';
import { InvoicePDFPreviewModal } from '../components/InvoicePDFPreviewModal';
import { EventDetailModal } from '../components/EventDetailModal';
import { ThemeToggle } from '../components/ThemeToggle';
import { MaterialIcon } from '../components/MaterialIcon';
import logoImg from '../img/LOGO.png';
import { 
  getClients, 
  getQuotations, 
  saveQuotation, 
  deleteQuotation,
  getEvents, 
  saveEvent, 
  getInvoices, 
  saveInvoice,
  getPayments, 
  savePayment,
  getDashboardSummary, 
  downloadSQLDump, 
  exportDatabaseJSON, 
  resetToSeedData, 
  getLandingConfig,
  addActivityLog,
  DB_CHANGE_EVENT 
} from '../services/database';

// --- HELPERS ---
const formatCurrency = (amount: number) => 
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount);

const SafeIcon = ({ name, size = 20, className = "" }: { name: string, size?: number, className?: string }) => {
  return <MaterialIcon name={name} size={size} className={className} />;
};

const loadLogoDataUrl = (): Promise<string | null> =>
  new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 128;
        canvas.height = img.height || 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = logoImg;
    } catch {
      resolve(null);
    }
  });

const generateQuotationPDF = async (data: Quotation | Invoice) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const isInvoice = 'invoiceNumber' in data;
  const folio = isInvoice ? (data as Invoice).invoiceNumber : data.id;
  const landingConfig = getLandingConfig();

  // Fondo papel claro
  doc.setFillColor(244, 245, 247);
  doc.rect(0, 0, 210, 297, 'F');

  // Cabecera superior 3B Navy con franja degradada sutil
  doc.setFillColor(5, 8, 15);
  doc.rect(0, 0, 210, 92, 'F');
  doc.setFillColor(16, 27, 51);
  doc.rect(95, 0, 115, 92, 'F');
  // Línea dorada inferior de cabecera
  doc.setFillColor(197, 160, 89);
  doc.rect(0, 91, 210, 1.2, 'F');

  // Logo 3B en esquina superior izquierda
  const logoData = await loadLogoDataUrl();
  if (logoData) {
    doc.addImage(logoData, 'PNG', 18, 14, 14, 14);
  } else {
    doc.setFillColor(197, 160, 89);
    doc.roundedRect(18, 14, 14, 14, 3, 3, 'F');
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('3B DECORACIONES', 36, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(197, 160, 89);
  doc.text('DISEÑO DE EVENTOS', 36, 25);

  // Título grande FACTURA / COTIZACIÓN
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text(isInvoice ? 'FACTURA' : 'COTIZACIÓN', 18, 50);

  doc.setFontSize(10);
  doc.setTextColor(197, 160, 89);
  doc.text(`#${folio}`, 18, 57);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(215, 220, 230);
  doc.text(`${data.clientName}, ${data.createdAt}`, 18, 72);

  // Columna derecha cabecera
  const rx = 128;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(197, 160, 89);
  doc.text('Fecha de Emisión', rx, 17);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(235, 238, 245);
  doc.text(data.createdAt || '', rx, 22);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(197, 160, 89);
  doc.text(isInvoice ? 'Número de Factura' : 'Número de Cotización', rx, 30);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(235, 238, 245);
  doc.text(folio, rx, 35);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(197, 160, 89);
  doc.text(isInvoice ? 'FACTURAR A:' : 'DIRIGIDO A:', rx, 44);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(data.clientName, rx, 49);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(220, 225, 235);
  doc.text(data.clientEmail || '', rx, 54);
  if (data.clientPhone) doc.text(data.clientPhone, rx, 59);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(235, 238, 245);
  doc.text('Total a Pagar:', rx, 72);
  doc.setTextColor(197, 160, 89);
  doc.text(formatCurrency(data.total), rx + 24, 72);

  // Hoja blanca redondeada superpuesta
  doc.setFillColor(244, 245, 247);
  doc.roundedRect(12, 80, 186, 205, 5, 5, 'F');

  // Cabecera de tabla en píldora
  doc.setFillColor(226, 229, 235);
  doc.roundedRect(18, 88, 174, 11, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('NO.', 23, 95);
  doc.text('Descripción del Servicio', 40, 95);
  doc.text('Precio', 135, 95, { align: 'right' });
  doc.text('Cant.', 156, 95, { align: 'center' });
  doc.text('Total', 186, 95, { align: 'right' });

  // Filas alternadas
  let y = 106;
  data.items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(232, 234, 240);
      doc.roundedRect(18, y - 5.5, 174, 14, 3, 3, 'F');
    }
    const rowNum = `${String(idx + 1).padStart(2, '0')}.`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(rowNum, 23, y);

    doc.setTextColor(15, 23, 42);
    doc.text(item.description.slice(0, 44), 40, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(`${data.eventType}${data.eventDate ? ` • ${data.eventDate}` : ''}`, 40, y + 4.5);

    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(formatCurrency(item.unitPrice), 135, y + 1.5, { align: 'right' });
    doc.text(String(item.quantity), 156, y + 1.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrency(item.quantity * item.unitPrice), 186, y + 1.5, { align: 'right' });
    y += 16;
  });

  // Sección inferior (2 columnas)
  const fy = Math.max(y + 10, 208);

  // Columna izquierda
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Gracias por su preferencia', 20, fy);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tel: ${landingConfig.phoneNumber}   |   ${landingConfig.contactEmail}`, 20, fy + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('MÉTODO DE PAGO', 20, fy + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text('Transferencia Bancaria / Pago Móvil / Efectivo', 20, fy + 23);
  doc.text('3B Decoraciones C.A. • Cuenta Corriente', 20, fy + 27.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TÉRMINOS Y CONDICIONES', 20, fy + 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Reserva garantizada con 50% de anticipo.', 20, fy + 43);
  doc.text('Saldo restante 72 horas antes del montaje del evento.', 20, fy + 47.5);

  // Columna derecha: Subtotal, Impuestos, Píldora Dorada Total, Firma
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Sub total', 120, fy);
  doc.text(':', 148, fy);
  doc.text(formatCurrency(data.total), 186, fy, { align: 'right' });

  doc.text('Impuestos', 120, fy + 7);
  doc.text(':', 148, fy + 7);
  doc.text('$0', 186, fy + 7, { align: 'right' });

  // Píldora Total 3B Navy -> Gold
  doc.setFillColor(10, 17, 34);
  doc.roundedRect(114, fy + 14, 76, 11, 3, 3, 'F');
  doc.setFillColor(197, 160, 89);
  doc.roundedRect(142, fy + 14, 48, 11, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('Total', 122, fy + 21);
  doc.text(':', 148, fy + 21);
  doc.setTextColor(5, 8, 15);
  doc.text(formatCurrency(data.total), 186, fy + 21, { align: 'right' });

  // Firma
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('3B Decoraciones', 152, fy + 38, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Dirección General', 152, fy + 42.5, { align: 'center' });
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(134, fy + 50, 170, fy + 50);

  doc.save(`${isInvoice ? 'Factura' : 'Cotizacion'}_${folio}.pdf`);
};

// --- CALENDAR COMPONENT ---

const MasterCalendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState<EventItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [modalEvent, setModalEvent] = useState<EventItem | null>(null);

  const loadData = () => {
    setEvents(getEvents());
    setPayments(getPayments());
  };

  useEffect(() => {
    loadData();
    window.addEventListener(DB_CHANGE_EVENT, loadData);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadData);
  }, []);

  const handleUpdateCalendarEventStatus = (id: string, newStatus: EventItem['status']) => {
    const target = events.find(e => e.id === id);
    if (target) {
      const updated = { ...target, status: newStatus };
      saveEvent(updated);
      setModalEvent(updated);
      loadData();
    }
  };

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const monthName = currentDate.toLocaleString('es-ES', { month: 'long' });
  const year = currentDate.getFullYear();

  const calendarDays = useMemo(() => {
    const totalDays = daysInMonth(currentDate.getFullYear(), currentDate.getMonth());
    const startOffset = firstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth());
    const days = [];
    for (let i = 0; i < startOffset; i++) days.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = events.filter(e => e.date === dateStr);
      const dayPayments = payments.filter(p => p.date === dateStr);
      days.push({ day: d, date: dateStr, events: dayEvents, payments: dayPayments, fullDate: new Date(currentDate.getFullYear(), currentDate.getMonth(), d) });
    }
    return days;
  }, [currentDate, events, payments]);

  const selectedDayItems = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const dayEvents = events.filter(e => e.date === dateStr);
    const dayPayments = payments.filter(p => p.date === dateStr);
    return { events: dayEvents, payments: dayPayments };
  }, [selectedDate, events, payments]);

  return (
    <div className="animate-fade-in-up space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <LuxuryHeading className="!text-3xl capitalize">{monthName} {year}</LuxuryHeading>
          <p className="text-slate-500 text-sm mt-1">Calendario Maestro de Operaciones</p>
        </div>
        <div className="flex gap-2">
          <button onClick={prevMonth} className="p-2 liquid-glass rounded-xl hover:text-gold transition-soft"><Icons.ChevronLeft size={24} /></button>
          <button onClick={() => setCurrentDate(new Date())} className="px-4 liquid-glass rounded-xl text-xs font-bold uppercase tracking-widest hover:text-gold transition-soft">Hoy</button>
          <button onClick={nextMonth} className="p-2 liquid-glass rounded-xl hover:text-gold transition-soft"><Icons.ChevronRight size={24} /></button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <GlassCard className="!p-0 overflow-hidden border-gold/[0.08]">
            <div className="grid grid-cols-7 border-b border-gold/[0.08] bg-white/5">
              {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
                <div key={d} className="py-4 text-center text-[10px] uppercase font-bold tracking-widest text-slate-500">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {calendarDays.map((dayObj, idx) => {
                if (!dayObj) return <div key={`empty-${idx}`} className="h-24 md:h-32 border-b border-r border-gold/[0.08] opacity-20" />;
                const isToday = new Date().toDateString() === dayObj.fullDate.toDateString();
                const isSelected = selectedDate.toDateString() === dayObj.fullDate.toDateString();
                return (
                  <div key={dayObj.date} onClick={() => setSelectedDate(dayObj.fullDate)} className={`h-24 md:h-32 border-b border-r border-gold/[0.08] p-2 cursor-pointer transition-soft relative group overflow-hidden ${isSelected ? 'bg-gold/5' : 'hover:bg-white/5'}`}>
                    <div className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-lg transition-soft ${isToday ? 'bg-gold text-black shadow-lg shadow-gold/20' : isSelected ? 'text-gold' : 'text-slate-400'}`}>{dayObj.day}</div>
                    <div className="mt-2 space-y-1">
                      {dayObj.events.slice(0, 2).map(e => (
                        <div key={e.id} className="text-[10px] p-1 rounded bg-gold/20 text-gold truncate border border-gold/30">
                          {e.title}
                        </div>
                      ))}
                      {dayObj.payments.slice(0, 1).map(p => (
                        <div key={p.id} className="text-[10px] p-1 rounded bg-red-500/10 text-red-400 truncate border border-red-500/20">
                          {p.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
        <div className="lg:col-span-1 space-y-4">
          <GlassCard>
            <h4 className="text-sm font-bold uppercase tracking-wider text-gold mb-3 flex items-center gap-2">
              <Icons.Calendar size={16} />
              <span>{selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            </h4>
            <div className="space-y-3">
              {selectedDayItems.events.length === 0 && selectedDayItems.payments.length === 0 ? (
                <p className="text-xs text-slate-500">Sin actividades agendadas para este día.</p>
              ) : (
                <>
                  {selectedDayItems.events.map(e => (
                    <div key={e.id} className="p-3.5 rounded-2xl bg-gold/10 border border-gold/25 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase font-bold text-gold">{e.status}</span>
                        <span className="text-[10px] text-slate-400">{e.guestCount} inv.</span>
                      </div>
                      <h5 className="font-bold text-white text-sm leading-snug">{e.title}</h5>
                      <p className="text-xs text-slate-300">{e.clientName} • {formatCurrency(e.budget)}</p>
                      {e.location && (
                        <p className="text-[11px] text-slate-400 truncate">{e.location}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalEvent(e)}
                        className="w-full mt-1 py-2 px-3 rounded-xl bg-gold text-black hover:bg-[#D4AF37] text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-gold/20"
                      >
                        <MaterialIcon name="visibility" size={14} />
                        <span>Ver toda la información</span>
                      </button>
                    </div>
                  ))}
                  {selectedDayItems.payments.map(p => (
                    <div key={p.id} className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <span className="text-[10px] uppercase font-bold text-red-400">{p.type}</span>
                      <h5 className="font-bold text-white text-sm">{p.title}</h5>
                      <p className="text-xs text-slate-400">{formatCurrency(p.amount)}</p>
                    </div>
                  ))}
                </>
              )}
            </div>
          </GlassCard>
        </div>
      </div>

      <EventDetailModal
        event={modalEvent}
        onClose={() => setModalEvent(null)}
        onUpdateStatus={handleUpdateCalendarEventStatus}
      />
    </div>
  );
};

// --- EVENTS LISTING & MODAL ---

const EventsList: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filter, setFilter] = useState<'All' | 'Confirmed' | 'Pending'>('All');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = () => {
    setEvents(getEvents());
  };

  useEffect(() => {
    loadEvents();
    window.addEventListener(DB_CHANGE_EVENT, loadEvents);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadEvents);
  }, []);

  const handleUpdateStatus = (id: string, newStatus: EventItem['status']) => {
    const existing = events.find(e => e.id === id);
    if (existing) {
      const updated = { ...existing, status: newStatus };
      saveEvent(updated);
      loadEvents();
      setSelectedEvent(updated);
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'All') return events;
    return events.filter(e => e.status === filter);
  }, [events, filter]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <LuxuryHeading className="!text-3xl">Gestión de Eventos</LuxuryHeading>
          <p className="text-slate-500 text-sm mt-1">Supervisión logística de cada celebración</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-white/5 p-1 rounded-xl border border-gold/10">
            {['All', 'Confirmed', 'Pending'].map(f => (
              <button key={f} onClick={() => setFilter(f as any)} className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-soft ${filter === f ? 'bg-gold text-black shadow-lg shadow-gold/20' : 'text-slate-400 hover:text-white'}`}>{f === 'All' ? 'Todos' : (f === 'Confirmed' ? 'Confirmados' : 'Pendientes')}</button>
            ))}
          </div>
          <GoldButton onClick={() => navigate('/dashboard/events/new')} className="flex items-center gap-2"><Icons.Plus size={18} /> Planificar</GoldButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((event) => (
          <div key={event.id} className="animate-smooth-scale">
            <GlassCard className="group flex flex-col h-full border-gold/[0.08] hover:border-gold/20 cursor-pointer" onClick={() => setSelectedEvent(event)}>
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-gold/10 rounded-2xl flex items-center justify-center text-gold group-hover:bg-gold group-hover:text-black transition-soft"><Icons.Sparkles size={24} /></div>
                <Badge status={event.status} />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-1 truncate">{event.title}</h3>
                <p className="text-slate-400 text-sm mb-4">{event.clientName}</p>
                <div className="space-y-2 text-xs text-slate-500 border-t border-gold/[0.08] pt-4">
                  <div className="flex items-center gap-2"><Icons.Calendar size={14} className="text-gold" /><span>{event.date}</span></div>
                  <div className="flex items-center gap-2"><Icons.MapPin size={14} className="text-gold" /> <span className="truncate">{event.location}</span></div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-gold/[0.08] flex justify-between items-center">
                <div className="text-sm font-bold text-gold">{formatCurrency(event.budget)}</div>
                <span className="text-xs text-slate-400">{event.guestCount} invitados</span>
              </div>
            </GlassCard>
          </div>
        ))}
      </div>

      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
};

// --- CREATE EVENT ---

const CreateEvent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isEditing = !!id;
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<Partial<EventItem>>({ status: 'Pending', assignedTeam: ['Elena Rostova'], guestCount: 100, budget: 150000, theme: 'Boda', title: '', clientName: '', clientEmail: '', location: '', date: '', notes: '' });

  useEffect(() => {
    setClients(getClients());
    if (isEditing) {
      const existing = getEvents().find((e: EventItem) => e.id === id);
      if (existing) setForm(existing);
    } else {
      const preselectedClient = (location.state as any)?.client as Client | undefined;
      if (preselectedClient) {
        setForm(prev => ({
          ...prev,
          clientId: preselectedClient.id,
          clientName: preselectedClient.name,
          clientEmail: preselectedClient.email,
          clientPhone: preselectedClient.phone,
          theme: preselectedClient.eventInterest || prev.theme,
          title: `${preselectedClient.eventInterest || 'Celebración'} - ${preselectedClient.name}`
        }));
      }
    }
  }, [id, isEditing, location.state]);

  const handleSelectClient = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = clients.find(c => c.id === e.target.value);
    if (selected) {
      setForm(prev => ({
        ...prev,
        clientId: selected.id,
        clientName: selected.name,
        clientEmail: selected.email,
        clientPhone: selected.phone,
        theme: selected.eventInterest || prev.theme,
        title: `${selected.eventInterest || 'Celebración'} - ${selected.name}`,
        budget: selected.budgetEstimate || prev.budget
      }));
    }
  };

  const handleAISuggest = async () => {
    if (!form.theme) { alert("Por favor ingresa un tema base para generar ideas."); return; }
    setLoadingAI(true);
    const ideas = await generateEventIdeas(form.theme);
    if (ideas) setAiSuggestions(ideas);
    setLoadingAI(false);
  };

  const handleSave = () => {
    if (!form.title || !form.date || !form.clientName) { alert("Completa los campos obligatorios."); return; }
    const eventData: EventItem = {
      id: isEditing ? id! : `EV-${Date.now().toString().slice(-4)}`,
      title: form.title!,
      clientId: form.clientId,
      clientName: form.clientName!,
      clientEmail: form.clientEmail || '',
      clientPhone: form.clientPhone || '',
      date: form.date!,
      location: form.location || 'Salón Principal',
      theme: form.theme || 'Boda',
      guestCount: form.guestCount || 100,
      budget: form.budget || 0,
      status: form.status || 'Pending',
      notes: form.notes || '',
      assignedTeam: form.assignedTeam || ['Elena Rostova', 'Marcos Silva']
    };
    saveEvent(eventData);
    alert(isEditing ? "Evento actualizado exitosamente." : "Evento planificado y guardado en la base de datos.");
    navigate('/dashboard/events');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-4 mb-2">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-full text-slate-400 transition-soft"><Icons.ArrowLeft size={20} /></button>
        <LuxuryHeading className="!text-2xl">{isEditing ? `Editar Evento ${id}` : 'Planificar Nuevo Evento'}</LuxuryHeading>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <GlassCard className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-widest text-gold border-b border-gold/10 pb-2">Información del Evento</h3>
            
            {/* Selector de Cliente Registrado */}
            <div className="space-y-1">
              <label className="text-[10px] text-gold uppercase font-bold flex items-center gap-1.5">
                <Icons.Users size={12} />
                <span>Seleccionar Cliente de la Base de Datos</span>
              </label>
              <LuxurySelect
                value={form.clientId || ''}
                onChange={(val) =>
                  handleSelectClient({ target: { value: val } } as React.ChangeEvent<HTMLSelectElement>)
                }
                icon="Users"
                placeholder="-- Selecciona un cliente registrado (autocompleta datos) --"
                options={[
                  { value: '', label: '-- Selecciona un cliente registrado (autocompleta datos) --' },
                  ...clients.map((c) => ({
                    value: c.id,
                    label: `${c.name}${c.company ? ` (${c.company})` : ''} - ${c.eventInterest}`
                  }))
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Título del Evento *</label>
                <input type="text" value={form.title || ''} onChange={e => setForm({...form, title: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" placeholder="Ej. Boda Real Valeria & Alejandro" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Nombre del Cliente *</label>
                <input type="text" value={form.clientName || ''} onChange={e => setForm({...form, clientName: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" placeholder="Nombre completo" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Email del Cliente</label>
                <input type="email" value={form.clientEmail || ''} onChange={e => setForm({...form, clientEmail: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" placeholder="email@ejemplo.com" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Ubicación / Salón</label>
                <input type="text" value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" placeholder="Hacienda, Salón, etc." />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Fecha del Evento *</label>
                <input type="date" value={form.date || ''} onChange={e => setForm({...form, date: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Cantidad de Invitados</label>
                <input type="number" value={form.guestCount || 0} onChange={e => setForm({...form, guestCount: parseInt(e.target.value) || 0})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Presupuesto ($ MXN)</label>
                <input type="number" value={form.budget || 0} onChange={e => setForm({...form, budget: parseFloat(e.target.value) || 0})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft text-gold font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold">Temática</label>
                <input type="text" value={form.theme || ''} onChange={e => setForm({...form, theme: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-2.5 text-sm focus:border-gold outline-none transition-soft" placeholder="Ej. Imperial Blanco & Oro" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 uppercase font-bold">Notas de Montaje</label>
              <textarea rows={3} value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} className="w-full bg-white/5 border border-gold/10 rounded-xl p-3 text-sm focus:border-gold outline-none transition-soft resize-none" placeholder="Requerimientos florales, candelabros, pista de baile..." />
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <button onClick={() => navigate('/dashboard/events')} className="px-5 py-2.5 rounded-xl border border-gold/10 text-xs font-semibold uppercase text-slate-400 hover:text-white">Cancelar</button>
              <GoldButton onClick={handleSave} className="px-7 py-2.5 text-xs font-semibold uppercase">Guardar Evento</GoldButton>
            </div>
          </GlassCard>
        </div>

        {/* Asistente IA */}
        <div className="space-y-6">
          <GlassCard className="border-gold/30">
            <div className="flex items-center gap-2 mb-3">
              <Icons.Sparkles size={18} className="text-gold" />
              <h4 className="font-bold text-sm text-gold">Inspiración de Diseño con IA</h4>
            </div>
            <p className="text-xs text-slate-400 mb-4">Genera conceptos de decoración basados en el tema de tu evento.</p>
            <GoldButton onClick={handleAISuggest} disabled={loadingAI} className="w-full text-xs py-2.5 flex items-center justify-center gap-2">
              <Icons.Wand2 size={14} />
              <span>{loadingAI ? 'Generando ideas...' : 'Sugerir Conceptos'}</span>
            </GoldButton>
            {aiSuggestions.length > 0 && (
              <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
                {aiSuggestions.map((idea, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-white/5 border border-gold/10 text-xs">
                    <p className="font-bold text-gold">{idea.title || `Concepto #${idx + 1}`}</p>
                    <p className="text-slate-300 mt-1">{idea.description || idea}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

// --- QUOTATIONS VIEW ---

const QuotationsView: React.FC = () => {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [previewPdfQuote, setPreviewPdfQuote] = useState<Quotation | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const loadQuotations = () => {
    setQuotations(getQuotations());
  };

  useEffect(() => { 
    loadQuotations(); 
    window.addEventListener(DB_CHANGE_EVENT, loadQuotations);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadQuotations);
  }, []);

  const filteredQuotations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return quotations;
    return quotations.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.clientName.toLowerCase().includes(q) ||
        item.clientEmail.toLowerCase().includes(q) ||
        item.eventType.toLowerCase().includes(q)
    );
  }, [quotations, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredQuotations.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedQuotations = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredQuotations.slice(start, start + pageSize);
  }, [filteredQuotations, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, pageSize]);

  const handleApprove = (quote: Quotation) => {
    const updated = { ...quote, status: 'Approved' as const };
    saveQuotation(updated);
    addActivityLog('Cotizaciones', 'Cotización Aprobada', `${quote.id} (${quote.clientName}) fue aprobada y enviada a Facturación.`, 'success');
    loadQuotations();
    setSelectedQuote(updated);
  };

  const handleDisapprove = (quote: Quotation) => {
    const updated = { ...quote, status: 'Sent' as const };
    saveQuotation(updated);
    addActivityLog('Cotizaciones', 'Cotización Desaprobada', `${quote.id} (${quote.clientName}) volvió a estado Enviada.`, 'warning');
    loadQuotations();
    if (selectedQuote?.id === quote.id) setSelectedQuote(updated);
  };

  const handleDeleteQuote = (quote: Quotation) => {
    if (window.confirm(`¿Eliminar la cotización ${quote.id} de ${quote.clientName}?`)) {
      deleteQuotation(quote.id);
      addActivityLog('Cotizaciones', 'Cotización Eliminada', `Se eliminó la cotización ${quote.id} (${quote.clientName}).`, 'danger');
      if (selectedQuote?.id === quote.id) setSelectedQuote(null);
      loadQuotations();
    }
  };

  const handleSendToClient = (quote: Quotation) => {
    const message = `Hola ${quote.clientName}, te enviamos tu cotización ${quote.id} de 3B Decoraciones para "${quote.eventType}" por un total de ${formatCurrency(quote.total)}.`;
    if (quote.clientPhone) {
      const digits = quote.clientPhone.replace(/[^\d]/g, '');
      window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, '_blank');
    } else if (quote.clientEmail) {
      window.location.href = `mailto:${quote.clientEmail}?subject=${encodeURIComponent(`Cotización ${quote.id} - 3B Decoraciones`)}&body=${encodeURIComponent(message)}`;
    } else {
      alert('Este cliente no tiene teléfono ni correo registrado.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <LuxuryHeading className="!text-3xl">Gestión de Cotizaciones</LuxuryHeading>
          <p className="text-slate-500 text-sm mt-1">Propuestas comerciales y presupuestos de decoración</p>
        </div>
        <GoldButton onClick={() => navigate('/dashboard/quotations/new')} className="flex items-center gap-2">
          <Icons.Plus size={18} /> Nueva Cotización
        </GoldButton>
      </div>

      {/* Barra de búsqueda y selector de cantidad por página */}
      <GlassCard className="!p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <MaterialIcon name="Search" size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar cotización por folio, cliente, correo o evento..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-xs outline-none"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Mostrar:</span>
          <div className="w-28">
            <LuxurySelect
              value={String(pageSize)}
              onChange={(val) => setPageSize(Number(val))}
              className="!py-2 text-xs"
              options={[
                { value: '5', label: '5 filas' },
                { value: '10', label: '10 filas' },
                { value: '15', label: '15 filas' },
                { value: '20', label: '20 filas' },
                { value: '50', label: '50 filas' }
              ]}
            />
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gold/10 text-slate-500 text-xs uppercase tracking-widest">
                  <th className="pb-4 font-medium">Folio</th>
                  <th className="pb-4 font-medium">Cliente</th>
                  <th className="pb-4 font-medium">Evento</th>
                  <th className="pb-4 font-medium text-right">Monto</th>
                  <th className="pb-4 font-medium text-center">Estado</th>
                  <th className="pb-4 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginatedQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                      No se encontraron cotizaciones con ese criterio.
                    </td>
                  </tr>
                ) : (
                  paginatedQuotations.map((q) => (
                    <tr
                      key={q.id}
                      onClick={() => setSelectedQuote(q)}
                      className={`group cursor-pointer hover:bg-white/5 transition-soft ${selectedQuote?.id === q.id ? 'bg-white/5' : ''}`}
                    >
                      <td className="py-4 font-bold text-gold text-sm">{q.id}</td>
                      <td className="py-4">
                        <div className="font-semibold text-white">{q.clientName}</div>
                        <div className="text-[10px] text-slate-500">{q.clientEmail}</div>
                      </td>
                      <td className="py-4 text-slate-400 text-xs">
                        <div className="font-medium text-slate-300">{q.eventType}</div>
                        <div>{q.eventDate || 'Por definir'}</div>
                      </td>
                      <td className="py-4 text-right font-bold text-sm text-gold">{formatCurrency(q.total)}</td>
                      <td className="py-4 text-center"><Badge status={q.status} /></td>
                      <td className="py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setSelectedQuote(q)} title="Ver detalle" className="p-1.5 hover:bg-gold/20 text-gold rounded-lg transition-soft">
                            <MaterialIcon name="visibility" size={16} />
                          </button>
                          <button onClick={() => navigate(`/dashboard/quotations/edit/${q.id}`)} title="Editar" className="p-1.5 hover:bg-white/10 text-slate-400 rounded-lg transition-soft">
                            <MaterialIcon name="edit" size={16} />
                          </button>
                          {q.status !== 'Approved' ? (
                            <button onClick={() => handleApprove(q)} title="Aprobar cotización" className="p-1.5 hover:bg-green-500/20 text-green-400 rounded-lg transition-soft">
                              <MaterialIcon name="check_circle" size={16} />
                            </button>
                          ) : (
                            <button onClick={() => handleDisapprove(q)} title="Desaprobar cotización" className="p-1.5 hover:bg-amber-500/20 text-amber-400 rounded-lg transition-soft">
                              <MaterialIcon name="unpublished" size={16} />
                            </button>
                          )}
                          <button onClick={() => handleDeleteQuote(q)} title="Eliminar cotización" className="p-1.5 hover:bg-red-500/20 text-red-400 rounded-lg transition-soft">
                            <MaterialIcon name="delete" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Controles de paginación */}
            {filteredQuotations.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gold/10 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Mostrando {paginatedQuotations.length} de {filteredQuotations.length} cotizaciones
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-gold/20 disabled:opacity-40 hover:bg-gold/10 text-gold transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="font-mono text-white">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-gold/20 disabled:opacity-40 hover:bg-gold/10 text-gold transition-colors"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Panel lateral detalle de cotización */}
        <div className="lg:col-span-1">
          {selectedQuote ? (
            <div className="animate-fade-in-up">
              <GlassCard className="sticky top-4 border-gold/30 shadow-2xl space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold luxury-font text-gold">{selectedQuote.id}</h3>
                    <p className="text-xs text-slate-400 uppercase tracking-widest">{selectedQuote.eventType}</p>
                  </div>
                  <button onClick={() => setSelectedQuote(null)} className="p-2 hover:bg-white/5 rounded-lg text-slate-400 transition-soft">
                    <MaterialIcon name="close" size={20} />
                  </button>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="p-3 bg-white/5 rounded-xl border border-gold/[0.08]">
                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Cliente</p>
                    <p className="font-semibold text-white">{selectedQuote.clientName}</p>
                    <p className="text-slate-400 text-xs">{selectedQuote.clientEmail}</p>
                    {selectedQuote.clientPhone && (
                      <p className="text-slate-400 text-xs mt-0.5">{selectedQuote.clientPhone}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Conceptos ({selectedQuote.items.length})</p>
                    {selectedQuote.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-xs py-1 border-b border-gold/[0.08]">
                        <span className="text-slate-300 truncate max-w-[180px]">{it.quantity}x {it.description}</span>
                        <span className="text-gold font-mono">{formatCurrency(it.quantity * it.unitPrice)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 flex flex-col items-end gap-1">
                    <div className="text-[10px] text-slate-500 uppercase">Total Estimado</div>
                    <div className="text-2xl font-bold text-gold">{formatCurrency(selectedQuote.total)}</div>
                  </div>
                  <div className="pt-4 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <GoldButton variant="outline" onClick={() => setPreviewPdfQuote(selectedQuote)} className="text-xs !py-2.5 flex items-center justify-center gap-1.5">
                        <MaterialIcon name="visibility" size={14} />
                        <span>Ver PDF</span>
                      </GoldButton>
                      <GoldButton variant="outline" onClick={() => setPreviewPdfQuote(selectedQuote)} className="text-xs !py-2.5 flex items-center justify-center gap-1.5">
                        <MaterialIcon name="cloud_download" size={14} />
                        <span>Descargar</span>
                      </GoldButton>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendToClient(selectedQuote)}
                      className="w-full py-2.5 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
                    >
                      <MaterialIcon name="send" size={15} />
                      <span>Enviar al Cliente</span>
                    </button>
                    {selectedQuote.status !== 'Approved' ? (
                      <GoldButton onClick={() => handleApprove(selectedQuote)} className="w-full text-xs !py-2.5">
                        Aprobar Cotización
                      </GoldButton>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDisapprove(selectedQuote)}
                        className="w-full py-2.5 px-4 rounded-full border border-amber-400/40 text-amber-300 hover:bg-amber-500/10 text-xs font-bold uppercase tracking-wider transition-all"
                      >
                        Desaprobar Cotización
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
          ) : ( 
            <div className="h-64 flex flex-col items-center justify-center text-center opacity-25 border-2 border-dashed border-gold/10 rounded-2xl animate-smooth-scale">
              <MaterialIcon name="description" size={48} className="mb-4" />
              <p className="text-sm px-10">Selecciona una cotización para ver los conceptos, PDF y envío</p>
            </div> 
          )}
        </div>
      </div>

      <InvoicePDFPreviewModal
        data={previewPdfQuote}
        onClose={() => setPreviewPdfQuote(null)}
      />
    </div>
  );
};

// --- CREATE QUOTATION (CON SELECTOR DE CLIENTE Y BOTÓN + NUEVO CLIENTE) ---

const CreateQuotation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isEditing = !!id;

  // Clientes para selector
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);

  // Campos de cotización
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventType, setEventType] = useState('Boda');
  const [items, setItems] = useState<QuotationLineItem[]>([
    { id: Math.random().toString(), description: 'Diseño Conceptual & Ambientación Nupcial', quantity: 1, unitPrice: 45000 }
  ]);

  const loadClients = () => {
    setClients(getClients());
  };

  useEffect(() => {
    loadClients();
    const preselectedClient = (location.state as any)?.client as Client | undefined;
    if (!isEditing && preselectedClient) {
      setSelectedClientId(preselectedClient.id);
      setClientName(preselectedClient.name);
      setClientEmail(preselectedClient.email);
      setClientPhone(preselectedClient.phone);
      if (preselectedClient.eventInterest) setEventType(preselectedClient.eventInterest);
    }
    window.addEventListener(DB_CHANGE_EVENT, loadClients);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadClients);
  }, [isEditing, location.state]);

  useEffect(() => {
    if (isEditing) {
      const existing = getQuotations().find((q: Quotation) => q.id === id);
      if (existing) {
        setClientName(existing.clientName);
        setClientEmail(existing.clientEmail);
        setClientPhone(existing.clientPhone || '');
        setEventDate(existing.eventDate);
        setEventType(existing.eventType);
        setItems(existing.items);
        if (existing.clientId) setSelectedClientId(existing.clientId);
      }
    }
  }, [id, isEditing]);

  // Manejar selección de cliente existente
  const handleSelectClient = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cid = e.target.value;
    setSelectedClientId(cid);
    const client = clients.find(c => c.id === cid);
    if (client) {
      setClientName(client.name);
      setClientEmail(client.email);
      setClientPhone(client.phone);
      if (client.eventInterest) setEventType(client.eventInterest);
    }
  };

  // Manejar cuando se crea un cliente nuevo en el modal
  const handleClientSavedFromModal = (newClient: Client) => {
    loadClients();
    setSelectedClientId(newClient.id);
    setClientName(newClient.name);
    setClientEmail(newClient.email);
    setClientPhone(newClient.phone);
    if (newClient.eventInterest) setEventType(newClient.eventInterest);
  };

  const subtotal = useMemo(() => items.reduce((acc, curr) => acc + (curr.quantity * curr.unitPrice), 0), [items]);
  const total = subtotal * 1.16;

  const addItem = () => setItems([...items, { id: Math.random().toString(), description: '', quantity: 1, unitPrice: 0 }]);
  const removeItem = (itemId: string) => setItems(items.filter(item => item.id !== itemId));
  const updateItem = (itemId: string, field: keyof QuotationLineItem, value: any) => 
    setItems(items.map(item => item.id === itemId ? { ...item, [field]: value } : item));

  const handleSave = () => {
    if (!clientName || !clientEmail) {
      alert("Por favor completa los datos del cliente.");
      return;
    }
    if (items.some(item => !item.description)) {
      alert("Todos los conceptos deben tener una descripción.");
      return;
    }

    const quoteData: Quotation = {
      id: isEditing ? id! : `QT-${Date.now().toString().slice(-4)}`,
      clientId: selectedClientId || undefined,
      clientName,
      clientEmail,
      clientPhone,
      eventDate,
      eventType,
      items,
      total,
      status: isEditing ? 'Draft' : 'Sent',
      createdAt: new Date().toISOString().split('T')[0]
    };

    saveQuotation(quoteData);
    generateQuotationPDF(quoteData);
    navigate('/dashboard/quotations');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-4 mb-2">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-full text-slate-400 transition-soft">
          <Icons.ArrowLeft size={20} />
        </button>
        <LuxuryHeading className="!text-2xl">{isEditing ? `Editar Cotización ${id}` : 'Nueva Cotización'}</LuxuryHeading>
      </div>

      <GlassCard className="space-y-8">
        {/* SECCIÓN SELECTOR DE CLIENTE REGISTRADO O AGREGAR NUEVO CLIENTE */}
        <div className="p-5 rounded-2xl bg-gold/5 border border-gold/25 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex-1 space-y-1.5">
              <label className="text-xs uppercase tracking-widest font-bold text-gold flex items-center gap-1.5">
                <Icons.Users size={15} />
                <span>Seleccionar Cliente Registrado</span>
              </label>
              <LuxurySelect
                value={selectedClientId}
                onChange={(val) =>
                  handleSelectClient({ target: { value: val } } as React.ChangeEvent<HTMLSelectElement>)
                }
                icon="Users"
                className="!py-3 text-sm"
                placeholder="-- Elige un cliente ya registrado en la base de datos --"
                options={[
                  { value: '', label: '-- Elige un cliente ya registrado en la base de datos --' },
                  ...clients.map((c) => ({
                    value: c.id,
                    label: `${c.name}${c.company ? ` (${c.company})` : ''} • ${c.phone}`
                  }))
                ]}
              />
            </div>

            {/* BOTÓN PARA AGREGAR NUEVO CLIENTE AHÍ MISMO */}
            <GoldButton
              type="button"
              variant="outline"
              onClick={() => setIsClientModalOpen(true)}
              className="flex items-center justify-center gap-2 py-3 px-5 text-xs whitespace-nowrap shadow-md hover:bg-gold hover:text-black transition-all"
            >
              <Icons.UserPlus size={16} />
              <span>+ Nuevo Cliente</span>
            </GoldButton>
          </div>
          <p className="text-[11px] text-slate-400 font-light">
            Al seleccionar un cliente registrado se autocompletarán sus datos automáticamente, o presiona <strong>+ Nuevo Cliente</strong> para registrar uno inmediatamente.
          </p>
        </div>

        {/* Datos del Cliente y Evento */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">Nombre del Cliente *</label>
            <input 
              type="text" 
              value={clientName} 
              onChange={(e) => setClientName(e.target.value)} 
              className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-3 focus:border-gold outline-none transition-soft text-white text-sm" 
              placeholder="Nombre completo"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">Correo Electrónico *</label>
            <input 
              type="email" 
              value={clientEmail} 
              onChange={(e) => setClientEmail(e.target.value)} 
              className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-3 focus:border-gold outline-none transition-soft text-white text-sm" 
              placeholder="email@ejemplo.com"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">Teléfono / WhatsApp</label>
            <input 
              type="tel" 
              value={clientPhone} 
              onChange={(e) => setClientPhone(e.target.value)} 
              className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-3 focus:border-gold outline-none transition-soft text-white text-sm" 
              placeholder="+58 412 000 0000"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">Fecha del Evento</label>
            <input 
              type="date" 
              value={eventDate} 
              onChange={(e) => setEventDate(e.target.value)} 
              className="w-full bg-white/5 border border-gold/10 rounded-xl px-4 py-3 focus:border-gold outline-none transition-soft text-white text-sm" 
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">Tipo de Evento</label>
            <LuxurySelect
              value={eventType}
              onChange={(val) => setEventType(val)}
              icon="Sparkles"
              className="!py-3 text-sm"
              options={[
                { value: 'Boda', label: 'Boda de Ensueño' },
                { value: 'XV Años', label: 'Fiesta de XV Años' },
                { value: 'Corporativo', label: 'Evento Corporativo / Gala' },
                { value: 'Aniversario', label: 'Aniversario' },
                { value: 'Graduación', label: 'Graduación' },
                { value: 'Coctel de Bienvenida', label: 'Coctel de Bienvenida' },
                { value: 'Otro', label: 'Otro Concepto' }
              ]}
            />
          </div>
        </div>

        {/* Conceptos y Precios */}
        <div className="space-y-4 pt-6 border-t border-gold/[0.08]">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold uppercase tracking-widest text-gold">Conceptos de Decoración</h3>
            <button 
              onClick={addItem} 
              className="flex items-center gap-1.5 text-xs text-gold hover:text-white transition-soft bg-gold/10 px-3.5 py-1.5 rounded-lg border border-gold/20"
            >
              <Icons.Plus size={14} /> Agregar Item
            </button>
          </div>
          
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-3 items-end bg-white/5 p-4 rounded-xl border border-gold/[0.08] animate-smooth-scale">
                <div className="col-span-12 md:col-span-6 space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Descripción del Concepto</label>
                  <input 
                    type="text" 
                    value={item.description} 
                    onChange={e => updateItem(item.id, 'description', e.target.value)}
                    className="w-full bg-white/5 border border-gold/10 rounded-lg px-3 py-2 text-sm focus:border-gold outline-none transition-soft text-white"
                    placeholder="Ej. Candelabros de cristal y senderos florales"
                  />
                </div>
                <div className="col-span-4 md:col-span-2 space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Cant.</label>
                  <input 
                    type="number" 
                    value={item.quantity} 
                    onChange={e => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                    className="w-full bg-white/5 border border-gold/10 rounded-lg px-3 py-2 text-sm focus:border-gold outline-none transition-soft text-white"
                  />
                </div>
                <div className="col-span-6 md:col-span-3 space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">P. Unitario ($)</label>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gold text-xs">$</span>
                    <input 
                      type="number" 
                      value={item.unitPrice} 
                      onChange={e => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-full bg-white/5 border border-gold/10 rounded-lg pl-5 pr-3 py-2 text-sm focus:border-gold outline-none transition-soft text-white"
                    />
                  </div>
                </div>
                <div className="col-span-2 md:col-span-1 flex justify-center pb-1">
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-soft disabled:opacity-30"
                    disabled={items.length === 1}
                  >
                    <Icons.Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resumen Financiero y Acciones */}
        <div className="pt-8 border-t border-gold/[0.08] flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-1 text-center md:text-left">
            <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Presupuesto Calculado</p>
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400">Subtotal: {formatCurrency(subtotal)}</span>
              <span className="text-slate-400">IVA (16%): {formatCurrency(subtotal * 0.16)}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-4">
            <div className="text-3xl font-bold text-gold">{formatCurrency(total)}</div>
            <div className="flex gap-3">
              <button 
                onClick={() => navigate(-1)} 
                className="px-6 py-2.5 border border-gold/20 rounded-full text-xs font-bold uppercase hover:bg-white/10 transition-soft text-slate-300"
              >
                Cancelar
              </button>
              <GoldButton onClick={handleSave} className="!px-8">
                {isEditing ? 'Actualizar Cotización' : 'Guardar y Generar PDF'}
              </GoldButton>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* MODAL IN-SITU PARA AGREGAR NUEVO CLIENTE */}
      <ClientModal 
        isOpen={isClientModalOpen} 
        onClose={() => setIsClientModalOpen(false)} 
        onClientSaved={handleClientSavedFromModal}
      />
    </div>
  );
};

// --- INVOICES VIEW ---

const InvoicesView: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [previewPdfInvoice, setPreviewPdfInvoice] = useState<Invoice | null>(null);

  // Estado para tasa de cambio en tiempo real (USD -> Bs) y registro de pago
  const [exchangeRate, setExchangeRate] = useState<number>(45.0);
  const [rateLoading, setRateLoading] = useState<boolean>(false);
  const [rateSource, setRateSource] = useState<string>('Tasa referencial');
  const [paymentCurrency, setPaymentCurrency] = useState<'USD' | 'VES'>('USD');
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Pago Móvil');
  const [paymentPlatform, setPaymentPlatform] = useState<string>('Banesco');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paymentSavedMsg, setPaymentSavedMsg] = useState<string | null>(null);

  const fetchLiveRate = async () => {
    setRateLoading(true);
    try {
      const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
      if (res.ok) {
        const json = await res.json();
        const rate = Number(json.promedio || json.venta || json.precio);
        if (rate > 0) {
          setExchangeRate(rate);
          setRateSource('BCV en tiempo real');
        }
      }
    } catch {
      setRateSource('Tasa manual (sin conexión)');
    } finally {
      setRateLoading(false);
    }
  };

  const loadInvoices = () => {
    const existing = getInvoices();
    const approvedQuotes = getQuotations().filter((q) => q.status === 'Approved');
    const missingAsInvoices: Invoice[] = approvedQuotes
      .filter((q) => !existing.some((inv) => inv.id === q.id))
      .map((q) => ({
        ...q,
        invoiceNumber: `FAC-${q.id}`,
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        paymentStatus: 'Pending'
      }));
    setInvoices([...missingAsInvoices, ...existing]);
  };

  useEffect(() => {
    loadInvoices();
    fetchLiveRate();
    window.addEventListener(DB_CHANGE_EVENT, loadInvoices);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadInvoices);
  }, []);

  useEffect(() => {
    if (selectedInvoice) {
      setPaymentAmount(String(selectedInvoice.total));
      setPaymentCurrency('USD');
      setPaymentSavedMsg(null);
    }
  }, [selectedInvoice?.id]);

  const numericAmount = Number(paymentAmount) || 0;
  const convertedUsd = paymentCurrency === 'USD' ? numericAmount : exchangeRate > 0 ? numericAmount / exchangeRate : 0;
  const convertedVes = paymentCurrency === 'VES' ? numericAmount : numericAmount * exchangeRate;

  const handleRegisterPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || numericAmount <= 0) return;

    savePayment({
      id: `PAG-${Date.now().toString().slice(-6)}`,
      title: `Pago ${selectedInvoice.invoiceNumber} • ${paymentMethod} (${paymentPlatform})`,
      amount: Math.round(convertedUsd * 100) / 100,
      date: paymentDate,
      type: 'Operational',
      recipient: selectedInvoice.clientName,
      category: `${paymentMethod} - ${paymentPlatform} | Ref: ${paymentRef || 'N/A'} | Tasa: ${exchangeRate.toFixed(2)} Bs/$`,
      status: 'Paid'
    });

    const updatedInv: Invoice = { ...selectedInvoice, paymentStatus: 'Paid' };
    saveInvoice(updatedInv);
    setSelectedInvoice(updatedInv);
    addActivityLog(
      'Facturación',
      'Pago Registrado',
      `${selectedInvoice.invoiceNumber} (${selectedInvoice.clientName}) — $${convertedUsd.toFixed(2)} USD / Bs. ${convertedVes.toFixed(2)} vía ${paymentMethod} (${paymentPlatform}) Ref: ${paymentRef || 'N/A'}`,
      'success'
    );
    setPaymentSavedMsg(`Pago registrado ($${convertedUsd.toFixed(2)} USD / Bs. ${convertedVes.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`);
    setPaymentRef('');
    loadInvoices();
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <LuxuryHeading className="!text-2xl">Facturación y Cobranza</LuxuryHeading>
          <p className="text-xs text-slate-400 mt-1">Cotizaciones aprobadas y registro de pagos en USD / Bolívares</p>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl liquid-glass text-xs">
          <MaterialIcon name="currency_exchange" size={16} className="text-gold" />
          <span className="text-slate-400">{rateSource}:</span>
          <span className="font-bold text-gold font-mono">Bs. {exchangeRate.toFixed(2)} / $</span>
          <button
            type="button"
            onClick={fetchLiveRate}
            title="Actualizar tasa en tiempo real"
            className="p-1 hover:bg-gold/15 rounded-lg text-gold transition-colors"
          >
            <MaterialIcon name="refresh" size={14} className={rateLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <GlassCard className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gold/10 text-slate-500 text-xs uppercase tracking-widest">
                  <th className="pb-4 font-medium">No. Factura</th>
                  <th className="pb-4 font-medium">Cliente</th>
                  <th className="pb-4 font-medium">Vencimiento</th>
                  <th className="pb-4 font-medium">Estado</th>
                  <th className="pb-4 font-medium text-right">Monto</th>
                  <th className="pb-4 font-medium text-right">Ver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {invoices.map((inv) => (
                  <tr key={inv.id} onClick={() => setSelectedInvoice(inv)} className={`group cursor-pointer hover:bg-white/5 transition-soft ${selectedInvoice?.id === inv.id ? 'bg-white/5' : ''}`}>
                    <td className="py-4 font-medium text-gold">{inv.invoiceNumber}</td>
                    <td className="py-4">
                      <div className="text-sm font-semibold text-white">{inv.clientName}</div>
                      <div className="text-[10px] text-slate-500">{inv.eventType}</div>
                    </td>
                    <td className="py-4 text-slate-400 text-sm">{inv.dueDate}</td>
                    <td className="py-4">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${inv.paymentStatus === 'Paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                        {inv.paymentStatus === 'Paid' ? 'Pagada' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="py-4 font-bold text-white text-right">{formatCurrency(inv.total)}</td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInvoice(inv);
                          }}
                          title="Registrar pago y ver detalles"
                          className="p-2 text-slate-300 hover:text-gold hover:bg-gold/10 rounded-lg transition-colors"
                        >
                          <MaterialIcon name="payments" size={18} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewPdfInvoice(inv);
                          }}
                          title="Ver PDF"
                          className="p-2 text-gold hover:bg-gold/10 rounded-lg transition-colors"
                        >
                          <MaterialIcon name="visibility" size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>

        <div className="xl:col-span-1">
          {selectedInvoice ? (
            <div className="animate-fade-in-up space-y-4">
              <GlassCard className="sticky top-4 border-gold/25 shadow-xl !p-0 overflow-hidden">
                <div className="bg-gold p-5 text-black flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <MaterialIcon name="workspace_premium" size={20} />
                      <span className="luxury-font font-bold text-lg">3B Decoraciones</span>
                    </div>
                    <p className="text-[10px] opacity-80 uppercase font-bold tracking-widest">Factura Comercial</p>
                  </div>
                  <div className="text-right">
                    <h3 className="text-xl font-bold">{selectedInvoice.invoiceNumber}</h3>
                    <p className="text-xs opacity-80">{selectedInvoice.createdAt}</p>
                  </div>
                </div>

                <div className="p-5 space-y-5 text-slate-200">
                  <div className="flex justify-between items-center border-b border-gold/15 pb-3">
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold">Total Factura</p>
                      <p className="text-xl font-bold text-gold">{formatCurrency(selectedInvoice.total)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase text-slate-400 font-bold">Equivalente Bs.</p>
                      <p className="text-sm font-bold text-white font-mono">
                        Bs. {(selectedInvoice.total * exchangeRate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Formulario Registrar Pago */}
                  <form onSubmit={handleRegisterPayment} className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-gold flex items-center gap-1.5">
                      <MaterialIcon name="payments" size={16} />
                      <span>Registrar Pago</span>
                    </h4>

                    {paymentSavedMsg && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px]">
                        {paymentSavedMsg}
                      </div>
                    )}

                    {/* Moneda + Tasa en tiempo real */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Moneda</label>
                        <LuxurySelect
                          value={paymentCurrency}
                          onChange={(val) => setPaymentCurrency(val as 'USD' | 'VES')}
                          className="!py-2 text-xs"
                          options={[
                            { value: 'USD', label: 'Dólares ($)' },
                            { value: 'VES', label: 'Bolívares (Bs)' }
                          ]}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Tasa Bs/$</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={exchangeRate}
                          onChange={(e) => setExchangeRate(Number(e.target.value) || 1)}
                          className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Monto ({paymentCurrency === 'USD' ? 'USD' : 'Bs.'}) *
                      </label>
                      <input
                        required
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl glass-input text-sm font-mono outline-none"
                      />
                      <p className="text-[10px] text-gold/90 mt-1 font-mono">
                        Cambio: ${convertedUsd.toFixed(2)} USD ⇄ Bs. {convertedVes.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Medio de Pago</label>
                        <LuxurySelect
                          value={paymentMethod}
                          onChange={setPaymentMethod}
                          className="!py-2 text-xs"
                          options={[
                            'Pago Móvil',
                            'Transferencia Bancaria',
                            'Zelle',
                            'Binance / USDT',
                            'Efectivo USD',
                            'Efectivo Bs',
                            'Tarjeta / Punto'
                          ]}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Plataforma / Banco</label>
                        <LuxurySelect
                          value={paymentPlatform}
                          onChange={setPaymentPlatform}
                          className="!py-2 text-xs"
                          options={[
                            'Banesco',
                            'Mercantil',
                            'Banco de Venezuela',
                            'Provincial',
                            'BNC',
                            'Zelle',
                            'Binance Pay',
                            'PayPal',
                            'Efectivo'
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Referencia *</label>
                        <input
                          required
                          type="text"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          placeholder="Ej. 00482910"
                          className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Fecha *</label>
                        <input
                          required
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl glass-input text-xs outline-none"
                        />
                      </div>
                    </div>

                    <GoldButton type="submit" className="w-full !py-2.5 text-xs flex items-center justify-center gap-1.5">
                      <MaterialIcon name="check_circle" size={15} />
                      <span>Registrar Pago</span>
                    </GoldButton>
                  </form>

                  <div className="pt-2 border-t border-gold/15 flex gap-2">
                    <GoldButton variant="outline" onClick={() => setPreviewPdfInvoice(selectedInvoice)} className="flex-1 flex items-center justify-center gap-1.5 !py-2 text-xs">
                      <MaterialIcon name="visibility" size={14} /> Ver PDF
                    </GoldButton>
                    <GoldButton variant="outline" onClick={() => setPreviewPdfInvoice(selectedInvoice)} className="flex-1 flex items-center justify-center gap-1.5 !py-2 text-xs">
                      <MaterialIcon name="cloud_download" size={14} /> Descargar
                    </GoldButton>
                  </div>
                </div>
              </GlassCard>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center opacity-20 border-2 border-dashed border-gold/[0.08] rounded-2xl animate-smooth-scale">
              <MaterialIcon name="receipt_long" size={48} className="mb-4" />
              <p className="text-xs uppercase tracking-widest font-bold">Selecciona una factura</p>
            </div>
          )}
        </div>
      </div>

      <InvoicePDFPreviewModal
        data={previewPdfInvoice}
        onClose={() => setPreviewPdfInvoice(null)}
      />
    </div>
  );
};

// --- OVERVIEW COMPONENT CON DATOS REALES, GRÁFICAS Y CALENDARIO DE PRÓXIMOS EVENTOS ---

const Overview: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(getDashboardSummary());
  const [currentCalendarMonth, setCurrentCalendarMonth] = useState(new Date());

  const refreshSummary = () => {
    setSummary(getDashboardSummary());
  };

  useEffect(() => {
    refreshSummary();
    window.addEventListener(DB_CHANGE_EVENT, refreshSummary);
    return () => window.removeEventListener(DB_CHANGE_EVENT, refreshSummary);
  }, []);

  // Días del mes para el mini calendario interactivo
  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
  const totalDays = daysInMonth(currentCalendarMonth.getFullYear(), currentCalendarMonth.getMonth());
  const startOffset = firstDayOfMonth(currentCalendarMonth.getFullYear(), currentCalendarMonth.getMonth());
  const monthName = currentCalendarMonth.toLocaleString('es-ES', { month: 'long' });
  const yearNum = currentCalendarMonth.getFullYear();

  const prevMonth = () => setCurrentCalendarMonth(new Date(yearNum, currentCalendarMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentCalendarMonth(new Date(yearNum, currentCalendarMonth.getMonth() + 1, 1));

  // Eventos mapeados por fecha YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    summary.upcomingEvents.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [summary.upcomingEvents]);

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* TARJETAS CON MÉTRICAS PRINCIPALES DECORATIVAS Y FINANCIERAS */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Ingresos */}
        <GlassCard className="p-4 flex flex-col justify-between border-emerald-500/20 hover:border-emerald-500/50 hover:scale-[1.02] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Ingresos</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Icons.TrendingUp size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-emerald-400">{formatCurrency(summary.totalIncome)}</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Cobrado y Aprobado</p>
          </div>
        </GlassCard>

        {/* Gastos */}
        <GlassCard className="p-4 flex flex-col justify-between border-rose-500/20 hover:border-rose-500/50 hover:scale-[1.02] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Gastos</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <Icons.TrendingDown size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-rose-400">{formatCurrency(summary.totalExpenses)}</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Proveedores y Nómina</p>
          </div>
        </GlassCard>

        {/* Clientes */}
        <GlassCard 
          onClick={() => navigate('/dashboard/clients')}
          className="p-4 flex flex-col justify-between border-purple-500/20 hover:border-purple-500/50 hover:scale-[1.02] transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Clientes</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Icons.Users size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-white">{summary.totalClients}</h3>
            <p className="text-[10px] text-purple-400 mt-0.5">Ver Directorio →</p>
          </div>
        </GlassCard>

        {/* Empleados */}
        <GlassCard className="p-4 flex flex-col justify-between border-blue-500/20 hover:border-blue-500/50 hover:scale-[1.02] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Staff / Empleados</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Icons.UserCheck size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-white">{summary.totalEmployees}</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Equipo en Operaciones</p>
          </div>
        </GlassCard>

        {/* Eventos */}
        <GlassCard 
          onClick={() => navigate('/dashboard/events')}
          className="p-4 flex flex-col justify-between border-gold/20 hover:border-gold/50 hover:scale-[1.02] transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Eventos</span>
            <div className="w-8 h-8 rounded-lg bg-gold/10 text-gold flex items-center justify-center">
              <Icons.Sparkles size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-gold">{summary.totalEvents}</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">{summary.confirmedEventsCount} Confirmados</p>
          </div>
        </GlassCard>

        {/* Cotizaciones Aprobadas */}
        <GlassCard 
          onClick={() => navigate('/dashboard/quotations')}
          className="p-4 flex flex-col justify-between border-amber-500/20 hover:border-amber-500/50 hover:scale-[1.02] transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Cotizaciones Aprobadas</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Icons.CheckCircle2 size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl font-bold text-amber-400">{summary.approvedQuotesCount}</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">{formatCurrency(summary.approvedQuotesTotal)}</p>
          </div>
        </GlassCard>
      </div>

      {/* FILA DE GRÁFICAS: INGRESOS VS GASTOS & DISTRIBUCIÓN DE EVENTOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfica Ingresos vs Gastos vs Utilidad */}
        <GlassCard className="lg:col-span-2 p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <Icons.BarChart3 size={18} className="text-gold" />
                <h3 className="luxury-font text-lg font-bold text-white">Evolución Financiera (Ingresos vs Gastos)</h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Seguimiento mensual de ventas, gastos de producción y utilidad neta</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-light">Utilidad Neta Actual</span>
              <span className="text-lg font-bold text-emerald-400">{formatCurrency(summary.netProfit)}</span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="ingresosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A059" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#C5A059" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="gastosGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f87171" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f87171" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `$${val / 1000}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#080d1a', border: '1px solid #C5A059', borderRadius: '14px', fontSize: '12px' }} 
                  formatter={(value: any) => [formatCurrency(Number(value)), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="#C5A059" strokeWidth={3} fillOpacity={1} fill="url(#ingresosGrad)" />
                <Area type="monotone" dataKey="gastos" name="Gastos" stroke="#f87171" strokeWidth={2} fillOpacity={1} fill="url(#gastosGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Gráfica Distribución de Eventos por Temática */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <Icons.PieChart size={18} className="text-gold" />
              <h3 className="luxury-font text-lg font-bold text-white">Eventos por Temática</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Demanda por tipo de celebración</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.eventDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#080d1a', border: '1px solid #C5A059', borderRadius: '12px', fontSize: '12px' }} 
                  formatter={(val: any) => [`${val} Eventos`, 'Cantidad']}
                />
                <Bar dataKey="count" fill="#C5A059" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-gold/[0.08] flex items-center justify-between text-xs text-slate-400">
            <span>Total en portafolio</span>
            <span className="font-bold text-gold">{summary.totalEvents} celebraciones</span>
          </div>
        </GlassCard>
      </div>

      {/* CALENDARIO DE LOS PRÓXIMOS EVENTOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendario mensual interactivo */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-gold tracking-widest block">Agenda</span>
              <h4 className="luxury-font text-xl font-bold text-white capitalize">{monthName} {yearNum}</h4>
            </div>
            <div className="flex gap-1.5">
              <button onClick={prevMonth} className="w-8 h-8 rounded-lg liquid-glass flex items-center justify-center text-slate-300 hover:text-gold">
                <Icons.ChevronLeft size={16} />
              </button>
              <button onClick={nextMonth} className="w-8 h-8 rounded-lg liquid-glass flex items-center justify-center text-slate-300 hover:text-gold">
                <Icons.ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase text-slate-500 py-1 border-b border-gold/[0.08]">
            {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => <div key={i}>{d}</div>)}
          </div>

          {/* Grid de días */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8 opacity-10" />
            ))}
            {Array.from({ length: totalDays }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${yearNum}-${String(currentCalendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const hasEvents = !!eventsByDate[dateKey];
              const isToday = new Date().toISOString().split('T')[0] === dateKey;

              return (
                <div
                  key={day}
                  className={`h-9 rounded-xl flex flex-col items-center justify-center relative cursor-pointer transition-all ${
                    isToday ? 'bg-gold text-black font-bold shadow-md' :
                    hasEvents ? 'bg-gold/15 text-gold font-bold border border-gold/40' :
                    'hover:bg-white/5 text-slate-300'
                  }`}
                >
                  <span className="text-xs">{day}</span>
                  {hasEvents && !isToday && (
                    <span className="w-1.5 h-1.5 rounded-full bg-gold absolute bottom-1" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-gold/[0.08] flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gold" />
              <span>Días con evento</span>
            </span>
            <button 
              onClick={() => navigate('/dashboard/calendar')}
              className="text-gold hover:underline text-xs font-semibold"
            >
              Ver calendario completo →
            </button>
          </div>
        </GlassCard>

        {/* Lista de Próximos Eventos Inmediatos */}
        <GlassCard className="lg:col-span-2 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Icons.CalendarCheck size={20} className="text-gold" />
                <h3 className="luxury-font text-lg font-bold text-white">Próximos Eventos Agendados</h3>
              </div>
              <GoldButton 
                onClick={() => navigate('/dashboard/events/new')}
                className="text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <Icons.Plus size={14} /> Planificar Evento
              </GoldButton>
            </div>

            <div className="space-y-3">
              {summary.upcomingEvents.length === 0 ? (
                <p className="text-slate-500 text-xs py-8 text-center">No hay eventos próximos en agenda.</p>
              ) : (
                summary.upcomingEvents.slice(0, 4).map((evt) => (
                  <div 
                    key={evt.id}
                    onClick={() => navigate('/dashboard/events')}
                    className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-gold/[0.08] hover:border-gold/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-gold/15 border border-gold/30 text-gold flex items-center justify-center font-bold text-sm flex-shrink-0 group-hover:scale-105 transition-transform">
                        <Icons.Sparkles size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                            {evt.theme}
                          </span>
                          <span className="text-xs text-slate-500">•</span>
                          <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                            <Icons.Calendar size={12} className="text-gold" />
                            {evt.date}
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-sm group-hover:text-gold transition-colors">
                          {evt.title}
                        </h4>
                        <p className="text-xs text-slate-400 font-light mt-0.5 flex items-center gap-1">
                          <Icons.MapPin size={11} className="text-gold" />
                          <span>{evt.location}</span>
                          <span className="mx-1">•</span>
                          <span>Cliente: <strong className="text-slate-200">{evt.clientName}</strong></span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center sm:flex-col items-end justify-between gap-1 border-t sm:border-t-0 pt-2 sm:pt-0 border-gold/[0.08]">
                      <span className="text-sm font-bold text-gold">{formatCurrency(evt.budget)}</span>
                      <Badge status={evt.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gold/[0.08] flex items-center justify-between text-xs text-slate-400">
            <span>Total de eventos confirmados: <strong>{summary.confirmedEventsCount}</strong></span>
            <button 
              onClick={() => navigate('/dashboard/events')} 
              className="text-gold hover:underline font-semibold"
            >
              Administrar todos los eventos ({summary.totalEvents}) →
            </button>
          </div>
        </GlassCard>
      </div>

      {/* HERRAMIENTAS DE BASE DE DATOS LOCAL Y EXPORTACIÓN A WEB */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-gold/10 via-white/[0.02] to-transparent border border-gold/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Icons.Database size={18} className="text-gold" />
            <h4 className="luxury-font text-lg font-bold text-white">Base de Datos Local & Despliegue Web</h4>
          </div>
          <p className="text-xs text-slate-300 font-light max-w-2xl leading-relaxed">
            Tu información se encuentra activa y persistida localmente. Puedes generar el script completo SQL compatible con MySQL / MariaDB (Laragon phpMyAdmin o hosting web) o descargar copias de seguridad en JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <GoldButton
            onClick={downloadSQLDump}
            className="text-xs py-2.5 px-4 flex items-center gap-2 shadow-lg"
          >
            <Icons.Download size={14} />
            <span>Descargar Base de Datos SQL</span>
          </GoldButton>

          <button
            onClick={exportDatabaseJSON}
            className="px-4 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white border border-gold/10 hover:bg-white/5 flex items-center gap-1.5 transition-colors"
          >
            <Icons.Save size={14} />
            <span>Respaldo JSON</span>
          </button>

          <button
            onClick={() => {
              if (window.confirm("¿Deseas restaurar la base de datos a sus valores iniciales de demostración?")) {
                resetToSeedData();
                refreshSummary();
              }
            }}
            className="px-4 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-red-400 border border-gold/[0.08] hover:bg-red-500/10 transition-colors"
            title="Restaurar datos iniciales"
          >
            Restablecer Demo
          </button>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPAL DEL DASHBOARD ---

const Dashboard: React.FC = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true); 
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const location = useLocation(); 
  const navigate = useNavigate();
  const navRef = React.useRef<HTMLElement | null>(null);
  const navItemRefs = React.useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    visible: boolean;
  }>({ top: 0, left: 0, width: 0, height: 0, visible: false });

  const activeNavKey = useMemo(() => {
    if (location.pathname === '/dashboard') return 'overview';
    const match = DASHBOARD_NAV.find(
      (item) => item.category && location.pathname.startsWith(item.path)
    );
    return match ? match.id : null;
  }, [location.pathname]);

  useEffect(() => {
    const updateIndicator = () => {
      const navEl = navRef.current;
      const activeEl = activeNavKey ? navItemRefs.current[activeNavKey] : null;
      if (!navEl || !activeEl) {
        setIndicatorStyle((prev) => ({ ...prev, visible: false }));
        return;
      }
      const navRect = navEl.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setIndicatorStyle({
        top: activeRect.top - navRect.top + navEl.scrollTop,
        left: activeRect.left - navRect.left,
        width: activeRect.width,
        height: activeRect.height,
        visible: true
      });
    };

    updateIndicator();
    const timer = setTimeout(updateIndicator, 320);
    window.addEventListener('resize', updateIndicator);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeNavKey, isSidebarOpen]);

  useEffect(() => {
    const userStr = localStorage.getItem('3b_user');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('3b_session_active');
    localStorage.removeItem('3b_user');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen bg-[#05080F] overflow-hidden text-slate-100">
      {/* Sidebar Lateral */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} h-full border-r border-gold/15 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) z-50 flex flex-col rounded-none bg-[#05080F]/95 backdrop-blur-xl`}>
        <div className="p-6 flex justify-between items-center  border-gold/[0.08]">
          {isSidebarOpen ? (
            <div className="flex items-center gap-2.5 animate-smooth-scale">
              <img src={logoImg} alt="3B Staff" className="w-8 h-8 object-cover rounded-xl" />
              <span className="luxury-font font-bold text-lg text-white">3B <span className="text-gold">Staff</span></span>
            </div>
          ) : (
            <img src={logoImg} alt="3B Staff" className="w-8 h-8 object-cover rounded-xl mx-auto transition-soft" />
          )}
          <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 transition-soft">
            <MaterialIcon name={isSidebarOpen ? 'ChevronLeft' : 'ChevronRight'} size={18} />
          </button>
        </div>

        {/* Navegación */}
        <nav ref={navRef} className="relative flex-1 overflow-y-auto px-3 py-4 no-scrollbar space-y-4">
          {/* Indicador activo deslizante */}
          <div
            aria-hidden="true"
            style={{
              transform: `translate3d(${indicatorStyle.left}px, ${indicatorStyle.top}px, 0)`,
              width: `${indicatorStyle.width}px`,
              height: `${indicatorStyle.height}px`,
              opacity: indicatorStyle.visible ? 1 : 0
            }}
            className="absolute top-0 left-0 rounded-xl bg-gold shadow-lg shadow-gold/25 pointer-events-none z-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />

          <Link 
            ref={(el) => { navItemRefs.current['overview'] = el; }}
            to="/dashboard" 
            className={`relative z-10 flex items-center gap-3 p-3 rounded-xl transition-colors duration-300 ${
              location.pathname === '/dashboard' 
                ? 'text-black font-bold' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <MaterialIcon name="LayoutDashboard" size={20} />
            {isSidebarOpen && <span className="text-sm">Resumen</span>}
          </Link>

          {['Operations', 'Admin', 'Communication'].map((cat) => (
            <div key={cat} className="pt-2 relative z-10">
              {isSidebarOpen && (
                <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2 px-3 font-semibold">
                  {cat === 'Operations' ? 'Operaciones' : cat === 'Admin' ? 'Administración' : 'Comunicación'}
                </p>
              )}
              <div className="space-y-1">
                {DASHBOARD_NAV.filter(item => item.category === cat).map((item) => {
                  const isActive = location.pathname.startsWith(item.path);
                  return (
                    <Link 
                      key={item.id}
                      ref={(el) => { navItemRefs.current[item.id] = el; }}
                      to={item.path} 
                      className={`relative z-10 flex items-center gap-3 p-3 rounded-xl transition-colors duration-300 ${
                        isActive 
                          ? 'text-black font-bold' 
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <SafeIcon name={item.icon} size={20} />
                      {isSidebarOpen && <span className="text-sm">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Sidebar */}
        <div className="p-4 border-t border-gold/[0.08] space-y-3">
          <Link 
            to="/" 
            title="Ver Sitio Web"
            className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-2.5' : 'justify-center'} py-1.5 text-slate-400 hover:text-gold transition-colors text-xs`}
          >
            <MaterialIcon name="Globe" size={18} />
            {isSidebarOpen && <span>Ver Sitio Web</span>}
          </Link>

          {/* Foto de perfil y nombre del usuario */}
          <div className={`flex items-center ${isSidebarOpen ? 'gap-3 px-2 py-2' : 'justify-center py-1'} rounded-2xl bg-white/[0.03] border border-gold/15`}>
            <div className="w-9 h-9 rounded-full border border-gold/40 overflow-hidden shrink-0 shadow-md shadow-gold/10">
              <img
                src={currentUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"}
                className="w-full h-full object-cover"
                alt={currentUser?.name || 'Perfil'}
              />
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 leading-tight">
                <p className="text-xs font-bold text-white truncate">
                  {currentUser?.name || 'Administrador'}
                </p>
                <p className="text-[10px] text-gold/80 truncate">
                  {currentUser?.role || 'Staff'}
                </p>
              </div>
            )}
          </div>

          {/* Botón Ajustes con el estilo del botón Modo Claro */}
          <Link
            to="/dashboard/ajustes"
            title="Ajustes"
            className={`w-full flex items-center ${isSidebarOpen ? 'justify-start gap-2.5 px-3.5' : 'justify-center px-2'} py-2.5 rounded-2xl text-xs font-semibold transition-all duration-300 active:scale-95 ${
              location.pathname === '/dashboard/ajustes'
                ? 'bg-amber-400/25 text-amber-200 border border-amber-400/70 shadow-lg shadow-amber-400/15'
                : 'bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 border border-amber-400/30 hover:border-amber-400/60 shadow-lg shadow-amber-400/5'
            }`}
          >
            <MaterialIcon name="Settings" size={18} className="text-amber-400" />
            {isSidebarOpen && <span className="tracking-wide">Ajustes</span>}
          </Link>

          {/* Fila inferior: solo icono de Modo Claro/Oscuro e icono de Cerrar Sesión */}
          <div className={`flex ${isSidebarOpen ? 'flex-row items-center justify-center gap-3' : 'flex-col items-center gap-2'} pt-1`}>
            <ThemeToggle showLabel={false} className="!w-10 !h-10 !p-0 !rounded-full" />
            <button
              onClick={handleLogout}
              title="Cerrar Sesión"
              aria-label="Cerrar Sesión"
              className="w-10 h-10 rounded-full flex items-center justify-center border border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 transition-all duration-300 active:scale-95"
            >
              <MaterialIcon name="LogOut" size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Área Principal */}
      <main className="flex-1 overflow-y-auto bg-[#05080F] p-4 md:p-8 no-scrollbar scroll-smooth">

        {/* Rutas Internas del Dashboard */}
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/clients" element={<ClientsView />} />
          <Route path="/clients/new" element={<CreateClient />} />
          <Route path="/clients/edit/:id" element={<CreateClient />} />
          <Route path="/quotations" element={<QuotationsView />} />
          <Route path="/quotations/new" element={<CreateQuotation />} />
          <Route path="/quotations/edit/:id" element={<CreateQuotation />} />
          <Route path="/landing-cotizaciones" element={<LandingQuotesView />} />
          <Route path="/invoices" element={<InvoicesView />} />
          <Route path="/events" element={<EventsList />} />
          <Route path="/events/new" element={<CreateEvent />} />
          <Route path="/events/edit/:id" element={<CreateEvent />} />
          <Route path="/calendar" element={<MasterCalendar />} />
          <Route path="/staff" element={<StaffPortal />} />
          <Route path="/ajustes" element={<SettingsView />} />
          <Route path="*" element={<PlaceholderPage title="Módulo Operativo" />} />
        </Routes>
      </main>
    </div>
  );
};

const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => ( 
  <div className="flex flex-col items-center justify-center h-[60vh] text-center animate-fade-in-up">
    <Icons.Construction size={64} className="text-gold mb-4 opacity-50" />
    <h2 className="text-2xl font-bold mb-2 text-white">{title}</h2>
    <p className="text-slate-500 text-sm">Esta sección está completamente sincronizada con la base de datos central.</p>
  </div> 
);

export default Dashboard;
