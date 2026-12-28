import React, { useState, useEffect, useMemo } from 'react';
import * as Icons from 'lucide-react';
import { LuxurySelect } from './UI';
import { Employee, EventItem } from '../types';
import {
  getEmployees,
  saveEmployee,
  deleteEmployee,
  getEvents,
  saveEvent,
  DB_CHANGE_EVENT,
} from '../services/database';
import { useTheme } from './ThemeContext';

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);

const DEFAULT_AVATARS: Record<string, string> = {
  Diseño:
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  Operaciones:
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  Técnica:
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
  Administración:
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
};

const DEPT_CONFIG: {
  key: 'Diseño' | 'Operaciones' | 'Técnica' | 'Administración';
  label: string;
  icon: React.FC<{ size?: number; className?: string }>;
}[] = [
  { key: 'Diseño', label: 'Diseño', icon: Icons.Sparkles },
  { key: 'Operaciones', label: 'Operaciones', icon: Icons.Layers },
  { key: 'Técnica', label: 'Técnica', icon: Icons.Sliders },
  { key: 'Administración', label: 'Administración', icon: Icons.Briefcase },
];

const WEEK_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const StaffPortal: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();

  // Estados de datos reales
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('Todos');
  const [eventFilter, setEventFilter] = useState<'Todos' | 'Confirmed' | 'Pending'>('Todos');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [selectedEventIdx, setSelectedEventIdx] = useState(0);

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [assigningEvent, setAssigningEvent] = useState<EventItem | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    role: string;
    department: 'Diseño' | 'Operaciones' | 'Técnica' | 'Administración';
    email: string;
    phone: string;
    salary: number;
    status: 'Activo' | 'Inactivo';
    specialty: string;
    notes: string;
    avatar: string;
  }>({
    name: '',
    role: '',
    department: 'Operaciones',
    email: '',
    phone: '',
    salary: 25000,
    status: 'Activo',
    specialty: '',
    notes: '',
    avatar: '',
  });

  const loadData = () => {
    setEmployees(getEmployees());
    setEvents(getEvents());
  };

  useEffect(() => {
    loadData();
    window.addEventListener(DB_CHANGE_EVENT, loadData);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadData);
  }, []);

  const handleOpenCreate = () => {
    setEditingEmployee(null);
    setFormData({
      name: '',
      role: '',
      department: 'Operaciones',
      email: '',
      phone: '',
      salary: 25000,
      status: 'Activo',
      specialty: '',
      notes: '',
      avatar: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormData({
      name: emp.name,
      role: emp.role,
      department: emp.department,
      email: emp.email,
      phone: emp.phone,
      salary: emp.salary,
      status: emp.status,
      specialty: emp.specialty || '',
      notes: emp.notes || '',
      avatar: emp.avatar || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      alert('Por favor completa los campos obligatorios: Nombre, Teléfono y Correo.');
      return;
    }

    const newEmp: Employee = {
      id: editingEmployee ? editingEmployee.id : `EMP-${Date.now().toString().slice(-4)}`,
      name: formData.name.trim(),
      role: formData.role.trim() || 'Especialista de Montaje',
      department: formData.department,
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      salary: Number(formData.salary) || 0,
      status: formData.status,
      specialty: formData.specialty.trim() || undefined,
      notes: formData.notes.trim() || undefined,
      avatar:
        formData.avatar.trim() ||
        DEFAULT_AVATARS[formData.department] ||
        DEFAULT_AVATARS['Operaciones'],
    };

    saveEmployee(newEmp);
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar a ${name} del equipo de staff?`)) {
      deleteEmployee(id);
    }
  };

  const toggleStaffInEvent = (eventName: string, empName: string) => {
    const ev = events.find((e) => e.title === eventName || e.id === eventName);
    if (!ev) return;

    const currentTeam = ev.assignedTeam || [];
    const isAssigned = currentTeam.includes(empName);
    const updatedTeam = isAssigned
      ? currentTeam.filter((name) => name !== empName)
      : [...currentTeam, empName];

    const updatedEvent: EventItem = {
      ...ev,
      assignedTeam: updatedTeam,
    };

    saveEvent(updatedEvent);
    if (assigningEvent && assigningEvent.id === ev.id) {
      setAssigningEvent(updatedEvent);
    }
  };

  // Métricas y filtros
  const activeStaffCount = employees.filter((e) => e.status === 'Activo').length;
  const totalPayroll = employees.reduce((acc, curr) => acc + (curr.salary || 0), 0);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        (emp.specialty && emp.specialty.toLowerCase().includes(q)) ||
        emp.email.toLowerCase().includes(q);
      const matchesDept = selectedDept === 'Todos' || emp.department === selectedDept;
      return matchesSearch && matchesDept;
    });
  }, [employees, searchTerm, selectedDept]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.theme.toLowerCase().includes(q);
      const matchesStatus = eventFilter === 'Todos' || ev.status === eventFilter;
      return matchesSearch && matchesStatus;
    });
  }, [events, searchTerm, eventFilter]);

  const safeSpotlightIdx =
    filteredEmployees.length > 0 ? spotlightIndex % filteredEmployees.length : 0;
  const spotlightEmp = filteredEmployees[safeSpotlightIdx] || employees[0];

  const spotlightEvents = useMemo(() => {
    if (!spotlightEmp) return [];
    return events.filter((ev) => (ev.assignedTeam || []).includes(spotlightEmp.name));
  }, [events, spotlightEmp]);

  const safeEventIdx = events.length > 0 ? selectedEventIdx % events.length : 0;
  const calendarEvent = events[safeEventIdx];

  // Días de la semana centrados en la fecha del evento seleccionado
  const calendarDays = useMemo(() => {
    const baseDate = calendarEvent?.date ? new Date(`${calendarEvent.date}T12:00:00`) : new Date();
    const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
    const dayOfWeek = (validBase.getDay() + 6) % 7; // 0 = Lun
    const monday = new Date(validBase);
    monday.setDate(validBase.getDate() - dayOfWeek);

    return WEEK_DAYS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const iso = d.toISOString().slice(0, 10);
      const hasEvent = events.some((e) => e.date === iso);
      const isSelected = idx === dayOfWeek;
      return { label, num: d.getDate(), iso, hasEvent, isSelected };
    });
  }, [calendarEvent, events]);

  const calendarMonthLabel = useMemo(() => {
    const baseDate = calendarEvent?.date ? new Date(`${calendarEvent.date}T12:00:00`) : new Date();
    const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
    const formatted = validBase.toLocaleDateString('es-ES', {
      month: 'long',
      year: 'numeric',
    });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }, [calendarEvent]);

  // Paleta Bento Cream / Charcoal / Sunshine Yellow (Light & Dark)
  const ui = {
    canvas: isDark ? 'bg-[#131316] text-white' : 'bg-[#F4F1EA] text-[#1F1F23]',
    card: isDark
      ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.55)]'
      : 'bg-white ring-1 ring-[#1F1F23]/[0.05] shadow-[0_8px_28px_-10px_rgba(31,31,35,0.07)]',
    inner: isDark
      ? 'bg-[#25252B] ring-1 ring-white/[0.05]'
      : 'bg-[#F7F4ED] ring-1 ring-[#1F1F23]/[0.04]',
    heading: isDark ? 'text-white' : 'text-[#1F1F23]',
    muted: isDark ? 'text-[#A1A1AA]' : 'text-[#7A766E]',
    pillActive: isDark
      ? 'bg-[#FACC15] text-[#1F1F23] shadow-md shadow-[#FACC15]/15'
      : 'bg-[#1F1F23] text-white shadow-md shadow-[#1F1F23]/15',
    pillInactive: isDark
      ? 'bg-[#1C1C21] text-[#B4B4BD] hover:bg-[#27272E] hover:text-white ring-1 ring-white/[0.07]'
      : 'bg-white text-[#57534E] hover:bg-[#EFECE4] hover:text-[#1F1F23] ring-1 ring-[#1F1F23]/[0.05]',
    input: isDark
      ? 'bg-[#25252B] text-white placeholder-[#71717A] ring-1 ring-white/10 focus:ring-[#FACC15]'
      : 'bg-[#F7F4ED] text-[#1F1F23] placeholder-[#8E8A80] ring-1 ring-[#1F1F23]/10 focus:ring-[#1F1F23]',
  };

  return (
    <div
      className={`rounded-[32px] p-4 sm:p-6 lg:p-7 transition-colors duration-500 ${ui.canvas} space-y-5 font-sans`}
    >
      {/* =====================================================================
          BARRA SUPERIOR: BUSCADOR + FILTROS PILL + TEMA + NUEVO STAFF
         ===================================================================== */}
      <div
        className="staff-fade-up flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3.5"
        style={{ animationDelay: '0ms' }}
      >
        {/* Buscador */}
        <div className="relative flex-1 max-w-md">
          <Icons.Search
            size={16}
            className={`absolute left-4 top-1/2 -translate-y-1/2 ${ui.muted}`}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar colaborador, rol o evento..."
            className={`w-full pl-11 pr-9 py-2.5 rounded-full text-xs sm:text-sm outline-none transition-all duration-300 ${
              isDark
                ? 'bg-[#1C1C21] text-white placeholder-[#71717A] ring-1 ring-white/[0.08] focus:ring-[#FACC15]'
                : 'bg-white text-[#1F1F23] placeholder-[#969188] ring-1 ring-[#1F1F23]/[0.06] focus:ring-[#1F1F23]/30 shadow-sm'
            }`}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${ui.muted} hover:opacity-80`}
            >
              <Icons.X size={14} />
            </button>
          )}
        </div>

        {/* Chips de Departamentos */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          <button
            onClick={() => {
              setSelectedDept('Todos');
              setSpotlightIndex(0);
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-300 ${
              selectedDept === 'Todos' ? ui.pillActive : ui.pillInactive
            }`}
          >
            <Icons.LayoutGrid size={13} />
            <span>Todos</span>
          </button>

          {DEPT_CONFIG.map((dept) => {
            const Icon = dept.icon;
            const active = selectedDept === dept.key;
            return (
              <button
                key={dept.key}
                onClick={() => {
                  setSelectedDept(active ? 'Todos' : dept.key);
                  setSpotlightIndex(0);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-300 ${
                  active ? ui.pillActive : ui.pillInactive
                }`}
              >
                <Icon size={13} />
                <span>{dept.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toggle Claro/Oscuro + Botón Nuevo Staff */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <button
            onClick={toggleTheme}
            title={isDark ? 'Cambiar a modo crema claro' : 'Cambiar a modo oscuro'}
            className={`p-1.5 rounded-full flex items-center gap-1 transition-all duration-300 ${
              isDark ? 'bg-[#1C1C21] ring-1 ring-white/10' : 'bg-white ring-1 ring-black/5 shadow-sm'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                !isDark ? 'bg-[#1F1F23] text-[#FACC15] shadow-sm' : 'text-[#71717A]'
              }`}
            >
              <Icons.Sun size={14} />
            </span>
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                isDark ? 'bg-[#FACC15] text-[#1F1F23] shadow-sm' : 'text-[#969188]'
              }`}
            >
              <Icons.Moon size={14} />
            </span>
          </button>

          <button
            onClick={handleOpenCreate}
            className={`px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-300 hover:scale-[1.03] active:scale-[0.97] ${
              isDark
                ? 'bg-[#FACC15] text-[#1F1F23] shadow-lg shadow-[#FACC15]/15'
                : 'bg-[#1F1F23] text-white shadow-lg shadow-[#1F1F23]/20'
            }`}
          >
            <Icons.Plus size={15} />
            <span>Nuevo Staff</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          FILA 1 DEL BENTO: BIENVENIDA + BARRA EN VIVO (8 cols) | CALENDARIO (4 cols)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tarjeta de Bienvenida & Spotlight */}
        <div
          className={`lg:col-span-8 rounded-[26px] p-5 sm:p-6 ${ui.card} staff-fade-up flex flex-col justify-between gap-4`}
          style={{ animationDelay: '60ms' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className={`text-xl sm:text-2xl font-bold tracking-tight ${ui.heading}`}>
                Hola, Equipo 3B 👋
              </h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${ui.muted}`}>
                Control simple de especialistas, nómina y montajes en vivo
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${ui.inner} ${ui.heading}`}
              >
                Activos: {activeStaffCount}/{employees.length}
              </span>
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${ui.inner} ${ui.heading}`}
              >
                Nómina: {formatCurrency(totalPayroll)}
              </span>
            </div>
          </div>

          {/* Barra horizontal estilo reproductor (colaborador destacado) */}
          {spotlightEmp && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
              <div
                className={`sm:col-span-8 rounded-2xl p-3 ${ui.inner} flex items-center justify-between gap-3 transition-all duration-300`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={spotlightEmp.avatar || DEFAULT_AVATARS[spotlightEmp.department]}
                    alt={spotlightEmp.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm"
                  />
                  <div className="min-w-0">
                    <div className={`text-sm font-bold truncate ${ui.heading}`}>
                      {spotlightEmp.name}
                    </div>
                    <div className={`text-[11px] truncate ${ui.muted}`}>
                      {spotlightEmp.role}
                    </div>
                  </div>
                </div>

                {/* Barras animadas suaves de actividad */}
                <div className="hidden md:flex items-center gap-1 h-6 px-2">
                  {[0.5, 0.9, 0.65, 1, 0.7, 0.85, 0.55, 0.95, 0.6, 0.8].map((h, i) => (
                    <span
                      key={i}
                      className={`w-1 rounded-full staff-wave-bar ${
                        isDark ? 'bg-[#FACC15]' : 'bg-[#1F1F23]'
                      }`}
                      style={{
                        height: `${Math.round(h * 20)}px`,
                        animationDelay: `${i * 0.12}s`,
                      }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      spotlightEmp.status === 'Activo'
                        ? 'bg-[#FACC15] text-[#1F1F23]'
                        : isDark
                          ? 'bg-white/10 text-white/70'
                          : 'bg-black/10 text-black/60'
                    }`}
                  >
                    {spotlightEmp.status}
                  </span>
                  <button
                    onClick={() => handleOpenEdit(spotlightEmp)}
                    title="Editar colaborador"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-105 ${
                      isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                    }`}
                  >
                    <Icons.Pencil size={13} />
                  </button>
                </div>
              </div>

              {/* Botón Anterior / Siguiente + Resumen de Eventos */}
              <div className="sm:col-span-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() =>
                    setSpotlightIndex((prev) =>
                      filteredEmployees.length > 0
                        ? (prev - 1 + filteredEmployees.length) % filteredEmployees.length
                        : 0
                    )
                  }
                  className={`rounded-2xl p-3 ${ui.inner} flex flex-col items-center justify-center gap-1 transition-all duration-300 hover:-translate-y-0.5`}
                >
                  <div className="flex items-center gap-1">
                    <Icons.Rewind size={15} className={ui.heading} />
                  </div>
                  <span className={`text-[11px] font-semibold ${ui.muted}`}>Anterior</span>
                </button>

                <button
                  onClick={() =>
                    setSpotlightIndex((prev) =>
                      filteredEmployees.length > 0 ? (prev + 1) % filteredEmployees.length : 0
                    )
                  }
                  className={`rounded-2xl p-3 ${ui.inner} flex flex-col items-center justify-center gap-1 transition-all duration-300 hover:-translate-y-0.5`}
                >
                  <div className="flex items-center gap-1">
                    <Icons.FastForward size={15} className={ui.heading} />
                  </div>
                  <span className={`text-[11px] font-semibold ${ui.muted}`}>Siguiente</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Calendario Semanal & Próximo Evento */}
        <div
          className={`lg:col-span-4 rounded-[26px] p-5 sm:p-6 ${ui.card} staff-fade-up flex flex-col justify-between gap-4`}
          style={{ animationDelay: '120ms' }}
        >
          <div className="flex items-center justify-between">
            <h2 className={`text-base font-bold ${ui.heading}`}>{calendarMonthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  setSelectedEventIdx((prev) =>
                    events.length > 0 ? (prev - 1 + events.length) % events.length : 0
                  )
                }
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${ui.inner} ${ui.heading}`}
              >
                <Icons.ChevronLeft size={14} />
              </button>
              <button
                onClick={() =>
                  setSelectedEventIdx((prev) =>
                    events.length > 0 ? (prev + 1) % events.length : 0
                  )
                }
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${ui.inner} ${ui.heading}`}
              >
                <Icons.ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Tira de 7 días */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarDays.map((day) => (
              <div key={day.iso} className="flex flex-col items-center gap-1.5">
                <span className={`text-[10px] font-medium ${ui.muted}`}>{day.label}</span>
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                    day.isSelected
                      ? 'bg-[#FACC15] text-[#1F1F23] shadow-sm scale-105'
                      : day.hasEvent
                        ? `${ui.inner} ${ui.heading}`
                        : ui.muted
                  }`}
                >
                  {day.num}
                </span>
              </div>
            ))}
          </div>

          {/* Próximo Evento */}
          {calendarEvent ? (
            <button
              onClick={() => setAssigningEvent(calendarEvent)}
              className={`w-full text-left rounded-2xl p-3 ${ui.inner} flex items-center justify-between gap-3 transition-all duration-300 hover:-translate-y-0.5`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-white/10 text-white' : 'bg-white text-[#1F1F23]'
                  }`}
                >
                  <Icons.Calendar size={15} />
                </div>
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${ui.heading}`}>
                    {calendarEvent.title}
                  </div>
                  <div className={`text-[11px] flex items-center gap-1.5 truncate ${ui.muted}`}>
                    <span>{calendarEvent.date}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />
                    <span className="truncate">{calendarEvent.theme}</span>
                  </div>
                </div>
              </div>
              <Icons.MoreVertical size={15} className={ui.muted} />
            </button>
          ) : (
            <div className={`text-xs ${ui.muted} text-center py-2`}>
              Sin eventos programados
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          FILA 2 DEL BENTO: FICHA DESTACADA (5) | DEPARTAMENTOS (3) | TABLERO EVENTOS (4)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Ficha Destacada del Especialista */}
        <div
          className={`lg:col-span-5 rounded-[26px] p-5 sm:p-6 ${ui.card} staff-fade-up flex flex-col justify-between gap-4`}
          style={{ animationDelay: '180ms' }}
        >
          {spotlightEmp ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className={`text-base sm:text-lg font-bold truncate ${ui.heading}`}>
                    {spotlightEmp.name}
                  </h2>
                  <p className={`text-xs truncate ${ui.muted}`}>
                    {spotlightEmp.specialty || spotlightEmp.role}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(spotlightEmp)}
                    title="Editar perfil"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-105 ${ui.inner} ${ui.heading}`}
                  >
                    <Icons.Edit3 size={15} />
                  </button>
                  <a
                    href={`mailto:${spotlightEmp.email}`}
                    title={spotlightEmp.email}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-105 ${ui.inner} ${ui.heading}`}
                  >
                    <Icons.Mail size={15} />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {/* Foto destacada */}
                <div className="sm:col-span-7 relative rounded-2xl overflow-hidden aspect-[4/3] group">
                  <img
                    src={spotlightEmp.avatar || DEFAULT_AVATARS[spotlightEmp.department]}
                    alt={spotlightEmp.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FACC15] text-[#1F1F23]">
                    {spotlightEmp.department}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-xs font-semibold truncate">{spotlightEmp.phone}</div>
                    <div className="text-[11px] text-white/80">
                      Honorario: {formatCurrency(spotlightEmp.salary)}
                    </div>
                  </div>
                </div>

                {/* Detalles + Avatares + Botones */}
                <div className="sm:col-span-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className={`text-sm font-bold ${ui.heading}`}>
                      {spotlightEvents.length} Evento{spotlightEvents.length === 1 ? '' : 's'}
                    </div>
                    <div className="flex -space-x-2 mt-2">
                      {employees.slice(0, 4).map((e) => (
                        <img
                          key={e.id}
                          src={e.avatar || DEFAULT_AVATARS[e.department]}
                          alt={e.name}
                          className={`w-7 h-7 rounded-full object-cover ring-2 ${
                            isDark ? 'ring-[#1C1C21]' : 'ring-white'
                          }`}
                        />
                      ))}
                    </div>
                    <div className={`text-[11px] mt-1.5 ${ui.muted}`}>
                      {activeStaffCount} especialistas activos
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={() => handleOpenEdit(spotlightEmp)}
                      className={`w-full py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5 ${ui.inner} ${ui.heading}`}
                    >
                      <Icons.UserCheck size={13} />
                      <span>Editar Ficha</span>
                    </button>
                    {calendarEvent && (
                      <button
                        onClick={() => setAssigningEvent(calendarEvent)}
                        className={`w-full py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5 ${
                          isDark
                            ? 'bg-white/10 text-white hover:bg-white/15'
                            : 'bg-white text-[#1F1F23] ring-1 ring-black/10 hover:bg-[#F7F4ED]'
                        }`}
                      >
                        <Icons.CalendarPlus size={13} />
                        <span>Asignar Evento</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className={`py-12 text-center text-sm ${ui.muted}`}>
              No hay especialistas con este filtro.
            </div>
          )}
        </div>

        {/* Pila de 3 Departamentos */}
        <div
          className="lg:col-span-3 flex flex-col justify-between gap-3.5 staff-fade-up"
          style={{ animationDelay: '240ms' }}
        >
          {DEPT_CONFIG.slice(0, 3).map((dept) => {
            const Icon = dept.icon;
            const totalInDept = employees.filter((e) => e.department === dept.key).length;
            const activeInDept = employees.filter(
              (e) => e.department === dept.key && e.status === 'Activo'
            ).length;
            const isActiveCard =
              selectedDept === dept.key || (selectedDept === 'Todos' && dept.key === 'Diseño');

            return (
              <button
                key={dept.key}
                onClick={() => {
                  setSelectedDept(selectedDept === dept.key ? 'Todos' : dept.key);
                  setSpotlightIndex(0);
                }}
                className={`flex-1 rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                  isActiveCard
                    ? isDark
                      ? 'bg-[#FACC15] text-[#1F1F23] shadow-lg shadow-[#FACC15]/15'
                      : 'bg-[#1F1F23] text-white shadow-lg shadow-[#1F1F23]/20'
                    : `${ui.card} ${ui.heading}`
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                      isActiveCard
                        ? isDark
                          ? 'bg-[#1F1F23]/10 text-[#1F1F23]'
                          : 'bg-white/15 text-[#FACC15]'
                        : ui.inner
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <div
                      className={`text-[11px] font-medium ${
                        isActiveCard
                          ? isDark
                            ? 'text-[#1F1F23]/75'
                            : 'text-white/70'
                          : ui.muted
                      }`}
                    >
                      {activeInDept}/{totalInDept} activos
                    </div>
                    <div className="text-sm font-bold mt-0.5">{dept.label}</div>
                  </div>
                </div>
                <Icons.MoreVertical
                  size={16}
                  className={isActiveCard ? 'opacity-70' : ui.muted}
                />
              </button>
            );
          })}
        </div>

        {/* Tablero de Eventos & Cuadrillas */}
        <div
          className={`lg:col-span-4 rounded-[26px] p-5 sm:p-6 ${ui.card} staff-fade-up flex flex-col gap-4`}
          style={{ animationDelay: '300ms' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-base font-bold ${ui.heading}`}>Tablero de Eventos</h2>
            <div className="flex items-center gap-1.5">
              {(['Todos', 'Confirmed', 'Pending'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setEventFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    eventFilter === st
                      ? isDark
                        ? 'bg-[#FACC15] text-[#1F1F23]'
                        : 'bg-[#1F1F23] text-white'
                      : `${ui.inner} ${ui.muted}`
                  }`}
                >
                  {st === 'Todos' ? 'Todos' : st === 'Confirmed' ? 'Confirmados' : 'Pendientes'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 no-scrollbar">
            {filteredEvents.slice(0, 4).map((ev) => {
              const teamCount = (ev.assignedTeam || []).length;
              return (
                <div
                  key={ev.id}
                  onClick={() => setAssigningEvent(ev)}
                  className={`rounded-2xl p-4 ${ui.inner} cursor-pointer transition-all duration-300 hover:-translate-y-0.5 space-y-2.5`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`text-xs sm:text-sm font-bold leading-snug ${ui.heading}`}>
                      {ev.title}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FACC15] text-[#1F1F23] shrink-0">
                      {ev.status === 'Confirmed'
                        ? 'Confirmado'
                        : ev.status === 'Pending'
                          ? 'Pendiente'
                          : ev.status}
                    </span>
                  </div>

                  <p className={`text-[11px] line-clamp-2 ${ui.muted}`}>
                    {ev.location} — {ev.theme}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 ${
                        isDark ? 'bg-white/10 text-white' : 'bg-white text-[#1F1F23]'
                      }`}
                    >
                      <Icons.Users size={11} />
                      {teamCount} asignado{teamCount === 1 ? '' : 's'}
                    </span>
                    <span className={`text-[11px] font-medium ${ui.muted}`}>{ev.date}</span>
                  </div>
                </div>
              );
            })}

            {filteredEvents.length === 0 && (
              <div className={`py-8 text-center text-xs ${ui.muted}`}>
                No hay eventos con este filtro.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          FILA 3 DEL BENTO: DIRECTORIO DE ESPECIALISTAS (TARJETAS HORIZONTALES)
         ===================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className={`text-sm sm:text-base font-bold ${ui.heading}`}>
            Equipo de Especialistas ({filteredEmployees.length})
          </h2>
          <span className={`text-xs ${ui.muted}`}>
            Haz clic en una tarjeta para verla arriba
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredEmployees.map((emp, idx) => {
            const isSpotlight = spotlightEmp?.id === emp.id;
            return (
              <div
                key={emp.id}
                onClick={() => setSpotlightIndex(idx)}
                style={{ animationDelay: `${Math.min(idx * 55, 350)}ms` }}
                className={`staff-fade-up rounded-[24px] p-4 sm:p-5 ${ui.card} cursor-pointer flex items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-1 group ${
                  isSpotlight
                    ? isDark
                      ? 'ring-2 ring-[#FACC15]'
                      : 'ring-2 ring-[#1F1F23]'
                    : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <h3 className={`text-sm sm:text-base font-bold truncate ${ui.heading}`}>
                      {emp.name}
                    </h3>
                    <p className={`text-xs truncate ${ui.muted}`}>
                      {emp.role}
                    </p>
                  </div>

                  {/* Estrellas / Departamento */}
                  <div className="flex items-center gap-1 text-[#FACC15]">
                    {[...Array(5)].map((_, s) => (
                      <Icons.Star key={s} size={12} fill="#FACC15" />
                    ))}
                    <span className={`text-[11px] font-medium ml-1.5 ${ui.muted}`}>
                      {emp.department}
                    </span>
                  </div>

                  {/* Pills de Estado, Salario y Acciones */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        emp.status === 'Activo'
                          ? isDark
                            ? 'bg-[#FACC15] text-[#1F1F23]'
                            : 'bg-[#1F1F23] text-white'
                          : `${ui.inner} ${ui.muted}`
                      }`}
                    >
                      {emp.status}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${ui.inner} ${ui.heading}`}>
                      {formatCurrency(emp.salary)}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEdit(emp);
                      }}
                      title="Editar"
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${ui.inner} ${ui.heading} hover:opacity-80`}
                    >
                      <Icons.Pencil size={12} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(emp.id, emp.name);
                      }}
                      title="Eliminar"
                      className="w-7 h-7 rounded-full flex items-center justify-center bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors"
                    >
                      <Icons.Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Foto derecha */}
                <img
                  src={emp.avatar || DEFAULT_AVATARS[emp.department]}
                  alt={emp.name}
                  className="w-24 h-24 rounded-2xl object-cover shrink-0 transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          MODAL: CREAR / EDITAR COLABORADOR
         ===================================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className={`w-full max-w-lg rounded-[28px] p-6 sm:p-7 ${ui.card} staff-pop-in space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FACC15] text-[#1F1F23] flex items-center justify-center">
                  <Icons.UserCheck size={19} />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${ui.heading}`}>
                    {editingEmployee ? 'Editar Colaborador' : 'Nuevo Colaborador'}
                  </h3>
                  <p className={`text-xs ${ui.muted}`}>
                    Ficha técnica guardada automáticamente en MySQL
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${ui.inner} ${ui.heading}`}
              >
                <Icons.X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Marcos Silva"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Cargo o Puesto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Jefe de Montaje"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Departamento
                  </label>
                  <LuxurySelect
                    value={formData.department}
                    onChange={(val) => setFormData({ ...formData, department: val as any })}
                    className="!py-2.5 text-xs"
                    options={[
                      { value: 'Operaciones', label: 'Operaciones' },
                      { value: 'Diseño', label: 'Diseño' },
                      { value: 'Técnica', label: 'Técnica' },
                      { value: 'Administración', label: 'Administración' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+58 412 123 4567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="marcos@3bdecoraciones.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Honorario (MXN)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                    className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                    Estado
                  </label>
                  <LuxurySelect
                    value={formData.status}
                    onChange={(val) => setFormData({ ...formData, status: val as any })}
                    className="!py-2.5 text-xs"
                    options={[
                      { value: 'Activo', label: 'Activo' },
                      { value: 'Inactivo', label: 'Inactivo' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                  Especialidad Técnica
                </label>
                <input
                  type="text"
                  placeholder="Ej: Estructuras Truss, Candelabros, Iluminación DMX..."
                  value={formData.specialty}
                  onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>
                  URL de Foto (Opcional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.avatar}
                  onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-5 py-2.5 rounded-full text-xs font-semibold ${ui.inner} ${ui.heading}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2.5 rounded-full text-xs font-bold transition-transform hover:scale-[1.02] ${
                    isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                  }`}
                >
                  {editingEmployee ? 'Guardar Cambios' : 'Registrar Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: ASIGNAR CUADRILLA A EVENTO
         ===================================================================== */}
      {assigningEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className={`w-full max-w-lg rounded-[28px] p-6 sm:p-7 ${ui.card} staff-pop-in space-y-4 max-h-[85vh] overflow-y-auto no-scrollbar`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className={`text-base font-bold ${ui.heading}`}>Asignar Cuadrilla</h3>
                <p className={`text-xs truncate ${ui.muted}`}>{assigningEvent.title}</p>
              </div>
              <button
                onClick={() => setAssigningEvent(null)}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${ui.inner} ${ui.heading}`}
              >
                <Icons.X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {employees.map((emp) => {
                const isAssigned = (assigningEvent.assignedTeam || []).includes(emp.name);
                return (
                  <div
                    key={emp.id}
                    onClick={() => toggleStaffInEvent(assigningEvent.id, emp.name)}
                    className={`p-3 rounded-2xl flex items-center justify-between cursor-pointer transition-all duration-200 ${
                      isAssigned
                        ? isDark
                          ? 'bg-[#FACC15] text-[#1F1F23]'
                          : 'bg-[#1F1F23] text-white'
                        : `${ui.inner} hover:opacity-90`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={emp.avatar || DEFAULT_AVATARS[emp.department]}
                        alt={emp.name}
                        className="w-9 h-9 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{emp.name}</div>
                        <div
                          className={`text-[11px] truncate ${
                            isAssigned
                              ? isDark
                                ? 'text-[#1F1F23]/75'
                                : 'text-white/75'
                              : ui.muted
                          }`}
                        >
                          {emp.role} • {emp.department}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold shrink-0 flex items-center gap-1 ${
                        isAssigned
                          ? isDark
                            ? 'bg-[#1F1F23] text-white'
                            : 'bg-[#FACC15] text-[#1F1F23]'
                          : `${isDark ? 'bg-white/10 text-white' : 'bg-white text-[#1F1F23]'}`
                      }`}
                    >
                      {isAssigned ? (
                        <>
                          <Icons.Check size={11} /> Asignado
                        </>
                      ) : (
                        '+ Asignar'
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setAssigningEvent(null)}
                className={`px-6 py-2.5 rounded-full text-xs font-bold ${
                  isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white'
                }`}
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPortal;
