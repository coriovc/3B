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
import { SettingsView } from '../components/SettingsView';
import { LandingQuotesView } from '../components/LandingQuotesView';
import { InventoryView } from '../components/InventoryView';
import { InvoicePDFPreviewModal } from '../components/InvoicePDFPreviewModal';
import { EventDetailModal } from '../components/EventDetailModal';
import { ThemeToggle } from '../components/ThemeToggle';
import { useTheme } from '../components/ThemeContext';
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

  // Título grande RECIBO / COTIZACIÓN
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text(isInvoice ? 'RECIBO' : 'COTIZACIÓN', 18, 50);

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
  doc.text(isInvoice ? 'Número de Recibo' : 'Número de Cotización', rx, 30);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(235, 238, 245);
  doc.text(folio, rx, 35);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(197, 160, 89);
  doc.text(isInvoice ? 'RECIBO A:' : 'DIRIGIDO A:', rx, 44);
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

  doc.save(`${isInvoice ? 'RECIBO' : 'Cotizacion'}_${folio}.pdf`);
};

// --- CALENDAR COMPONENT ---

const MasterCalendar: React.FC = () => {
  const { isDark } = useTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState<EventItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | EventItem['status']>('All');
  const [modalEvent, setModalEvent] = useState<EventItem | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [newEvt, setNewEvt] = useState({
    title: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    date: new Date().toISOString().split('T')[0],
    location: '',
    theme: 'Boda',
    guestCount: 120,
    budget: 150000,
    status: 'Pending' as EventItem['status'],
    notes: '',
    cardColor: 'sky' as NonNullable<EventItem['cardColor']>,
  });

  const loadData = () => {
    setEvents(getEvents());
  };

  useEffect(() => {
    loadData();
    window.addEventListener(DB_CHANGE_EVENT, loadData);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadData);
  }, []);

  const handleUpdateCalendarEventStatus = (id: string, newStatus: EventItem['status']) => {
    const target = events.find((e) => e.id === id);
    if (target) {
      const updated = { ...target, status: newStatus };
      saveEvent(updated);
      setModalEvent(updated);
      loadData();
    }
  };

  const openCreateForDate = (isoDate?: string) => {
    const targetIso =
      isoDate ||
      `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(
        selectedDate.getDate()
      ).padStart(2, '0')}`;
    setNewEvt({
      title: '',
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      date: targetIso,
      location: '',
      theme: 'Boda',
      guestCount: 120,
      budget: 150000,
      status: 'Pending',
      notes: '',
      cardColor: 'sky',
    });
    setIsCreateOpen(true);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvt.title.trim() || !newEvt.clientName.trim() || !newEvt.date) {
      alert('Completa al menos Título, Cliente y Fecha.');
      return;
    }
    const created: EventItem = {
      id: `EV-${Date.now().toString().slice(-4)}`,
      title: newEvt.title.trim(),
      clientName: newEvt.clientName.trim(),
      clientEmail: newEvt.clientEmail.trim() || 'contacto@3bdecoraciones.com',
      clientPhone: newEvt.clientPhone.trim() || '+58 412 000 0000',
      date: newEvt.date,
      location: newEvt.location.trim() || 'Por definir',
      theme: newEvt.theme.trim() || 'Especial',
      guestCount: Number(newEvt.guestCount) || 100,
      budget: Number(newEvt.budget) || 0,
      status: newEvt.status,
      assignedTeam: [],
      notes: newEvt.notes.trim() || undefined,
      cardColor: newEvt.cardColor,
    };
    saveEvent(created);
    setIsCreateOpen(false);
    const d = new Date(`${created.date}T12:00:00`);
    if (!isNaN(d.getTime())) {
      setSelectedDate(d);
      setCurrentDate(new Date(d.getFullYear(), d.getMonth(), 1));
    }
    loadData();
  };

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const filteredEvents = useMemo(() => {
    if (statusFilter === 'All') return events;
    return events.filter((e) => e.status === statusFilter);
  }, [events, statusFilter]);

  const calendarDays = useMemo(() => {
    const totalDays = daysInMonth(currentDate.getFullYear(), currentDate.getMonth());
    const startOffset = firstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth());
    const days: Array<{ day: number; date: string; events: EventItem[]; fullDate: Date } | null> = [];
    for (let i = 0; i < startOffset; i++) days.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = filteredEvents.filter((e) => e.date === dateStr);
      days.push({
        day: d,
        date: dateStr,
        events: dayEvents,
        fullDate: new Date(currentDate.getFullYear(), currentDate.getMonth(), d),
      });
    }
    return days;
  }, [currentDate, filteredEvents]);

  const selectedDateIso = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(
    selectedDate.getDate()
  ).padStart(2, '0')}`;

  const selectedDayEvents = useMemo(
    () => filteredEvents.filter((e) => e.date === selectedDateIso),
    [filteredEvents, selectedDateIso]
  );

  const weekStripDays = useMemo(() => {
    const start = new Date(selectedDate);
    start.setDate(selectedDate.getDate() - selectedDate.getDay());
    const labels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return labels.map((label, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return {
        label,
        num: d.getDate(),
        fullDate: d,
        isSelected: d.toDateString() === selectedDate.toDateString(),
      };
    });
  }, [selectedDate]);

  const upcomingTimeline = useMemo(() => {
    return [...filteredEvents].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }, [filteredEvents]);

  const statusMeta = (status: EventItem['status']) => {
    switch (status) {
      case 'Confirmed':
        return {
          label: 'Confirmado',
          dot: 'bg-emerald-500',
          pill: 'bg-emerald-100 text-emerald-800',
          card: isDark ? 'bg-emerald-500/10 ring-1 ring-emerald-500/25' : 'bg-emerald-50/90 ring-1 ring-emerald-200/70',
        };
      case 'Completed':
        return {
          label: 'Completado',
          dot: 'bg-sky-500',
          pill: 'bg-sky-100 text-sky-800',
          card: isDark ? 'bg-sky-500/10 ring-1 ring-sky-500/25' : 'bg-sky-50/90 ring-1 ring-sky-200/70',
        };
      case 'Cancelled':
        return {
          label: 'Cancelado',
          dot: 'bg-rose-500',
          pill: 'bg-rose-100 text-rose-800',
          card: isDark ? 'bg-rose-500/10 ring-1 ring-rose-500/25' : 'bg-rose-50/90 ring-1 ring-rose-200/70',
        };
      default:
        return {
          label: 'Sin confirmar',
          dot: 'bg-amber-400',
          pill: 'bg-amber-100 text-amber-800',
          card: isDark ? 'bg-amber-500/10 ring-1 ring-amber-500/25' : 'bg-amber-50/90 ring-1 ring-amber-200/70',
        };
    }
  };

  const monthShort = currentDate.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
  const selectedWeekday = selectedDate.toLocaleDateString('es-ES', { weekday: 'long' });

  const ui = {
    card: isDark
      ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-xl'
      : 'bg-white ring-1 ring-black/[0.04] shadow-[0_14px_38px_-14px_rgba(17,24,39,0.09)]',
    inner: isDark ? 'bg-[#25252B]' : 'bg-[#F8F8FA]',
    heading: isDark ? 'text-white' : 'text-[#111827]',
    muted: isDark ? 'text-[#A1A1AA]' : 'text-gray-400',
    input: isDark
      ? 'bg-[#25252B] text-white ring-1 ring-white/10'
      : 'bg-[#F7F4ED] text-[#111827] ring-1 ring-black/10',
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="staff-fade-up">
        <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${ui.heading}`}>
          Calendario de Eventos
        </h1>
        <p className={`text-xs sm:text-sm mt-1 ${ui.muted}`}>
          Disponibilidad de fechas y cronograma en vivo
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA (5 cols): CALENDARIO ESTILO IMAGEN + EVENTOS DEL DÍA */}
        <div className={`lg:col-span-5 rounded-[32px] p-5 sm:p-6 ${ui.card} staff-fade-up space-y-5`}>
          {/* Encabezado Mes */}
          <div className="flex items-center justify-between">
            <div>
              <span className={`text-sm sm:text-base font-extrabold capitalize ${ui.heading}`}>
                {selectedDate.getDate()} {monthShort}
              </span>
              <span className={`text-sm font-medium ml-1.5 capitalize ${ui.muted}`}>
                {selectedWeekday}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={prevMonth}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${ui.inner} ${ui.heading}`}
              >
                <Icons.ChevronLeft size={16} />
              </button>
              <button
                onClick={nextMonth}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${ui.inner} ${ui.heading}`}
              >
                <Icons.ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Días de la semana */}
          <div className={`grid grid-cols-7 text-center text-[11px] font-semibold ${ui.muted}`}>
            <div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div>
          </div>

          {/* Cuadrícula del mes */}
          <div className="grid grid-cols-7 gap-y-2 text-center">
            {calendarDays.map((dayObj, idx) => {
              if (!dayObj) return <div key={`empty-${idx}`} />;
              const isSelected = selectedDate.toDateString() === dayObj.fullDate.toDateString();
              return (
                <button
                  key={dayObj.date}
                  type="button"
                  onClick={() => setSelectedDate(dayObj.fullDate)}
                  className="flex flex-col items-center justify-center py-0.5"
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isSelected
                        ? isDark
                          ? 'bg-[#FACC15] text-[#111827] shadow-md scale-105'
                          : 'bg-[#111827] text-white shadow-md scale-105'
                        : `${ui.heading} hover:bg-black/5`
                    }`}
                  >
                    {dayObj.day}
                  </span>
                  <div className="flex items-center justify-center gap-0.5 h-2 mt-0.5">
                    {dayObj.events.slice(0, 3).map((ev) => (
                      <span key={ev.id} className={`w-1.5 h-1.5 rounded-full ${statusMeta(ev.status).dot}`} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Eventos del Día Seleccionado + Botón Crear (+) */}
          <div className="pt-4 border-t border-black/5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className={`text-base font-extrabold ${ui.heading}`}>Eventos del Día</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedDayEvents.length === 0
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {selectedDayEvents.length === 0 ? 'Disponible' : `${selectedDayEvents.length} Agendado(s)`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => openCreateForDate(selectedDateIso)}
                title="Agendar nuevo evento en esta fecha"
                className="w-8 h-8 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-md hover:scale-105 transition-transform"
              >
                <Icons.Plus size={16} />
              </button>
            </div>

            <div className="space-y-2.5">
              {selectedDayEvents.length === 0 ? (
                <div className={`rounded-2xl p-4 text-center ${ui.inner}`}>
                  <div className={`text-xs font-bold ${ui.heading}`}>Fecha disponible</div>
                  <div className={`text-[11px] mt-0.5 ${ui.muted}`}>
                    Presiona + para guardar un evento el {selectedDateIso}
                  </div>
                </div>
              ) : (
                selectedDayEvents.map((ev) => {
                  const meta = statusMeta(ev.status);
                  return (
                    <div
                      key={ev.id}
                      onClick={() => setModalEvent(ev)}
                      className={`p-3.5 rounded-2xl ${ui.inner} cursor-pointer transition-all hover:-translate-y-0.5 flex items-start justify-between gap-3`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${meta.dot}`} />
                        <div className="min-w-0">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.pill} mb-1`}>
                            {meta.label}
                          </span>
                          <div className={`text-xs sm:text-sm font-bold truncate ${ui.heading}`}>{ev.title}</div>
                          <div className={`text-[11px] truncate ${ui.muted}`}>
                            {ev.location} • {ev.clientName}
                          </div>
                        </div>
                      </div>
                      <Icons.ChevronRight size={15} className={`${ui.muted} shrink-0 mt-1`} />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA (7 cols): TIRA SEMANAL + TIMELINE DE PRÓXIMOS EVENTOS */}
        <div className={`lg:col-span-7 rounded-[32px] p-5 sm:p-6 ${ui.card} staff-fade-up space-y-5`} style={{ animationDelay: '80ms' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className={`text-[11px] font-semibold block ${ui.muted}`}>Esta semana</span>
              <h2 className={`text-base sm:text-lg font-extrabold capitalize ${ui.heading}`}>
                Timeline de Próximos Eventos
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'All', label: 'Todos' },
                  { key: 'Pending', label: 'Pendientes' },
                  { key: 'Confirmed', label: 'Confirmados' },
                  { key: 'Completed', label: 'Completados' },
                  { key: 'Cancelled', label: 'Cancelados' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                    statusFilter === f.key
                      ? isDark
                        ? 'bg-[#FACC15] text-[#111827]'
                        : 'bg-[#111827] text-white'
                      : `${ui.inner} ${ui.muted}`
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => openCreateForDate(selectedDateIso)}
                className="w-8 h-8 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-md hover:scale-105 transition-transform ml-1"
                title="Nuevo Evento"
              >
                <Icons.Plus size={15} />
              </button>
            </div>
          </div>

          {/* Tira Semanal */}
          <div className="grid grid-cols-7 gap-1 text-center pb-3 border-b border-black/5">
            {weekStripDays.map((w) => (
              <button
                key={w.label + w.num}
                type="button"
                onClick={() => setSelectedDate(w.fullDate)}
                className="flex flex-col items-center gap-1 py-1"
              >
                <span className={`text-[10px] font-semibold ${w.isSelected ? ui.heading : ui.muted}`}>
                  {w.label}
                </span>
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    w.isSelected
                      ? isDark
                        ? 'bg-[#FACC15] text-[#111827]'
                        : 'bg-[#111827] text-white shadow-sm'
                      : `${ui.muted} hover:bg-black/5`
                  }`}
                >
                  {w.num}
                </span>
              </button>
            ))}
          </div>

          {/* Lista Timeline */}
          <div className="space-y-3.5 max-h-[560px] overflow-y-auto pr-1 no-scrollbar">
            {upcomingTimeline.length === 0 ? (
              <div className={`py-10 text-center text-xs ${ui.muted}`}>
                No hay eventos con este filtro.
              </div>
            ) : (
              upcomingTimeline.map((ev, idx) => {
                const meta = statusMeta(ev.status);
                const dObj = new Date(`${ev.date}T12:00:00`);
                const dayNum = isNaN(dObj.getTime()) ? '--' : dObj.getDate();
                const monStr = isNaN(dObj.getTime())
                  ? ''
                  : dObj.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase();

                return (
                  <div
                    key={ev.id}
                    style={{ animationDelay: `${Math.min(idx * 45, 280)}ms` }}
                    className="flex items-stretch gap-3 sm:gap-4 staff-fade-up"
                  >
                    {/* Columna de Fecha Timeline */}
                    <div className="w-11 shrink-0 flex flex-col items-center pt-2">
                      <span className={`text-sm font-extrabold leading-none ${ui.heading}`}>{dayNum}</span>
                      <span className={`text-[10px] font-bold mt-0.5 ${ui.muted}`}>{monStr}</span>
                      <div className="w-px flex-1 bg-black/10 mt-2" />
                    </div>

                    {/* Tarjeta Pastel Clicable */}
                    <div
                      onClick={() => setModalEvent(ev)}
                      className={`flex-1 rounded-2xl p-4 ${meta.card} cursor-pointer transition-all duration-300 hover:-translate-y-0.5 space-y-2`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className={`text-sm font-bold leading-snug ${ui.heading}`}>{ev.title}</h4>
                          <p className={`text-[11px] mt-0.5 ${ui.muted}`}>{ev.theme}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${meta.pill}`}>
                          {meta.label}
                        </span>
                      </div>

                      <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] ${ui.muted}`}>
                        <span className="truncate">
                          📍 {ev.location} • {ev.clientName}
                        </span>
                        <span className={`font-bold ${ui.heading}`}>{formatCurrency(ev.budget)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Detalle Completo del Evento + Botón Confirmar si está Pendiente */}
      <EventDetailModal
        event={modalEvent}
        onClose={() => setModalEvent(null)}
        onUpdateStatus={handleUpdateCalendarEventStatus}
      />

      {/* Modal Rápido para Guardar Nuevo Evento desde el Calendario */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-[28px] p-6 ${ui.card} staff-pop-in space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#6D28D9] text-white flex items-center justify-center">
                  <Icons.CalendarPlus size={18} />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${ui.heading}`}>Agendar Nuevo Evento</h3>
                  <p className={`text-xs ${ui.muted}`}>Se guardará en MySQL y en la Timeline</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${ui.inner} ${ui.heading}`}
              >
                <Icons.X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Título del Evento *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Boda Sofía & Mateo"
                  value={newEvt.title}
                  onChange={(e) => setNewEvt({ ...newEvt, title: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Cliente *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nombre del cliente"
                    value={newEvt.clientName}
                    onChange={(e) => setNewEvt({ ...newEvt, clientName: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Fecha *</label>
                  <input
                    type="date"
                    required
                    value={newEvt.date}
                    onChange={(e) => setNewEvt({ ...newEvt, date: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Locación / Salón</label>
                  <input
                    type="text"
                    placeholder="Ej: Quinta Esmeralda"
                    value={newEvt.location}
                    onChange={(e) => setNewEvt({ ...newEvt, location: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Temática</label>
                  <input
                    type="text"
                    placeholder="Ej: Boda Imperial"
                    value={newEvt.theme}
                    onChange={(e) => setNewEvt({ ...newEvt, theme: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Invitados</label>
                  <input
                    type="number"
                    min="1"
                    value={newEvt.guestCount}
                    onChange={(e) => setNewEvt({ ...newEvt, guestCount: Number(e.target.value) })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Presupuesto</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={newEvt.budget}
                    onChange={(e) => setNewEvt({ ...newEvt, budget: Number(e.target.value) })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Estado</label>
                  <select
                    value={newEvt.status}
                    onChange={(e) => setNewEvt({ ...newEvt, status: e.target.value as EventItem['status'] })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  >
                    <option value="Pending">Pendiente</option>
                    <option value="Confirmed">Confirmado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${ui.heading}`}>Color de Énfasis</label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_COLOR_KEYS.map((ck) => {
                    const p = EVENT_CARD_COLORS[ck];
                    const active = newEvt.cardColor === ck;
                    return (
                      <button
                        key={ck}
                        type="button"
                        onClick={() => setNewEvt({ ...newEvt, cardColor: ck })}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                          active ? 'ring-2 ring-[#111827] scale-105' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: p.bg, color: '#111827' }}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.swatch }} />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className={`px-4 py-2.5 rounded-full text-xs font-semibold ${ui.inner} ${ui.heading}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#111827] text-white text-xs font-bold"
                >
                  Guardar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --- EVENTS LISTING & MODAL ---

const EVENT_CARD_COLORS: Record<
  NonNullable<EventItem['cardColor']>,
  { label: string; bg: string; pill: string; swatch: string }
> = {
  sky: { label: 'Azul Cielo', bg: '#DCF2FF', pill: '#BCE3FC', swatch: '#7DD3FC' },
  peach: { label: 'Durazno', bg: '#FFE4CE', pill: '#FAD0B0', swatch: '#FDBA74' },
  lavender: { label: 'Lavanda', bg: '#EADFFF', pill: '#D8C3FC', swatch: '#C4B5FD' },
  mint: { label: 'Menta', bg: '#D7F9EB', pill: '#B0EED5', swatch: '#6EE7B7' },
  amber: { label: 'Ámbar', bg: '#FEF3C7', pill: '#FDE68A', swatch: '#FCD34D' },
};

const EVENT_COLOR_KEYS = Object.keys(EVENT_CARD_COLORS) as NonNullable<EventItem['cardColor']>[];

const EventsList: React.FC = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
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
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 staff-fade-up">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-[#1F1F23]'}`}>
            Gestión de Eventos
          </h1>
          <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-[#A1A1AA]' : 'text-[#7A766E]'}`}>
            Supervisión logística de cada celebración
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className={`flex p-1 rounded-full ${isDark ? 'bg-[#1C1C21] ring-1 ring-white/10' : 'bg-white ring-1 ring-black/5 shadow-sm'}`}>
            {['All', 'Confirmed', 'Pending'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  filter === f
                    ? isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                    : isDark ? 'text-[#A1A1AA] hover:text-white' : 'text-[#7A766E] hover:text-[#1F1F23]'
                }`}
              >
                {f === 'All' ? 'Todos' : f === 'Confirmed' ? 'Confirmados' : 'Pendientes'}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate('/dashboard/events/new')}
            className={`px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all hover:scale-[1.03] ${
              isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white shadow-md'
            }`}
          >
            <Icons.Plus size={16} />
            <span>Planificar</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((event, idx) => {
          const colorKey = event.cardColor || EVENT_COLOR_KEYS[idx % 4];
          const palette = EVENT_CARD_COLORS[colorKey] || EVENT_CARD_COLORS.sky;
          const statusLabel =
            event.status === 'Confirmed'
              ? 'Confirmado'
              : event.status === 'Completed'
                ? 'Completado'
                : event.status === 'Cancelled'
                  ? 'Cancelado'
                  : 'Pendiente';

          return (
            <div
              key={event.id}
              onClick={() => setSelectedEvent(event)}
              style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
              className={`staff-fade-up rounded-[28px] p-2.5 cursor-pointer transition-all duration-300 hover:-translate-y-1.5 group ${
                isDark
                  ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-xl'
                  : 'bg-white ring-1 ring-black/[0.05] shadow-[0_10px_30px_-12px_rgba(17,24,39,0.09)]'
              }`}
            >
              {/* Bloque Pastel Superior */}
              <div
                className="rounded-[22px] p-5 space-y-3 min-h-[195px] flex flex-col justify-between"
                style={{ backgroundColor: palette.bg }}
              >
                <div>
                  <h3 className="text-xl font-extrabold text-[#111827] leading-snug line-clamp-2">
                    {event.title}
                  </h3>
                  <p className="text-xs text-[#374151] mt-1.5 line-clamp-2">
                    {event.clientName} — {event.notes || event.location}
                  </p>
                </div>

                {/* Píldoras de detalle en tono pastel */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#111827]"
                    style={{ backgroundColor: palette.pill }}
                  >
                    {event.theme}
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#111827]"
                    style={{ backgroundColor: palette.pill }}
                  >
                    {event.date}
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#111827] truncate max-w-[160px]"
                    style={{ backgroundColor: palette.pill }}
                  >
                    {event.location}
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#111827]"
                    style={{ backgroundColor: palette.pill }}
                  >
                    {event.guestCount} inv.
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-bold text-[#111827]"
                    style={{ backgroundColor: palette.pill }}
                  >
                    {statusLabel}
                  </span>
                </div>
              </div>

              {/* Pie blanco estilo "Explore ->" */}
              <div className="px-3.5 py-3 flex items-center justify-between">
                <div>
                  <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-[#111827]'}`}>
                    Explorar
                  </span>
                  <span className={`text-xs font-semibold ml-2 ${isDark ? 'text-[#FACC15]' : 'text-[#7A766E]'}`}>
                    {formatCurrency(event.budget)}
                  </span>
                </div>
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 ${
                    isDark ? 'bg-[#25252B] text-white' : 'bg-[#F3F4F6] text-[#111827]'
                  }`}
                >
                  <Icons.ArrowRight size={16} />
                </span>
              </div>
            </div>
          );
        })}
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
  const [form, setForm] = useState<Partial<EventItem>>({ status: 'Pending', assignedTeam: ['Elena Rostova'], guestCount: 100, budget: 150000, theme: 'Boda', title: '', clientName: '', clientEmail: '', location: '', date: '', notes: '', cardColor: 'sky' });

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
      assignedTeam: form.assignedTeam || ['Elena Rostova', 'Marcos Silva'],
      cardColor: form.cardColor || 'sky'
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
              <label className="text-[10px] text-slate-500 uppercase font-bold">Color de Énfasis de la Tarjeta</label>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {EVENT_COLOR_KEYS.map((ck) => {
                  const p = EVENT_CARD_COLORS[ck];
                  const selected = (form.cardColor || 'sky') === ck;
                  return (
                    <button
                      key={ck}
                      type="button"
                      onClick={() => setForm({ ...form, cardColor: ck })}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all ${
                        selected ? 'ring-2 ring-[#1F1F23] scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: p.bg, color: '#111827' }}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.swatch }} />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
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
    addActivityLog('Cotizaciones', 'Cotización Aprobada', `${quote.id} (${quote.clientName}) fue aprobada y enviada a RECIBOción.`, 'success');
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
    <div className="space-y-5 font-sans">
      {/* Encabezado uniforme */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 staff-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1F23]">
            Gestión de Cotizaciones
          </h1>
          <p className="text-xs sm:text-sm mt-1 text-[#7A766E]">
            Propuestas comerciales y presupuestos de decoración
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/quotations/new')}
          className="px-5 py-2.5 rounded-full bg-[#1F1F23] text-white text-xs font-bold flex items-center gap-2 transition-all hover:scale-[1.03] shadow-md"
        >
          <Icons.Plus size={16} />
          <span>Nueva Cotización</span>
        </button>
      </div>

      {/* Lista compacta a ancho completo */}
      <div className="bg-white rounded-[26px] p-4 sm:p-5 ring-1 ring-black/[0.05] shadow-[0_8px_28px_-10px_rgba(31,31,35,0.07)] space-y-4 staff-fade-up">
        {/* Buscador y filas */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Icons.Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por folio, cliente o evento..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F7F4ED] text-xs text-[#1F1F23] placeholder-[#8E8A80] outline-none ring-1 ring-black/[0.05]"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#7A766E] font-semibold">Mostrar:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-3 py-1.5 rounded-full bg-[#F7F4ED] text-xs font-bold text-[#1F1F23] outline-none ring-1 ring-black/[0.05]"
            >
              {[5, 10, 15, 20, 50].map((n) => (
                <option key={n} value={n}>{n} filas</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabla compacta */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] text-[#7A766E] text-[10px] uppercase tracking-wider">
                <th className="py-2.5 px-2 font-bold">Folio</th>
                <th className="py-2.5 px-2 font-bold">Cliente</th>
                <th className="py-2.5 px-2 font-bold">Evento</th>
                <th className="py-2.5 px-2 font-bold text-center">Ítems</th>
                <th className="py-2.5 px-2 font-bold text-center">Estado</th>
                <th className="py-2.5 px-2 font-bold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04]">
              {paginatedQuotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#7A766E]">
                    No se encontraron cotizaciones con ese criterio.
                  </td>
                </tr>
              ) : (
                paginatedQuotations.map((q) => {
                  const isSel = selectedQuote?.id === q.id;
                  const stPill =
                    q.status === 'Approved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : q.status === 'Sent'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-gray-100 text-gray-700';
                  const stText =
                    q.status === 'Approved'
                      ? 'Aprobada'
                      : q.status === 'Sent'
                        ? 'Enviada'
                        : q.status === 'Cancelled'
                          ? 'Cancelada'
                          : 'Borrador';

                  return (
                    <tr
                      key={q.id}
                      onClick={() => setSelectedQuote(q)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-[#F7F4ED]' : 'hover:bg-[#FAFAFA]'
                      }`}
                    >
                      <td className="py-3 px-2 font-extrabold text-xs text-[#1F1F23]">#{q.id}</td>
                      <td className="py-3 px-2">
                        <div className="text-xs font-bold text-[#1F1F23]">{q.clientName}</div>
                        <div className="text-[10px] text-[#7A766E]">{q.clientEmail}</div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="text-xs font-semibold text-[#1F1F23]">{q.eventType}</div>
                        <div className="text-[10px] text-[#7A766E]">{q.eventDate || 'Por definir'}</div>
                      </td>
                      <td className="py-3 px-2 text-center text-xs font-semibold text-[#7A766E]">
                        {q.items.length}
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${stPill}`}>
                          {stText}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-extrabold text-xs text-[#1F1F23]">
                        {formatCurrency(q.total)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {filteredQuotations.length > 0 && (
          <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs text-[#7A766E]">
            <span>
              Mostrando {paginatedQuotations.length} de {filteredQuotations.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-full bg-[#F7F4ED] font-semibold text-[#1F1F23] disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="font-bold text-[#1F1F23]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-full bg-[#F7F4ED] font-semibold text-[#1F1F23] disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PANEL FLOTANTE SOBREPUESTO AL LADO DERECHO CON TODAS LAS ACCIONES */}
      {selectedQuote && (
        <div
          className="fixed inset-0 z-50 flex justify-end p-3 sm:p-5 bg-black/30 backdrop-blur-[2px]"
          onClick={() => setSelectedQuote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white text-[#1F1F23] rounded-[28px] p-6 shadow-2xl ring-1 ring-black/[0.06] flex flex-col justify-between gap-4 overflow-y-auto no-scrollbar staff-pop-in"
          >
            <div className="space-y-4">
              {/* Cabecera del panel */}
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                <div>
                  <span className="text-[11px] font-bold text-[#7A766E] uppercase">Folio</span>
                  <h3 className="text-lg font-extrabold text-[#1F1F23]">#{selectedQuote.id}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      selectedQuote.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedQuote.status === 'Approved' ? 'Aprobada' : 'Pendiente'}
                  </span>
                  <button
                    onClick={() => setSelectedQuote(null)}
                    className="w-8 h-8 rounded-full bg-[#F7F4ED] hover:bg-gray-200 flex items-center justify-center text-[#1F1F23]"
                  >
                    <Icons.X size={15} />
                  </button>
                </div>
              </div>

              {/* Cliente & Evento */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#7A766E]">Para</div>
                  <div className="font-extrabold text-sm text-[#1F1F23] mt-0.5">{selectedQuote.clientName}</div>
                  <div className="text-[#7A766E] truncate">{selectedQuote.clientEmail}</div>
                  {selectedQuote.clientPhone && <div className="text-[#7A766E]">{selectedQuote.clientPhone}</div>}
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-[#7A766E]">Evento</div>
                  <div className="font-extrabold text-sm text-[#1F1F23] mt-0.5">{selectedQuote.eventType}</div>
                  <div className="text-[#7A766E]">{selectedQuote.eventDate || 'Por definir'}</div>
                </div>
              </div>

              {/* Lista de Conceptos */}
              <div className="rounded-2xl bg-[#F7F4ED] p-4 space-y-2.5">
                <div className="flex justify-between text-[10px] font-bold uppercase text-[#7A766E] pb-1 border-b border-black/[0.06]">
                  <span>Concepto</span>
                  <span>Importe</span>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto no-scrollbar">
                  {selectedQuote.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <span className="text-[#1F1F23] font-medium pr-2">
                        {it.quantity}× {it.description}
                      </span>
                      <span className="font-bold text-[#1F1F23] shrink-0">
                        {formatCurrency(it.quantity * it.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedQuote.notes && (
                <div className="rounded-2xl border border-black/[0.08] p-3 text-xs text-[#4B5563]">
                  <span className="font-bold text-[#1F1F23]">Nota: </span>
                  {selectedQuote.notes}
                </div>
              )}

              {/* Totales */}
              <div className="space-y-1 text-xs pt-1 border-t border-black/[0.06]">
                <div className="flex justify-between text-[#7A766E]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(selectedQuote.total / 1.16)}</span>
                </div>
                <div className="flex justify-between text-[#7A766E]">
                  <span>IVA (16%)</span>
                  <span>{formatCurrency(selectedQuote.total - selectedQuote.total / 1.16)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#1F1F23] pt-1">
                  <span>Total</span>
                  <span>{formatCurrency(selectedQuote.total)}</span>
                </div>
              </div>
            </div>

            {/* Todas las acciones dentro del panel */}
            <div className="space-y-2 pt-3 border-t border-black/[0.06]">
              {selectedQuote.status !== 'Approved' ? (
                <button
                  type="button"
                  onClick={() => handleApprove(selectedQuote)}
                  className="w-full py-2.5 px-4 rounded-2xl bg-[#1F1F23] text-white text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90"
                >
                  <Icons.CheckCircle2 size={15} />
                  <span>Aprobar Cotización</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDisapprove(selectedQuote)}
                  className="w-full py-2.5 px-4 rounded-2xl bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center gap-2 hover:bg-amber-200"
                >
                  <Icons.RotateCcw size={14} />
                  <span>Desaprobar Cotización</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewPdfQuote(selectedQuote)}
                  className="py-2.5 px-3 rounded-2xl bg-[#F7F4ED] hover:bg-gray-200 text-xs font-bold text-[#1F1F23] flex items-center justify-center gap-1.5"
                >
                  <Icons.FileText size={14} />
                  <span>Ver / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSendToClient(selectedQuote)}
                  className="py-2.5 px-3 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5"
                >
                  <Icons.Send size={14} />
                  <span>Enviar</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/quotations/edit/${selectedQuote.id}`)}
                  className="py-2 px-3 rounded-2xl bg-[#F7F4ED] hover:bg-gray-200 text-xs font-semibold text-[#1F1F23] flex items-center justify-center gap-1.5"
                >
                  <Icons.Pencil size={13} />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteQuote(selectedQuote)}
                  className="py-2 px-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-600 flex items-center justify-center gap-1.5"
                >
                  <Icons.Trash2 size={13} />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <InvoicePDFPreviewModal
        data={previewPdfQuote}
        onClose={() => setPreviewPdfQuote(null)}
      />
    </div>
  );
};

// --- CREATE QUOTATION (CON SELECTOR DE CLIENTE Y BOTÓN + NUEVO CLIENTE) ---

const QUOTATION_EVENT_TYPES = [
  'Boda',
  'XV Años',
  'Corporativo',
  'Aniversario',
  'Graduación',
  'Coctel',
  'Otro',
];

const CreateQuotation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isEditing = !!id;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);

  // Datos de cotización
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [eventType, setEventType] = useState('Boda');
  const [customEventType, setCustomEventType] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [items, setItems] = useState<QuotationLineItem[]>([
    { id: Math.random().toString(), description: 'Diseño Conceptual & Ambientación', quantity: 1, unitPrice: 45000 },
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
      if (preselectedClient.eventInterest) {
        if (QUOTATION_EVENT_TYPES.includes(preselectedClient.eventInterest)) {
          setEventType(preselectedClient.eventInterest);
        } else {
          setEventType('Otro');
          setCustomEventType(preselectedClient.eventInterest);
        }
      }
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
        setEventDate(existing.eventDate || '');
        setEventDescription(existing.notes || '');
        setItems(existing.items);
        if (existing.clientId) setSelectedClientId(existing.clientId);
        if (QUOTATION_EVENT_TYPES.includes(existing.eventType)) {
          setEventType(existing.eventType);
        } else {
          setEventType('Otro');
          setCustomEventType(existing.eventType);
        }
      }
    }
  }, [id, isEditing]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  const pickClient = (client: Client) => {
    setSelectedClientId(client.id);
    setClientName(client.name);
    setClientEmail(client.email);
    setClientPhone(client.phone);
    if (client.eventInterest) {
      if (QUOTATION_EVENT_TYPES.includes(client.eventInterest)) {
        setEventType(client.eventInterest);
        setCustomEventType('');
      } else {
        setEventType('Otro');
        setCustomEventType(client.eventInterest);
      }
    }
  };

  const handleClientSavedFromModal = (newClient: Client) => {
    loadClients();
    pickClient(newClient);
  };

  const resolvedEventType =
    eventType === 'Otro' ? customEventType.trim() || 'Evento Especial' : eventType;

  const subtotal = useMemo(
    () => items.reduce((acc, curr) => acc + curr.quantity * curr.unitPrice, 0),
    [items]
  );
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  const addItem = () =>
    setItems([...items, { id: Math.random().toString(), description: '', quantity: 1, unitPrice: 0 }]);
  const removeItem = (itemId: string) =>
    setItems(items.filter((item) => item.id !== itemId));
  const updateItem = (itemId: string, field: keyof QuotationLineItem, value: any) =>
    setItems(items.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)));

  const handleNext = () => {
    if (step === 1) {
      if (!clientName.trim() || !clientEmail.trim()) {
        alert('Selecciona un cliente de la lista o registra uno nuevo.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (eventType === 'Otro' && !customEventType.trim()) {
        alert('Escribe manualmente el nombre del tipo de evento.');
        return;
      }
      if (!eventDate) {
        alert('Selecciona la fecha del evento.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (items.some((item) => !item.description.trim())) {
        alert('Todos los conceptos deben tener una descripción.');
        return;
      }
      setStep(4);
    }
  };

  const handleSave = () => {
    const notesParts: string[] = [];
    if (eventDescription.trim()) notesParts.push(eventDescription.trim());
    if (guestCount.trim()) notesParts.push(`Personas estimadas: ${guestCount.trim()}`);

    const quoteData: Quotation = {
      id: isEditing ? id! : `QT-${Date.now().toString().slice(-4)}`,
      clientId: selectedClientId || undefined,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      eventDate,
      eventType: resolvedEventType,
      items,
      total,
      status: isEditing ? 'Draft' : 'Sent',
      createdAt: new Date().toISOString().split('T')[0],
      notes: notesParts.join(' • ') || undefined,
    };

    saveQuotation(quoteData);
    generateQuotationPDF(quoteData);
    navigate('/dashboard/quotations');
  };

  const stepHeaders: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
    1: {
      title: '¿Para quién es la cotización?',
      subtitle: 'Busca y selecciona un cliente registrado o crea uno nuevo.',
    },
    2: {
      title: 'Detalles del evento',
      subtitle: 'Elige el tipo de celebración, fecha y cantidad de personas.',
    },
    3: {
      title: 'Descripción y recibo de conceptos',
      subtitle: 'Detalla lo que se realizará en el evento y agrega los conceptos.',
    },
    4: {
      title: 'Vista previa de la cotización',
      subtitle: 'Revisa toda la información antes de guardar y cotizar.',
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white text-[#111827] rounded-[32px] p-6 sm:p-8 shadow-2xl staff-pop-in space-y-6 max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Progreso superior estilo Step X/4 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6B7280]">Paso {step}/4</span>
            <button
              type="button"
              onClick={() => navigate('/dashboard/quotations')}
              className="w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-gray-200 text-[#111827] flex items-center justify-center transition-colors"
              aria-label="Cerrar modal"
            >
              <Icons.X size={15} />
            </button>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#F3F4F6] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#B4F461] transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Título y subtítulo del paso */}
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827]">
            {isEditing ? `Editar Cotización ${id}` : stepHeaders[step].title}
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">{stepHeaders[step].subtitle}</p>
        </div>

        {/* ================================================================
            PASO 1: BUSCADOR Y SELECCIÓN DE CLIENTE
           ================================================================ */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Icons.Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente por nombre, empresa o teléfono..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#111827]"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsClientModalOpen(true)}
                className="px-4 py-2.5 rounded-2xl bg-[#111827] text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 hover:opacity-90"
              >
                <Icons.UserPlus size={15} />
                <span>+ Nuevo Cliente</span>
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 no-scrollbar">
              {filteredClients.map((c) => {
                const isSelected = selectedClientId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickClient(c)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-[#111827] bg-[#F7FEE7]'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                          isSelected ? 'bg-[#B4F461] text-[#111827]' : 'bg-[#F3F4F6] text-[#4B5563]'
                        }`}
                      >
                        {isSelected ? <Icons.Check size={16} /> : <Icons.User size={15} />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#111827] truncate">{c.name}</div>
                        <div className="text-xs text-[#6B7280] truncate">
                          {c.company ? `${c.company} • ` : ''}
                          {c.phone}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6B7280] shrink-0">{c.email}</span>
                  </button>
                );
              })}

              {filteredClients.length === 0 && (
                <div className="text-center py-6 text-xs text-[#6B7280] border border-dashed border-gray-200 rounded-2xl">
                  No se encontraron clientes con "{clientSearch}".
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            PASO 2: TIPO DE EVENTO (+ OTRO MANUAL), FECHA Y CANTIDAD PERSONAS
           ================================================================ */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#374151]">Tipo de evento:</label>
              <div className="flex flex-wrap gap-2">
                {QUOTATION_EVENT_TYPES.map((type) => {
                  const active = eventType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setEventType(type)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                        active
                          ? 'border-[#111827] bg-[#F7FEE7] text-[#111827]'
                          : 'border-gray-200 bg-white text-[#4B5563] hover:border-gray-300'
                      }`}
                    >
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-[#B4F461] text-[#111827] flex items-center justify-center">
                          <Icons.Check size={11} />
                        </span>
                      )}
                      <span>{type}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {eventType === 'Otro' && (
              <div className="space-y-1.5 staff-pop-in">
                <label className="text-xs font-bold text-[#374151]">
                  Nombre del evento personalizado *
                </label>
                <input
                  type="text"
                  value={customEventType}
                  onChange={(e) => setCustomEventType(e.target.value)}
                  placeholder="Ej: Lanzamiento de marca, Cena privada, Baby Shower..."
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-[#111827] outline-none focus:border-[#111827]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#374151]">Fecha del evento *</label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-[#111827] outline-none focus:border-[#111827]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#374151]">
                  Cantidad de personas <span className="font-normal text-[#9CA3AF]">(opcional)</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  placeholder="Ej: 150"
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-[#111827] outline-none focus:border-[#111827]"
                />
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            PASO 3: DESCRIPCIÓN DEL EVENTO + CONCEPTOS EN FORMA DE RECIBO
           ================================================================ */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#374151]">
                Descripción de lo que se hará en el evento
              </label>
              <textarea
                rows={2}
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="Ej: Montaje floral en tonos blanco y oro, iluminación perimetral y mesa imperial..."
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-[#111827] outline-none focus:border-[#111827] resize-none"
              />
            </div>

            {/* Recibo de Conceptos */}
            <div className="rounded-2xl border border-dashed border-gray-300 bg-[#FAFAFA] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-dashed border-gray-300">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                  Recibo de Conceptos
                </span>
                <button
                  type="button"
                  onClick={addItem}
                  className="px-3 py-1.5 rounded-full bg-[#111827] text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Icons.Plus size={12} />
                  <span>Agregar</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1 no-scrollbar">
                {items.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-gray-200">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                      placeholder="Concepto de decoración..."
                      className="col-span-12 sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-[#F9FAFB] text-xs text-[#111827] outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value, 10) || 0)}
                      placeholder="Cant."
                      className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg bg-[#F9FAFB] text-xs text-center font-bold text-[#111827] outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                      placeholder="Precio"
                      className="col-span-6 sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-[#F9FAFB] text-xs font-bold text-[#111827] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      className="col-span-2 sm:col-span-1 flex items-center justify-center text-rose-500 disabled:opacity-30"
                    >
                      <Icons.Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-dashed border-gray-300 text-xs space-y-1">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <span>IVA (16%)</span>
                  <span>{formatCurrency(iva)}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[#111827] pt-1">
                  <span>Total Estimado</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            PASO 4: VISTA PREVIA COMPLETA
           ================================================================ */}
        {step === 4 && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-[#FAFAFA] p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-dashed border-gray-300 pb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Cliente</div>
                <div className="text-sm font-extrabold text-[#111827]">{clientName}</div>
                <div className="text-xs text-[#6B7280]">
                  {clientEmail} {clientPhone ? `• ${clientPhone}` : ''}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">Evento</div>
                <div className="text-sm font-extrabold text-[#111827]">{resolvedEventType}</div>
                <div className="text-xs text-[#6B7280]">
                  {eventDate} {guestCount ? `• ${guestCount} personas` : ''}
                </div>
              </div>
            </div>

            {eventDescription.trim() && (
              <div className="text-xs text-[#374151] bg-white p-3 rounded-xl border border-gray-200">
                <span className="font-bold text-[#111827]">Descripción: </span>
                {eventDescription}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              {items.map((it) => (
                <div key={it.id} className="flex justify-between items-center py-1 border-b border-gray-100">
                  <span className="text-[#374151]">
                    {it.quantity}× {it.description}
                  </span>
                  <span className="font-bold text-[#111827]">
                    {formatCurrency(it.quantity * it.unitPrice)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-dashed border-gray-300 space-y-1 text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>IVA (16%)</span>
                <span>{formatCurrency(iva)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#111827] pt-1">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Pie de navegación del Modal */}
        <div className="pt-2 flex items-center justify-end gap-2.5">
          {step === 1 ? (
            <button
              type="button"
              onClick={() => navigate('/dashboard/quotations')}
              className="px-5 py-2.5 rounded-2xl bg-[#F3F4F6] hover:bg-gray-200 text-xs font-bold text-[#111827] transition-colors"
            >
              Cancelar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1))}
              className="px-5 py-2.5 rounded-2xl bg-[#F3F4F6] hover:bg-gray-200 text-xs font-bold text-[#111827] transition-colors"
            >
              Atrás
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-2xl bg-[#B4F461] hover:bg-[#a3e64d] text-xs font-extrabold text-[#111827] transition-all"
            >
              Siguiente
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/dashboard/quotations')}
                className="px-5 py-2.5 rounded-2xl bg-[#F3F4F6] hover:bg-gray-200 text-xs font-bold text-[#111827] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-2.5 rounded-2xl bg-[#B4F461] hover:bg-[#a3e64d] text-xs font-extrabold text-[#111827] transition-all shadow-sm"
              >
                Guardar y Cotizar
              </button>
            </>
          )}
        </div>
      </div>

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
      'RECIBOción',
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
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1F23]">
            Recibos y Cobranza
          </h1>
          <p className="text-xs sm:text-sm mt-1 text-[#7A766E]">
            Cotizaciones aprobadas y registro de pagos en USD / Bolívares
          </p>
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
                  <th className="pb-4 font-medium">No. Recibo</th>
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
                    <p className="text-[10px] opacity-80 uppercase font-bold tracking-widest">Recibo de Pago</p>
                  </div>
                  <div className="text-right">
                    <h3 className="text-xl font-bold">{selectedInvoice.invoiceNumber}</h3>
                    <p className="text-xs opacity-80">{selectedInvoice.createdAt}</p>
                  </div>
                </div>

                <div className="p-5 space-y-5 text-slate-200">
                  <div className="flex justify-between items-center border-b border-gold/15 pb-3">
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold">Total Recibo</p>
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
              <p className="text-xs uppercase tracking-widest font-bold">Selecciona una RECIBO</p>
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

const Overview: React.FC<{ isDarkBento?: boolean }> = ({ isDarkBento = false }) => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(getDashboardSummary());
  const [currentCalendarMonth, setCurrentCalendarMonth] = useState(new Date());
  const [eventFilter, setEventFilter] = useState<'Todos' | 'Confirmed' | 'Pending'>('Todos');
  const [activeMetricIdx, setActiveMetricIdx] = useState(0);

  const refreshSummary = () => {
    setSummary(getDashboardSummary());
  };

  useEffect(() => {
    refreshSummary();
    window.addEventListener(DB_CHANGE_EVENT, refreshSummary);
    return () => window.removeEventListener(DB_CHANGE_EVENT, refreshSummary);
  }, []);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
  const totalDays = daysInMonth(currentCalendarMonth.getFullYear(), currentCalendarMonth.getMonth());
  const startOffset = firstDayOfMonth(currentCalendarMonth.getFullYear(), currentCalendarMonth.getMonth());
  const monthName = currentCalendarMonth.toLocaleString('es-ES', { month: 'long' });
  const yearNum = currentCalendarMonth.getFullYear();

  const prevMonth = () => setCurrentCalendarMonth(new Date(yearNum, currentCalendarMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentCalendarMonth(new Date(yearNum, currentCalendarMonth.getMonth() + 1, 1));

  const eventsByDate = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    summary.upcomingEvents.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [summary.upcomingEvents]);

  const filteredUpcoming = useMemo(() => {
    if (eventFilter === 'Todos') return summary.upcomingEvents;
    return summary.upcomingEvents.filter(e => e.status === eventFilter);
  }, [summary.upcomingEvents, eventFilter]);

  const nextEvent = summary.upcomingEvents[0];

  const userStr = typeof window !== 'undefined' ? localStorage.getItem('3b_user') : null;
  const userName = userStr ? (JSON.parse(userStr)?.name || 'Equipo 3B') : 'Equipo 3B';

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleAiChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiPrompt.trim();
    if (!q || aiLoading) return;
    const lower = q.toLowerCase();

    if (lower.includes('nuevo cliente') || lower.includes('crear cliente')) {
      navigate('/dashboard/clients/new');
      return;
    }
    if (lower.includes('nueva cotiz') || lower.includes('crear cotiz')) {
      navigate('/dashboard/quotations/new');
      return;
    }
    if (lower.includes('nuevo evento') || lower.includes('crear evento')) {
      navigate('/dashboard/events/new');
      return;
    }
    if (lower.includes('ingreso') || lower.includes('ganancia') || lower.includes('finan') || lower.includes('resumen')) {
      setAiReply(
        `Balance actual: Ingresos ${formatCurrency(summary.totalIncome)}, Gastos ${formatCurrency(summary.totalExpenses)} y Utilidad Neta ${formatCurrency(summary.netProfit)}. Tienes ${summary.confirmedEventsCount} eventos confirmados y ${summary.totalClients} clientes.`
      );
      setAiPrompt('');
      return;
    }

    setAiLoading(true);
    try {
      const ideas = await generateEventIdeas(q);
      if (Array.isArray(ideas) && ideas.length > 0) {
        const first = ideas[0];
        setAiReply(
          typeof first === 'string'
            ? first
            : `${first.title || 'Propuesta 3B'}: ${first.description || JSON.stringify(first)}`
        );
      } else {
        setAiReply(
          `Tienes ${summary.totalEvents} eventos (${summary.confirmedEventsCount} confirmados), ${summary.totalClients} clientes y ${summary.approvedQuotesCount} cotizaciones aprobadas. ¿Deseas abrir Clientes, Cotizaciones o Eventos?`
        );
      }
    } catch {
      setAiReply(
        `Resumen rápido: ${summary.totalEvents} eventos registrados, ${summary.totalClients} clientes y utilidad neta de ${formatCurrency(summary.netProfit)}.`
      );
    } finally {
      setAiLoading(false);
      setAiPrompt('');
    }
  };

  const spotlightSlides = [
    {
      title: 'Ingresos Totales',
      subtitle: 'Cobrado y Aprobado',
      value: formatCurrency(summary.totalIncome),
      badge: 'Activo',
      route: '/dashboard/financial',
    },
    {
      title: 'Utilidad Neta',
      subtitle: 'Balance General Actual',
      value: formatCurrency(summary.netProfit),
      badge: 'En tiempo real',
      route: '/dashboard/financial',
    },
    {
      title: 'Cotizaciones Aprobadas',
      subtitle: `${summary.approvedQuotesCount} propuestas cerradas`,
      value: formatCurrency(summary.approvedQuotesTotal),
      badge: 'Aprobado',
      route: '/dashboard/quotations',
    },
  ];
  const currentSlide = spotlightSlides[activeMetricIdx % spotlightSlides.length];

  const b = {
    card: isDarkBento
      ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.55)]'
      : 'bg-white ring-1 ring-[#1F1F23]/[0.05] shadow-[0_8px_28px_-10px_rgba(31,31,35,0.07)]',
    inner: isDarkBento
      ? 'bg-[#25252B] ring-1 ring-white/[0.05]'
      : 'bg-[#F7F4ED] ring-1 ring-[#1F1F23]/[0.04]',
    heading: isDarkBento ? 'text-white' : 'text-[#1F1F23]',
    muted: isDarkBento ? 'text-[#A1A1AA]' : 'text-[#7A766E]',
    darkPill: isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white',
  };

  return (
    <div className="space-y-5 font-sans">
      {/* =====================================================================
          FILA 1 DEL BENTO: BIENVENIDA + PULSO EN VIVO (8) | AGENDA (4)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bienvenida + Chat IA (Izquierda Centrada) & Nebula Dorado/Negro Animada (Derecha) */}
        <div
          className={`lg:col-span-8 rounded-[26px] p-5 sm:p-6 ${b.card} staff-fade-up flex flex-col justify-between gap-4 overflow-hidden`}
          style={{ animationDelay: '40ms' }}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Izquierda centrada: Hola, (usuario) + Chat IA */}
            <div className="md:col-span-7 flex flex-col justify-center space-y-3.5 py-1">
              <div>
                <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${b.heading}`}>
                  Hola, {userName} 👋
                </h1>
                <p className={`text-xs sm:text-sm mt-1 ${b.muted}`}>
                  ¿Qué quieres hacer hoy?
                </p>
              </div>

              {/* Input de Chat con IA */}
              <form
                onSubmit={handleAiChat}
                className={`rounded-2xl p-1.5 pl-3.5 flex items-center gap-2 transition-all ${b.inner}`}
              >
                <Icons.Sparkles size={16} className="text-[#C5A059] shrink-0" />
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Pregúntale a la IA o escribe una acción..."
                  className={`flex-1 bg-transparent text-xs sm:text-sm outline-none ${b.heading}`}
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-transform hover:scale-[1.03] disabled:opacity-50 ${b.darkPill}`}
                >
                  {aiLoading ? (
                    <Icons.Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Icons.Send size={13} />
                  )}
                  <span>{aiLoading ? 'Pensando...' : 'Enviar'}</span>
                </button>
              </form>

              {aiReply && (
                <div className={`rounded-2xl p-3 text-xs leading-relaxed flex items-start justify-between gap-2 ${b.inner} ${b.heading}`}>
                  <div className="flex items-start gap-2">
                    <Icons.Bot size={15} className="text-[#C5A059] shrink-0 mt-0.5" />
                    <span>{aiReply}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiReply(null)}
                    className={`shrink-0 ${b.muted} hover:opacity-80`}
                  >
                    <Icons.X size={13} />
                  </button>
                </div>
              )}

              {/* Atajos rápidos */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/quotations/new')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all hover:-translate-y-0.5 ${b.inner} ${b.heading}`}
                >
                  + Nueva Cotización
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/clients/new')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all hover:-translate-y-0.5 ${b.inner} ${b.heading}`}
                >
                  + Nuevo Cliente
                </button>
              </div>
            </div>

            {/* Derecha: Nebula animada dorado y negro */}
            <div className="md:col-span-5 relative min-h-[175px] rounded-[22px] bg-[#09090B] overflow-hidden flex items-center justify-center shadow-inner">
              {/* Orbes de nebula animados */}
              <div
                className="nebula-orbit absolute -inset-8 opacity-85 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, rgba(250, 204, 21, 0.55) 0%, rgba(197, 160, 89, 0.35) 28%, rgba(17, 17, 20, 0.9) 62%, #09090B 100%)',
                  filter: 'blur(18px)',
                }}
              />
              <div
                className="nebula-float absolute w-36 h-36 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(250, 204, 21, 0.7) 0%, rgba(197, 160, 89, 0.25) 55%, transparent 75%)',
                  filter: 'blur(14px)',
                }}
              />
              <div className="relative z-10 flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-full border border-[#FACC15]/50 bg-black/50 backdrop-blur-md flex items-center justify-center shadow-[0_0_25px_rgba(250,204,21,0.35)]">
                  <Icons.Sparkles size={20} className="text-[#FACC15]" />
                </div>
                <span className="mt-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#FACC15]">
                  3B Asistente IA
                </span>
              </div>
            </div>
          </div>

          {/* Barra estilo reproductor con métrica en vivo */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <div
              onClick={() => navigate(currentSlide.route)}
              className={`sm:col-span-8 rounded-2xl p-3.5 ${b.inner} flex items-center justify-between gap-3 cursor-pointer transition-all duration-300 hover:-translate-y-0.5`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${b.darkPill}`}>
                  <Icons.TrendingUp size={18} />
                </div>
                <div className="min-w-0">
                  <div className={`text-xs font-medium truncate ${b.muted}`}>
                    {currentSlide.title} • {currentSlide.subtitle}
                  </div>
                  <div className={`text-lg font-extrabold tracking-tight truncate ${b.heading}`}>
                    {currentSlide.value}
                  </div>
                </div>
              </div>

              {/* Barras animadas */}
              <div className="hidden md:flex items-center gap-1 h-6 px-2">
                {[0.5, 0.9, 0.65, 1, 0.7, 0.85, 0.55, 0.95, 0.6, 0.8].map((h, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full staff-wave-bar ${
                      isDarkBento ? 'bg-[#FACC15]' : 'bg-[#1F1F23]'
                    }`}
                    style={{
                      height: `${Math.round(h * 20)}px`,
                      animationDelay: `${i * 0.12}s`,
                    }}
                  />
                ))}
              </div>

              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FACC15] text-[#1F1F23] shrink-0">
                {currentSlide.badge}
              </span>
            </div>

            <div className="sm:col-span-4 grid grid-cols-2 gap-3">
              <button
                onClick={() =>
                  setActiveMetricIdx((prev) => (prev - 1 + spotlightSlides.length) % spotlightSlides.length)
                }
                className={`rounded-2xl p-3 ${b.inner} flex flex-col items-center justify-center gap-1 transition-all duration-300 hover:-translate-y-0.5`}
              >
                <Icons.Rewind size={15} className={b.heading} />
                <span className={`text-[11px] font-semibold ${b.muted}`}>Anterior</span>
              </button>

              <button
                onClick={() => setActiveMetricIdx((prev) => (prev + 1) % spotlightSlides.length)}
                className={`rounded-2xl p-3 ${b.inner} flex flex-col items-center justify-center gap-1 transition-all duration-300 hover:-translate-y-0.5`}
              >
                <Icons.FastForward size={15} className={b.heading} />
                <span className={`text-[11px] font-semibold ${b.muted}`}>Siguiente</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mini Calendario Mensual & Próximo Evento */}
        <div
          className={`lg:col-span-4 rounded-[26px] p-5 sm:p-6 ${b.card} staff-fade-up flex flex-col justify-between gap-3`}
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex items-center justify-between">
            <h2 className={`text-base font-bold capitalize ${b.heading}`}>
              {monthName} {yearNum}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={prevMonth}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${b.inner} ${b.heading}`}
              >
                <Icons.ChevronLeft size={14} />
              </button>
              <button
                onClick={nextMonth}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${b.inner} ${b.heading}`}
              >
                <Icons.ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-semibold uppercase">
            {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => (
              <div key={i} className={`py-1 ${b.muted}`}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-7" />
            ))}
            {Array.from({ length: totalDays }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${yearNum}-${String(currentCalendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const hasEvents = !!eventsByDate[dateKey];
              const isToday = new Date().toISOString().split('T')[0] === dateKey;

              return (
                <div
                  key={day}
                  onClick={() => navigate('/dashboard/calendar')}
                  className={`h-7 w-7 mx-auto rounded-full flex items-center justify-center text-[11px] font-bold cursor-pointer transition-all ${
                    isToday || hasEvents
                      ? 'bg-[#FACC15] text-[#1F1F23] shadow-sm scale-105'
                      : `${b.muted} hover:bg-black/5`
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>

          {nextEvent ? (
            <button
              onClick={() => navigate('/dashboard/events')}
              className={`w-full text-left rounded-2xl p-2.5 ${b.inner} flex items-center justify-between gap-2 transition-all hover:-translate-y-0.5`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icons.Calendar size={14} className={b.heading} />
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${b.heading}`}>{nextEvent.title}</div>
                  <div className={`text-[10px] flex items-center gap-1.5 truncate ${b.muted}`}>
                    <span>{nextEvent.date}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
                    <span className="truncate">{nextEvent.theme}</span>
                  </div>
                </div>
              </div>
              <Icons.ChevronRight size={14} className={b.muted} />
            </button>
          ) : (
            <button
              onClick={() => navigate('/dashboard/calendar')}
              className={`text-xs font-semibold text-center ${b.muted} hover:underline`}
            >
              Ver calendario completo →
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          FILA 2 DEL BENTO: GRÁFICA FINANCIERA (5) | 3 KPIS APILADOS (3) | EVENTOS (4)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Evolución Financiera */}
        <div
          className={`lg:col-span-5 rounded-[26px] p-5 sm:p-6 ${b.card} staff-fade-up flex flex-col justify-between gap-4`}
          style={{ animationDelay: '160ms' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className={`text-base sm:text-lg font-bold ${b.heading}`}>
                Evolución Financiera
              </h2>
              <p className={`text-xs ${b.muted}`}>
                Ingresos ({formatCurrency(summary.totalIncome)}) vs Gastos ({formatCurrency(summary.totalExpenses)})
              </p>
            </div>
            <button
              onClick={() => navigate('/dashboard/financial')}
              title="Ver Finanzas"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-105 ${b.inner} ${b.heading}`}
            >
              <Icons.ArrowUpRight size={16} />
            </button>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.monthlyData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="ingresosCreamGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FACC15" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#FACC15" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gastosCreamGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDarkBento ? 'rgba(255,255,255,0.06)' : 'rgba(31,31,35,0.06)'}
                />
                <XAxis dataKey="name" stroke={isDarkBento ? '#A1A1AA' : '#7A766E'} fontSize={11} />
                <YAxis
                  stroke={isDarkBento ? '#A1A1AA' : '#7A766E'}
                  fontSize={11}
                  tickFormatter={(val) => `$${val / 1000}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkBento ? '#1C1C21' : '#FFFFFF',
                    border: '1px solid rgba(31,31,35,0.08)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: isDarkBento ? '#FFFFFF' : '#1F1F23',
                  }}
                  formatter={(value: any) => [formatCurrency(Number(value)), '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Area
                  type="monotone"
                  dataKey="ingresos"
                  name="Ingresos"
                  stroke={isDarkBento ? '#FACC15' : '#1F1F23'}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#ingresosCreamGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="gastos"
                  name="Gastos"
                  stroke="#EF4444"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gastosCreamGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3 Tarjetas KPI Apiladas */}
        <div
          className="lg:col-span-3 flex flex-col justify-between gap-3.5 staff-fade-up"
          style={{ animationDelay: '220ms' }}
        >
          {/* KPI 1 (Destacada oscura) */}
          <button
            onClick={() => navigate('/dashboard/events')}
            className={`flex-1 rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-all duration-300 hover:-translate-y-0.5 ${
              isDarkBento
                ? 'bg-[#FACC15] text-[#1F1F23] shadow-lg shadow-[#FACC15]/15'
                : 'bg-[#1F1F23] text-white shadow-lg shadow-[#1F1F23]/20'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  isDarkBento ? 'bg-[#1F1F23]/10 text-[#1F1F23]' : 'bg-white/15 text-[#FACC15]'
                }`}
              >
                <Icons.Sparkles size={18} />
              </div>
              <div>
                <div className={`text-[11px] font-medium ${isDarkBento ? 'text-[#1F1F23]/75' : 'text-white/70'}`}>
                  {summary.confirmedEventsCount}/{summary.totalEvents} confirmados
                </div>
                <div className="text-sm font-bold mt-0.5">Eventos Activos</div>
              </div>
            </div>
            <Icons.ChevronRight size={16} className="opacity-70" />
          </button>

          {/* KPI 2 */}
          <button
            onClick={() => navigate('/dashboard/clients')}
            className={`flex-1 rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-all duration-300 hover:-translate-y-0.5 ${b.card} ${b.heading}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${b.inner}`}>
                <Icons.Users size={18} />
              </div>
              <div>
                <div className={`text-[11px] font-medium ${b.muted}`}>
                  {summary.totalClients} registrados
                </div>
                <div className="text-sm font-bold mt-0.5">Clientes</div>
              </div>
            </div>
            <Icons.ChevronRight size={16} className={b.muted} />
          </button>

          {/* KPI 3 */}
          <button
            onClick={() => navigate('/dashboard/quotations')}
            className={`flex-1 rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-all duration-300 hover:-translate-y-0.5 ${b.card} ${b.heading}`}
          >
            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${b.inner}`}>
                <Icons.FileCheck2 size={18} />
              </div>
              <div>
                <div className={`text-[11px] font-medium ${b.muted}`}>
                  {summary.approvedQuotesCount} aprobadas
                </div>
                <div className="text-sm font-bold mt-0.5">Cotizaciones</div>
              </div>
            </div>
            <Icons.ChevronRight size={16} className={b.muted} />
          </button>
        </div>

        {/* Tablero de Próximos Eventos */}
        <div
          className={`lg:col-span-4 rounded-[26px] p-5 sm:p-6 ${b.card} staff-fade-up flex flex-col gap-3.5`}
          style={{ animationDelay: '280ms' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-base font-bold ${b.heading}`}>Próximos Eventos</h2>
            <div className="flex items-center gap-1">
              {(['Todos', 'Confirmed', 'Pending'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setEventFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                    eventFilter === st ? b.darkPill : `${b.inner} ${b.muted}`
                  }`}
                >
                  {st === 'Todos' ? 'Todos' : st === 'Confirmed' ? 'Confirmados' : 'Pendientes'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 no-scrollbar">
            {filteredUpcoming.slice(0, 4).map((evt) => (
              <div
                key={evt.id}
                onClick={() => navigate('/dashboard/events')}
                className={`rounded-2xl p-3.5 ${b.inner} cursor-pointer transition-all duration-300 hover:-translate-y-0.5 space-y-2`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`text-xs sm:text-sm font-bold leading-snug ${b.heading}`}>
                    {evt.title}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FACC15] text-[#1F1F23] shrink-0">
                    {evt.status === 'Confirmed' ? 'Confirmado' : evt.status === 'Pending' ? 'Pendiente' : evt.status}
                  </span>
                </div>
                <p className={`text-[11px] truncate ${b.muted}`}>
                  {evt.location} • {evt.clientName}
                </p>
                <div className="flex items-center justify-between pt-0.5">
                  <span className={`text-[11px] font-bold ${b.heading}`}>
                    {formatCurrency(evt.budget)}
                  </span>
                  <span className={`text-[11px] ${b.muted}`}>{evt.date}</span>
                </div>
              </div>
            ))}

            {filteredUpcoming.length === 0 && (
              <div className={`py-8 text-center text-xs ${b.muted}`}>
                No hay eventos próximos en agenda.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          FILA 3 DEL BENTO: TEMÁTICAS (6) + RESPALDO Y BASE DE DATOS MYSQL (6)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Eventos por Temática */}
        <div
          className={`lg:col-span-6 rounded-[26px] p-5 sm:p-6 ${b.card} staff-fade-up flex flex-col justify-between gap-3`}
          style={{ animationDelay: '340ms' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`text-base font-bold ${b.heading}`}>Eventos por Temática</h3>
              <p className={`text-xs ${b.muted}`}>Demanda por tipo de celebración</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FACC15] text-[#1F1F23]">
              {summary.totalEvents} celebraciones
            </span>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.eventDistribution} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDarkBento ? 'rgba(255,255,255,0.06)' : 'rgba(31,31,35,0.06)'}
                />
                <XAxis dataKey="name" stroke={isDarkBento ? '#A1A1AA' : '#7A766E'} fontSize={11} />
                <YAxis stroke={isDarkBento ? '#A1A1AA' : '#7A766E'} fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkBento ? '#1C1C21' : '#FFFFFF',
                    border: '1px solid rgba(31,31,35,0.08)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isDarkBento ? '#FFFFFF' : '#1F1F23',
                  }}
                  formatter={(val: any) => [`${val} Eventos`, 'Cantidad']}
                />
                <Bar dataKey="count" fill={isDarkBento ? '#FACC15' : '#1F1F23'} radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tarjetas Horizontales de Base de Datos & Respaldo */}
        <div
          className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 staff-fade-up"
          style={{ animationDelay: '400ms' }}
        >
          <div className={`rounded-[26px] p-5 ${b.card} flex flex-col justify-between gap-4 transition-all hover:-translate-y-1`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className={`text-sm sm:text-base font-bold ${b.heading}`}>Base de Datos MySQL</h3>
                <p className={`text-xs mt-1 ${b.muted}`}>
                  Sincronizada en tiempo real con Spaceship
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#FACC15] text-[#1F1F23] flex items-center justify-center shrink-0">
                <Icons.Database size={18} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={downloadSQLDump}
                className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-transform hover:scale-[1.03] ${b.darkPill}`}
              >
                <Icons.Download size={13} />
                <span>Descargar SQL</span>
              </button>
              <button
                onClick={exportDatabaseJSON}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 ${b.inner} ${b.heading}`}
              >
                <Icons.Save size={13} />
                <span>JSON</span>
              </button>
            </div>
          </div>

          <div className={`rounded-[26px] p-5 ${b.card} flex flex-col justify-between gap-4 transition-all hover:-translate-y-1`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className={`text-sm sm:text-base font-bold ${b.heading}`}>Accesos Rápidos</h3>
                <p className={`text-xs mt-1 ${b.muted}`}>
                  RECIBOción, Landing y Restauración
                </p>
              </div>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${b.inner} ${b.heading}`}>
                <Icons.Zap size={18} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/dashboard/invoices')}
                className={`px-3.5 py-2 rounded-full text-xs font-bold ${b.darkPill}`}
              >
                Ver RECIBOs
              </button>
              <button
                onClick={() => {
                  if (window.confirm('¿Deseas restaurar la base de datos a sus valores iniciales de demostración?')) {
                    resetToSeedData();
                    refreshSummary();
                  }
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold ${b.inner} ${b.muted} hover:text-rose-500`}
              >
                Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPAL DEL DASHBOARD ---

const Dashboard: React.FC = () => {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [quickSearch, setQuickSearch] = useState('');
  const { isDark, setTheme } = useTheme();
  const [isDarkBento, setIsDarkBento] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Sincroniza el modo claro crema por defecto al entrar al Dashboard
  useEffect(() => {
    setTheme(isDarkBento ? 'dark' : 'light');
  }, [isDarkBento, setTheme]);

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

  const quickNavPills = [
    { id: 'overview', label: 'Resumen', icon: 'LayoutDashboard', path: '/dashboard' },
    { id: 'clients', label: 'Clientes', icon: 'Users', path: '/dashboard/clients' },
    { id: 'quotations', label: 'Cotizaciones', icon: 'FileText', path: '/dashboard/quotations' },
    { id: 'events', label: 'Eventos', icon: 'Sparkles', path: '/dashboard/events' },
    { id: 'financial', label: 'Finanzas', icon: 'TrendingUp', path: '/dashboard/financial' },
  ];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) return;
    if (q.includes('client')) navigate('/dashboard/clients');
    else if (q.includes('cotiz')) navigate('/dashboard/quotations');
    else if (q.includes('event')) navigate('/dashboard/events');
    else if (q.includes('fact')) navigate('/dashboard/invoices');
    else if (q.includes('finan') || q.includes('gast') || q.includes('ingres')) navigate('/dashboard/financial');
    else if (q.includes('cal')) navigate('/dashboard/calendar');
    else if (q.includes('inv')) navigate('/dashboard/inventario');
    else if (q.includes('prov')) navigate('/dashboard/suppliers');
    else if (q.includes('ajus') || q.includes('conf')) navigate('/dashboard/ajustes');
    else navigate('/dashboard/events');
  };

  const shell = {
    bg: isDarkBento ? 'bg-[#131316] text-white' : 'bg-[#F4F1EA] text-[#1F1F23]',
    capsule: isDarkBento
      ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-lg'
      : 'bg-white ring-1 ring-[#1F1F23]/[0.05] shadow-[0_6px_24px_-8px_rgba(31,31,35,0.08)]',
    iconActive: isDarkBento
      ? 'bg-[#FACC15] text-[#1F1F23] shadow-md'
      : 'bg-[#1F1F23] text-[#FACC15] shadow-md',
    iconIdle: isDarkBento
      ? 'text-[#A1A1AA] hover:bg-white/10 hover:text-white'
      : 'text-[#7A766E] hover:bg-[#F7F4ED] hover:text-[#1F1F23]',
    pillActive: isDarkBento
      ? 'bg-[#FACC15] text-[#1F1F23] shadow-md'
      : 'bg-[#1F1F23] text-white shadow-md shadow-[#1F1F23]/15',
    pillIdle: isDarkBento
      ? 'bg-[#1C1C21] text-[#B4B4BD] hover:bg-[#27272E] hover:text-white ring-1 ring-white/[0.07]'
      : 'bg-white text-[#57534E] hover:bg-[#EFECE4] hover:text-[#1F1F23] ring-1 ring-[#1F1F23]/[0.05]',
  };

  const primaryGroup = [
    { id: 'overview', label: 'Resumen', icon: 'LayoutDashboard', path: '/dashboard' },
    ...DASHBOARD_NAV.filter((i) => i.category === 'Operations'),
  ];
  const secondaryGroup = [
    ...DASHBOARD_NAV.filter((i) => i.category === 'Admin' || i.category === 'Communication'),
    { id: 'ajustes', label: 'Ajustes', icon: 'Settings', path: '/dashboard/ajustes' },
  ];

  const [showActivePill, setShowActivePill] = useState(true);
  useEffect(() => {
    setShowActivePill(true);
    const timer = setTimeout(() => setShowActivePill(false), 2000);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const activeSection = useMemo(() => {
    if (location.pathname === '/dashboard') return primaryGroup[0];
    const all = [...primaryGroup.slice(1), ...secondaryGroup];
    return all.find((i) => location.pathname.startsWith(i.path)) || primaryGroup[0];
  }, [location.pathname]);

  return (
    <div className={`flex h-screen overflow-hidden transition-colors duration-500 ${shell.bg}`}>
      {/* =====================================================================
          SIDEBAR MINIMALISTA DE ICONOS EN CÁPSULAS (DESKTOP)
         ===================================================================== */}
      <aside className="hidden md:flex flex-col items-center justify-between w-[84px] py-5 px-3 shrink-0 z-50">
        {/* Logo superior */}
        <Link
          to="/dashboard"
          className="relative flex flex-col items-center gap-1 group"
        >
          <img
            src={logoImg}
            alt="3B"
            className="w-10 h-10 object-cover rounded-2xl shadow-md transition-transform duration-300 group-hover:scale-105"
          />
          <span className={`text-[11px] font-extrabold tracking-tight ${isDarkBento ? 'text-white' : 'text-[#1F1F23]'}`}>
            3B
          </span>
          <span
            className={`pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 ${
              isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
            }`}
          >
            3B Decoraciones
          </span>
        </Link>

        {/* Cápsula 1: Operaciones Principales */}
        <div className={`rounded-[26px] p-1.5 flex flex-col items-center gap-1.5 w-[52px] ${shell.capsule}`}>
          {primaryGroup.map((item) => {
            const isActive =
              item.path === '/dashboard'
                ? location.pathname === '/dashboard'
                : location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.id}
                to={item.path}
                aria-label={item.label}
                className={`relative group flex items-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive && showActivePill
                    ? `${shell.pillActive} self-start h-10 px-4 rounded-full gap-2 w-max z-50 shadow-lg`
                    : isActive
                      ? `${shell.iconActive} justify-center w-10 h-10 rounded-full scale-105`
                      : `${shell.iconIdle} justify-center w-10 h-10 rounded-full`
                }`}
              >
                <SafeIcon name={item.icon} size={17} />
                {isActive && showActivePill && (
                  <span className="text-xs font-bold whitespace-nowrap">
                    {item.label}
                  </span>
                )}
                {(!isActive || !showActivePill) && (
                  <span
                    className={`pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 ${
                      isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Cápsula 2: Administración & Ajustes */}
        <div className={`rounded-[26px] p-1.5 flex flex-col items-center gap-1.5 w-[52px] ${shell.capsule}`}>
          {secondaryGroup.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.id}
                to={item.path}
                aria-label={item.label}
                className={`relative group flex items-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive && showActivePill
                    ? `${shell.pillActive} self-start h-10 px-4 rounded-full gap-2 w-max z-50 shadow-lg`
                    : isActive
                      ? `${shell.iconActive} justify-center w-10 h-10 rounded-full scale-105`
                      : `${shell.iconIdle} justify-center w-10 h-10 rounded-full`
                }`}
              >
                <SafeIcon name={item.icon} size={17} />
                {isActive && showActivePill && (
                  <span className="text-xs font-bold whitespace-nowrap">
                    {item.label}
                  </span>
                )}
                {(!isActive || !showActivePill) && (
                  <span
                    className={`pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 ${
                      isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Cápsula 3: Web, Cerrar Sesión & Avatar */}
        <div className={`rounded-[26px] p-1.5 flex flex-col items-center gap-2 ${shell.capsule}`}>
          <Link
            to="/"
            aria-label="Ver Sitio Web"
            className={`relative group w-9 h-9 rounded-full flex items-center justify-center transition-all ${shell.iconIdle}`}
          >
            <Icons.Globe size={16} />
            <span
              className={`pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 ${
                isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
              }`}
            >
              Ver Sitio Web
            </span>
          </Link>
          <button
            onClick={handleLogout}
            aria-label="Cerrar Sesión"
            className="relative group w-9 h-9 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-500/10 transition-all"
          >
            <Icons.LogOut size={16} />
            <span className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 bg-rose-600 text-white">
              Cerrar Sesión
            </span>
          </button>
          <div className="relative group">
            <img
              src={
                currentUser?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
              }
              alt={currentUser?.name || 'Perfil'}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-[#FACC15]"
            />
            <span
              className={`pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xl opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50 ${
                isDarkBento ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
              }`}
            >
              {currentUser?.name || 'Administrador'}
            </span>
          </div>
        </div>
      </aside>

      {/* Drawer Móvil */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className={`relative w-64 h-full p-5 flex flex-col justify-between z-10 ${shell.capsule} rounded-none`}>
            <div className="space-y-4 overflow-y-auto no-scrollbar">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src={logoImg} alt="3B" className="w-8 h-8 rounded-xl object-cover" />
                  <span className="font-bold text-base">3B Decoraciones</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-full">
                  <Icons.X size={18} />
                </button>
              </div>
              <div className="space-y-1">
                {[...primaryGroup, ...secondaryGroup].map((item) => {
                  const isActive =
                    item.path === '/dashboard'
                      ? location.pathname === '/dashboard'
                      : location.pathname.startsWith(item.path);
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                        isActive ? shell.pillActive : shell.iconIdle
                      }`}
                    >
                      <SafeIcon name={item.icon} size={16} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            <div className="pt-4 flex items-center justify-between">
              <Link to="/" className="text-xs font-semibold flex items-center gap-1.5 opacity-75">
                <Icons.Globe size={14} /> Sitio Web
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-rose-500 flex items-center gap-1"
              >
                <Icons.LogOut size={14} /> Salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CONTENIDO PRINCIPAL: BARRA SUPERIOR + RUTAS INTERNAS
         ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Barra Superior estilo Bento */}
        <header className="px-4 sm:px-6 lg:px-8 pt-4 pb-2 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 flex-1">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className={`md:hidden w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${shell.capsule}`}
            >
              <Icons.Menu size={18} />
            </button>

            <form onSubmit={handleQuickSearch} className="relative flex-1 max-w-sm">
              <Icons.Search
                size={15}
                className={`absolute left-4 top-1/2 -translate-y-1/2 ${
                  isDarkBento ? 'text-[#A1A1AA]' : 'text-[#7A766E]'
                }`}
              />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Buscar clientes, eventos, cotizaciones..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-full text-xs sm:text-sm outline-none transition-all ${
                  isDarkBento
                    ? 'bg-[#1C1C21] text-white placeholder-[#71717A] ring-1 ring-white/[0.08] focus:ring-[#FACC15]'
                    : 'bg-white text-[#1F1F23] placeholder-[#969188] ring-1 ring-[#1F1F23]/[0.05] shadow-sm'
                }`}
              />
            </form>
          </div>

          {/* Accesos directos a HTML independientes + Toggle Claro/Oscuro */}
          <div className="flex items-center justify-end gap-2.5 flex-wrap">
            <a
              href={
                typeof window !== 'undefined' && window.location.pathname.startsWith('/3B')
                  ? '/3B/calendario.html'
                  : './calendario.html'
              }
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-300 hover:-translate-y-0.5 ${shell.pillIdle}`}
            >
              <Icons.Calendar size={14} />
              <span>Calendario Web</span>
              <Icons.ExternalLink size={11} className="opacity-60" />
            </a>

            <a
              href={
                typeof window !== 'undefined' && window.location.pathname.startsWith('/3B')
                  ? '/3B/despacho.html'
                  : './despacho.html'
              }
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-300 hover:-translate-y-0.5 ${shell.pillIdle}`}
            >
              <Icons.ClipboardCheck size={14} />
              <span>Despacho Almacén</span>
              <Icons.ExternalLink size={11} className="opacity-60" />
            </a>

            <button
              onClick={() => setIsDarkBento((prev) => !prev)}
              title={isDarkBento ? 'Cambiar a modo crema claro' : 'Cambiar a modo oscuro'}
              className={`p-1 rounded-full flex items-center gap-1 transition-all ${shell.capsule}`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                  !isDarkBento ? 'bg-[#1F1F23] text-[#FACC15] shadow-sm' : 'text-[#71717A]'
                }`}
              >
                <Icons.Sun size={14} />
              </span>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isDarkBento ? 'bg-[#FACC15] text-[#1F1F23] shadow-sm' : 'text-[#969188]'
                }`}
              >
                <Icons.Moon size={14} />
              </span>
            </button>
          </div>
        </header>

        {/* Área Scrolleable de Contenido */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-4 no-scrollbar scroll-smooth">
          <Routes>
            <Route path="/" element={<Overview isDarkBento={isDarkBento} />} />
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
            <Route path="/financial" element={<PlaceholderPage title="Gestión Financiera" subtitle="Control de ingresos, egresos y flujo de caja" />} />
            <Route path="/inventario" element={<InventoryView />} />
            <Route path="/ajustes" element={<SettingsView />} />
            <Route path="*" element={<PlaceholderPage title="Módulo Operativo" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const PlaceholderPage: React.FC<{ title: string; subtitle?: string }> = ({
  title,
  subtitle = 'Módulo sincronizado en tiempo real con la base de datos central',
}) => (
  <div className="space-y-6 staff-fade-up">
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1F23]">{title}</h1>
      <p className="text-xs sm:text-sm mt-1 text-[#7A766E]">{subtitle}</p>
    </div>
    <div className="flex flex-col items-center justify-center h-[48vh] text-center bg-white rounded-[28px] p-8 ring-1 ring-black/[0.05]">
      <Icons.Construction size={52} className="text-[#FACC15] mb-3" />
      <h2 className="text-lg font-bold mb-1 text-[#1F1F23]">{title}</h2>
      <p className="text-xs text-[#7A766E]">Esta sección está completamente sincronizada con la base de datos central.</p>
    </div>
  </div>
);

export default Dashboard;
