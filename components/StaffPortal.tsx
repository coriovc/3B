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
  DB_CHANGE_EVENT 
} from '../services/database';

import { useTheme } from './ThemeContext';

const formatCurrency = (amount: number) => 
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount);

// Avatares por defecto según departamento
const DEFAULT_AVATARS: Record<string, string> = {
  'Diseño': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  'Operaciones': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  'Técnica': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
  'Administración': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
};

export const StaffPortal: React.FC = () => {
  // Tema Global: Claro u Oscuro sincronizado en toda la app
  const { theme, isDark, toggleTheme } = useTheme();

  // Estados de datos
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [activeTab, setActiveTab] = useState<'directorio' | 'eventos' | 'turnos'>('directorio');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('Todos');
  const [selectedStatus, setSelectedStatus] = useState<string>('Todos');

  // Modal de Crear / Editar Empleado
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  // Modal para Asignar Staff a un Evento
  const [assigningEvent, setAssigningEvent] = useState<EventItem | null>(null);

  // Form State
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
    avatar: ''
  });

  // Carga reactiva de datos
  const loadData = () => {
    setEmployees(getEmployees());
    setEvents(getEvents());
  };

  useEffect(() => {
    loadData();
    window.addEventListener(DB_CHANGE_EVENT, loadData);
    return () => window.removeEventListener(DB_CHANGE_EVENT, loadData);
  }, []);

  // Manejo de Modal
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
      avatar: ''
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
      avatar: emp.avatar || ''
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
      avatar: formData.avatar.trim() || DEFAULT_AVATARS[formData.department] || DEFAULT_AVATARS['Operaciones']
    };

    saveEmployee(newEmp);
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar a ${name} del equipo de staff?`)) {
      deleteEmployee(id);
    }
  };

  // Asignar o Desasignar personal de un evento
  const toggleStaffInEvent = (eventName: string, empName: string) => {
    const ev = events.find(e => e.title === eventName || e.id === eventName);
    if (!ev) return;

    const currentTeam = ev.assignedTeam || [];
    const isAssigned = currentTeam.includes(empName);
    const updatedTeam = isAssigned
      ? currentTeam.filter(name => name !== empName)
      : [...currentTeam, empName];

    const updatedEvent: EventItem = {
      ...ev,
      assignedTeam: updatedTeam
    };

    saveEvent(updatedEvent);
    if (assigningEvent && assigningEvent.id === ev.id) {
      setAssigningEvent(updatedEvent);
    }
  };

  // Métricas y filtrado
  const activeStaffCount = employees.filter(e => e.status === 'Activo').length;
  const totalPayroll = employees.reduce((acc, curr) => acc + (curr.salary || 0), 0);
  
  // Eventos próximos que tienen staff asignado
  const upcomingEventsWithStaff = events.filter(e => (e.assignedTeam && e.assignedTeam.length > 0));

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesSearch = 
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.specialty && emp.specialty.toLowerCase().includes(searchTerm.toLowerCase())) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDept = selectedDept === 'Todos' || emp.department === selectedDept;
      const matchesStatus = selectedStatus === 'Todos' || emp.status === selectedStatus;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [employees, searchTerm, selectedDept, selectedStatus]);

  // Variables de estilo dinámicas según Light / Dark Mode
  const themeClasses = {
    // Fondo general del contenedor
    container: isDark 
      ? 'bg-[#05080F] text-slate-100' 
      : 'bg-[#F8FAFC] text-slate-800',
    // Tarjetas principales
    card: isDark
      ? 'bg-white/[0.025] border border-gold/15 shadow-2xl backdrop-blur-xl'
      : 'bg-white border border-slate-200/90 shadow-md shadow-slate-200/60',
    // Sub-tarjetas
    subCard: isDark
      ? 'bg-white/[0.02] border border-gold/10'
      : 'bg-slate-50 border border-slate-200',
    // Títulos de alto impacto
    heading: isDark
      ? 'text-white'
      : 'text-slate-900',
    // Texto secundario
    muted: isDark
      ? 'text-slate-400'
      : 'text-slate-500',
    // Botones neutros
    neutralBtn: isDark
      ? 'bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white border border-gold/15'
      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border border-slate-300',
    // Inputs
    input: isDark
      ? 'bg-[#070b14] border-gold/20 text-white placeholder-slate-500 focus:border-gold'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-gold',
    // Pill activo
    pillActive: isDark
      ? 'bg-gold text-black shadow-lg shadow-gold/20 font-bold'
      : 'bg-gold text-black shadow-md font-bold',
    // Pill inactivo
    pillInactive: isDark
      ? 'bg-white/[0.03] text-slate-400 hover:bg-white/[0.06] hover:text-white'
      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
    // Divisor
    divider: isDark
      ? 'border-gold/10'
      : 'border-slate-200',
  };

  return (
    <div className={`space-y-8 animate-fade-in-up transition-colors duration-300 p-2 sm:p-4 rounded-3xl ${themeClasses.container}`}>
      {/* =========================================================================
          CABECERA PRINCIPAL CON BOTÓN DE MODO CLARO / OSCURO & AGREGAR MIEMBRO
          ========================================================================= */}
      <div className={`p-6 sm:p-8 rounded-3xl ${themeClasses.card} flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-full bg-gold/15 text-gold border border-gold/30">
              Operaciones & Montajes 3B
            </span>
            <span className={`text-xs ${themeClasses.muted} flex items-center gap-1`}>
              <Icons.ShieldCheck size={13} className="text-emerald-400" />
              Equipo Oficial
            </span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight luxury-font ${themeClasses.heading}`}>
            Portal del <span className="text-gold">Staff & Operaciones</span>
          </h1>
          <p className={`text-xs sm:text-sm font-light ${themeClasses.muted}`}>
            Control central de personal técnico, floristas, jefes de montaje y cuadrillas de eventos en vivo.
          </p>
        </div>

        {/* Acciones de Cabecera: Toggle de Tema + Agregar Personal */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* BOTÓN MODO CLARO / MODO OSCURO */}
          <button
            onClick={toggleTheme}
            title={isDark ? "Cambiar a Modo Claro (Para montajes de día)" : "Cambiar a Modo Oscuro"}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
              isDark 
                ? 'bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 border border-amber-400/30 shadow-lg shadow-amber-400/5' 
                : 'bg-slate-900 text-amber-300 hover:bg-slate-800 shadow-md'
            }`}
          >
            {isDark ? (
              <>
                <Icons.Sun size={16} className="text-amber-400 animate-spin-slow" />
                <span>Modo Claro</span>
              </>
            ) : (
              <>
                <Icons.Moon size={16} className="text-indigo-300" />
                <span>Modo Oscuro</span>
              </>
            )}
          </button>

          {/* BOTÓN REGISTRAR NUEVO STAFF */}
          <button
            onClick={handleOpenCreate}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-gold hover:bg-[#d6b26b] text-black font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-gold/25 hover:scale-102"
          >
            <Icons.UserPlus size={16} />
            <span>Nuevo Colaborador</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          TARJETAS KPI - ESTADÍSTICAS DEL PERSONAL
          ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Personal Total Activo */}
        <div className={`p-5 rounded-2xl ${themeClasses.card} flex items-center justify-between`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted} block`}>
              Colaboradores Activos
            </span>
            <div className={`text-2xl font-bold mt-1 ${themeClasses.heading}`}>
              {activeStaffCount} <span className="text-xs text-slate-500 font-normal">/ {employees.length}</span>
            </div>
            <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 mt-1">
              <Icons.CheckCircle2 size={12} /> Listos para llamado
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gold/15 text-gold flex items-center justify-center border border-gold/30">
            <Icons.Users size={22} />
          </div>
        </div>

        {/* KPI 2: Eventos Asignados */}
        <div className={`p-5 rounded-2xl ${themeClasses.card} flex items-center justify-between`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted} block`}>
              Eventos con Cuadrilla
            </span>
            <div className={`text-2xl font-bold mt-1 ${themeClasses.heading}`}>
              {upcomingEventsWithStaff.length}
            </div>
            <span className="text-[11px] text-gold font-medium flex items-center gap-1 mt-1">
              <Icons.Sparkles size={12} /> Producciones activas
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-400 flex items-center justify-center border border-blue-500/30">
            <Icons.CalendarCheck size={22} />
          </div>
        </div>

        {/* KPI 3: Nómina / Honorarios Mensuales */}
        <div className={`p-5 rounded-2xl ${themeClasses.card} flex items-center justify-between`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted} block`}>
              Nómina & Honorarios
            </span>
            <div className="text-xl sm:text-2xl font-bold mt-1 text-gold truncate">
              {formatCurrency(totalPayroll)}
            </div>
            <span className={`text-[11px] ${themeClasses.muted} font-medium flex items-center gap-1 mt-1`}>
              <Icons.BadgeDollarSign size={12} /> Equipo de producción
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <Icons.DollarSign size={22} />
          </div>
        </div>

        {/* KPI 4: Departamentos */}
        <div className={`p-5 rounded-2xl ${themeClasses.card} flex items-center justify-between`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted} block`}>
              Departamentos
            </span>
            <div className={`text-2xl font-bold mt-1 ${themeClasses.heading}`}>
              4 Áreas
            </div>
            <span className={`text-[11px] ${themeClasses.muted} font-medium flex items-center gap-1 mt-1`}>
              Diseño, Montaje, Luz, Protocolo
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center border border-purple-500/30">
            <Icons.Layers size={22} />
          </div>
        </div>
      </div>

      {/* =========================================================================
          PESTAÑAS DE NAVEGACIÓN DEL PORTAL
          ========================================================================= */}
      <div className={`p-2 rounded-2xl ${themeClasses.card} flex flex-wrap gap-2`}>
        <button
          onClick={() => setActiveTab('directorio')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'directorio' ? themeClasses.pillActive : themeClasses.pillInactive
          }`}
        >
          <Icons.Users size={15} />
          <span>Directorio del Staff ({employees.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('eventos')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'eventos' ? themeClasses.pillActive : themeClasses.pillInactive
          }`}
        >
          <Icons.CalendarCheck size={15} />
          <span>Asignación en Eventos ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('turnos')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'turnos' ? themeClasses.pillActive : themeClasses.pillInactive
          }`}
        >
          <Icons.Clock size={15} />
          <span>Cronograma Operativo</span>
        </button>
      </div>

      {/* =========================================================================
          CONTENIDO: PESTAÑA 1 - DIRECTORIO DEL STAFF
          ========================================================================= */}
      {activeTab === 'directorio' && (
        <div className="space-y-6">
          {/* Barra de Filtros y Búsqueda */}
          <div className={`p-4 rounded-2xl ${themeClasses.card} flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4`}>
            {/* Input de Búsqueda */}
            <div className="relative flex-1">
              <Icons.Search className={`absolute left-4 top-1/2 -translate-y-1/2 ${themeClasses.muted}`} size={16} />
              <input
                type="text"
                placeholder="Buscar colaborador por nombre, cargo o especialidad..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-11 pr-4 py-2.5 rounded-xl text-xs transition-all border outline-none ${themeClasses.input}`}
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${themeClasses.muted} hover:text-gold`}
                >
                  <Icons.X size={14} />
                </button>
              )}
            </div>

            {/* Filtro por Departamento */}
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted} hidden sm:inline`}>
                Área:
              </span>
              {['Todos', 'Diseño', 'Operaciones', 'Técnica', 'Administración'].map((dept) => (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    selectedDept === dept ? themeClasses.pillActive : themeClasses.pillInactive
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>

            {/* Filtro por Estado */}
            <div className="flex items-center gap-1.5 border-l pl-3 border-gold/10">
              {['Todos', 'Activo', 'Inactivo'].map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStatus(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    selectedStatus === st
                      ? 'bg-gold/20 text-gold border border-gold/40'
                      : `${themeClasses.muted} hover:text-gold`
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Grid de Tarjetas del Staff */}
          {filteredEmployees.length === 0 ? (
            <div className={`p-12 text-center rounded-3xl ${themeClasses.card} space-y-3`}>
              <Icons.UserX className="mx-auto text-gold/40" size={48} />
              <h3 className={`text-base font-bold ${themeClasses.heading}`}>No se encontraron colaboradores</h3>
              <p className={`text-xs ${themeClasses.muted}`}>Intenta cambiar los términos de búsqueda o filtros aplicados.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredEmployees.map((emp) => {
                // Eventos donde este colaborador está asignado
                const assignedEvents = events.filter(e => e.assignedTeam && e.assignedTeam.includes(emp.name));

                // Color del badge de departamento
                const deptBadgeColor = 
                  emp.department === 'Diseño' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                  emp.department === 'Técnica' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                  emp.department === 'Operaciones' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

                return (
                  <div 
                    key={emp.id}
                    className={`rounded-3xl p-6 ${themeClasses.card} transition-all hover:scale-[1.01] flex flex-col justify-between space-y-5`}
                  >
                    {/* Parte superior: Avatar, Info, Badges */}
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div className="relative">
                            <img
                              src={emp.avatar || DEFAULT_AVATARS[emp.department] || DEFAULT_AVATARS['Operaciones']}
                              alt={emp.name}
                              className="w-14 h-14 rounded-2xl object-cover border border-gold/25 shadow-md shadow-black/20"
                            />
                            <span 
                              title={emp.status}
                              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 ${
                                isDark ? 'border-[#05080F]' : 'border-white'
                              } ${emp.status === 'Activo' ? 'bg-emerald-500' : 'bg-slate-500'}`} 
                            />
                          </div>
                          <div>
                            <h3 className={`font-bold text-base ${themeClasses.heading} leading-tight`}>
                              {emp.name}
                            </h3>
                            <span className="text-xs text-gold font-medium block mt-0.5">
                              {emp.role}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold inline-block mt-1.5 ${deptBadgeColor}`}>
                              {emp.department}
                            </span>
                          </div>
                        </div>

                        {/* Botones de Acción: Editar / Eliminar */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(emp)}
                            title="Editar información"
                            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                              isDark ? 'bg-white/[0.04] text-slate-400 hover:text-gold hover:bg-white/[0.08]' : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                            }`}
                          >
                            <Icons.Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(emp.id, emp.name)}
                            title="Eliminar colaborador"
                            className="w-8 h-8 rounded-xl flex items-center justify-center bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                          >
                            <Icons.Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Especialidad / Notas */}
                      <div className={`p-3 rounded-2xl ${themeClasses.subCard} space-y-1.5`}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`font-semibold ${themeClasses.muted} flex items-center gap-1`}>
                            <Icons.Sparkles size={12} className="text-gold" />
                            Especialidad:
                          </span>
                          <span className={`font-medium ${themeClasses.heading} truncate max-w-[170px]`}>
                            {emp.specialty || 'Montajes Generales'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`font-semibold ${themeClasses.muted} flex items-center gap-1`}>
                            <Icons.BadgePercent size={12} className="text-emerald-400" />
                            Honorario / Salario:
                          </span>
                          <span className="font-bold text-gold">
                            {formatCurrency(emp.salary)}
                          </span>
                        </div>
                      </div>

                      {/* Eventos asignados */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-[10px] uppercase font-bold tracking-wider ${themeClasses.muted}`}>
                            Asignaciones ({assignedEvents.length})
                          </span>
                          {assignedEvents.length > 0 && (
                            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                              <Icons.Check size={11} /> Confirmado
                            </span>
                          )}
                        </div>
                        {assignedEvents.length === 0 ? (
                          <p className={`text-xs ${themeClasses.muted} italic`}>Sin eventos asignados este mes.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-24 overflow-y-auto no-scrollbar">
                            {assignedEvents.map(e => (
                              <div 
                                key={e.id}
                                className={`px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between ${
                                  isDark ? 'bg-gold/[0.04] border border-gold/15' : 'bg-amber-50 border border-amber-200/70'
                                }`}
                              >
                                <span className={`font-semibold truncate max-w-[190px] ${isDark ? 'text-white' : 'text-slate-800'}`}>
                                  {e.title}
                                </span>
                                <span className="text-[10px] text-gold font-bold">{e.date}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Parte inferior: Contactos Directos */}
                    <div className={`pt-3 border-t ${themeClasses.divider} flex items-center justify-between gap-2`}>
                      <button
                        onClick={() => {
                          const cleanPhone = emp.phone.replace(/[^0-9]/g, '');
                          const msg = encodeURIComponent(`Hola ${emp.name}, te contacto desde la coordinación de 3B Decoraciones.`);
                          window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white text-xs font-semibold transition-all"
                        title="Escribir por WhatsApp"
                      >
                        <Icons.MessageSquare size={14} />
                        <span>WhatsApp</span>
                      </button>

                      <a
                        href={`tel:${emp.phone}`}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                          isDark ? 'bg-white/[0.04] text-slate-300 hover:text-gold hover:bg-white/[0.08]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                        title={`Llamar a ${emp.name}`}
                      >
                        <Icons.PhoneCall size={14} />
                      </a>

                      <a
                        href={`mailto:${emp.email}`}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                          isDark ? 'bg-white/[0.04] text-slate-300 hover:text-gold hover:bg-white/[0.08]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                        title={`Enviar correo a ${emp.email}`}
                      >
                        <Icons.Mail size={14} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          CONTENIDO: PESTAÑA 2 - ASIGNACIÓN DE STAFF EN EVENTOS
          ========================================================================= */}
      {activeTab === 'eventos' && (
        <div className="space-y-6">
          <div className={`p-6 rounded-3xl ${themeClasses.card} space-y-4`}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className={`text-lg font-bold ${themeClasses.heading}`}>
                  Control de Asignaciones por Evento
                </h3>
                <p className={`text-xs ${themeClasses.muted}`}>
                  Asigna y organiza los miembros de tu equipo para cada montaje, boda o gala corporativa.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {events.map((ev) => {
                const team = ev.assignedTeam || [];
                return (
                  <div 
                    key={ev.id}
                    className={`p-5 rounded-2xl ${themeClasses.subCard} flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4`}
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/30">
                          {ev.theme || 'Decoración de Lujo'}
                        </span>
                        <span className={`text-xs font-semibold ${themeClasses.muted}`}>
                          {ev.date} • {ev.location}
                        </span>
                      </div>
                      <h4 className={`text-base font-bold ${themeClasses.heading}`}>
                        {ev.title}
                      </h4>
                      <p className={`text-xs ${themeClasses.muted}`}>
                        Cliente: <strong className={themeClasses.heading}>{ev.clientName}</strong> • Presupuesto: <strong className="text-gold">{formatCurrency(ev.budget)}</strong>
                      </p>

                      {/* Lista de Miembros Asignados */}
                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        <span className={`text-[11px] font-semibold ${themeClasses.muted}`}>Equipo asignado:</span>
                        {team.length === 0 ? (
                          <span className="text-xs text-rose-400 italic">Sin personal asignado aún</span>
                        ) : (
                          team.map(member => (
                            <span 
                              key={member}
                              className={`text-xs font-medium px-2.5 py-1 rounded-xl flex items-center gap-1.5 ${
                                isDark ? 'bg-white/[0.04] text-white border border-gold/20' : 'bg-white text-slate-800 border border-slate-300 shadow-sm'
                              }`}
                            >
                              <Icons.UserCheck size={12} className="text-gold" />
                              <span>{member}</span>
                              <button
                                onClick={() => toggleStaffInEvent(ev.id, member)}
                                title="Quitar de este evento"
                                className="text-slate-400 hover:text-rose-400 ml-1"
                              >
                                <Icons.X size={11} />
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Botón de Gestión Rápida */}
                    <button
                      onClick={() => setAssigningEvent(ev)}
                      className="px-4 py-2.5 rounded-xl bg-gold/15 hover:bg-gold text-gold hover:text-black border border-gold/30 font-bold text-xs transition-all flex items-center gap-2"
                    >
                      <Icons.UserPlus size={14} />
                      <span>Gestionar Cuadrilla ({team.length})</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CONTENIDO: PESTAÑA 3 - CRONOGRAMA OPERATIVO
          ========================================================================= */}
      {activeTab === 'turnos' && (
        <div className={`p-6 sm:p-8 rounded-3xl ${themeClasses.card} space-y-6`}>
          <div className="space-y-1">
            <h3 className={`text-lg font-bold ${themeClasses.heading}`}>
              Cronograma Operativo & Despliegues Semanales
            </h3>
            <p className={`text-xs ${themeClasses.muted}`}>
              Planificación de traslados, horarios de descarga y montaje para el personal técnico.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`p-5 rounded-2xl ${themeClasses.subCard} space-y-3`}>
              <div className="flex items-center gap-2 text-gold font-bold text-xs uppercase tracking-wider">
                <Icons.Truck size={16} />
                <span>Fase 1: Logística & Descarga</span>
              </div>
              <p className={`text-xs ${themeClasses.muted}`}>
                Coordinado por Marcos Silva. Arribo de camiones 5 horas antes del evento. Despliegue de tarimas, estructuras de truss y cableado perimetral.
              </p>
            </div>

            <div className={`p-5 rounded-2xl ${themeClasses.subCard} space-y-3`}>
              <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase tracking-wider">
                <Icons.Sparkles size={16} />
                <span>Fase 2: Arte Floral & Ambientación</span>
              </div>
              <p className={`text-xs ${themeClasses.muted}`}>
                Coordinado por Elena Rostova. Montaje de centros de mesa imperiales, senderos florales hidropónicos y arcos ceremoniales.
              </p>
            </div>

            <div className={`p-5 rounded-2xl ${themeClasses.subCard} space-y-3`}>
              <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
                <Icons.Zap size={16} />
                <span>Fase 3: Iluminación & Efectos</span>
              </div>
              <p className={`text-xs ${themeClasses.muted}`}>
                Coordinado por Roberto Gómez. Pruebas de cabezales robóticos DMX, efectos de humo bajo (dry ice) y chisperos de titanio frío.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CREAR / EDITAR MIEMBRO DEL STAFF
          ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in-up">
          <div className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 ${themeClasses.card} shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto no-scrollbar`}>
            {/* Header Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-gold/15">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gold/15 text-gold flex items-center justify-center border border-gold/30">
                  <Icons.UserCheck size={20} />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${themeClasses.heading}`}>
                    {editingEmployee ? 'Editar Colaborador' : 'Nuevo Colaborador del Staff'}
                  </h3>
                  <p className={`text-xs ${themeClasses.muted}`}>
                    Completa la ficha técnica para el registro en base de datos.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className={`p-2 rounded-xl transition-all ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-600 hover:text-black hover:bg-slate-200'
                }`}
              >
                <Icons.X size={18} />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Marcos Silva"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Cargo o Puesto *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Jefe de Montaje"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Departamento
                  </label>
                  <LuxurySelect
                    value={formData.department}
                    onChange={(val) => setFormData({ ...formData, department: val as any })}
                    className="!py-2.5 text-xs"
                    options={[
                      { value: 'Operaciones', label: 'Operaciones (Montaje)' },
                      { value: 'Diseño', label: 'Diseño (Floristería & 3D)' },
                      { value: 'Técnica', label: 'Técnica (Luces & Audio)' },
                      { value: 'Administración', label: 'Administración & Protocolo' }
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+58 412 123 4567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="marcos@3bdecoraciones.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Salario / Honorario (MXN)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="25000"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                    Estado
                  </label>
                  <LuxurySelect
                    value={formData.status}
                    onChange={(val) => setFormData({ ...formData, status: val as any })}
                    className="!py-2.5 text-xs"
                    options={[
                      { value: 'Activo', label: 'Activo (Disponible)' },
                      { value: 'Inactivo', label: 'Inactivo' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                  Especialidad Técnica / Destrezas
                </label>
                <input
                  type="text"
                  placeholder="Ej: Estructuras Truss, Candelabros, Iluminación DMX..."
                  value={formData.specialty}
                  onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                  URL de Foto / Avatar (Opcional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.avatar}
                  onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${themeClasses.heading}`}>
                  Notas Operativas
                </label>
                <textarea
                  rows={2}
                  placeholder="Observaciones de seguridad, certificaciones o disponibilidad..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl text-xs border outline-none ${themeClasses.input}`}
                />
              </div>

              {/* Botones del Modal */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-gold/15">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold ${themeClasses.neutralBtn}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gold hover:bg-[#d6b26b] text-black font-bold text-xs uppercase tracking-wider shadow-lg shadow-gold/20"
                >
                  {editingEmployee ? 'Actualizar Colaborador' : 'Guardar en Base de Datos'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: GESTIONAR ASIGNACIÓN DE STAFF EN UN EVENTO ESPECÍFICO
          ========================================================================= */}
      {assigningEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in-up">
          <div className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 ${themeClasses.card} shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto no-scrollbar`}>
            <div className="flex items-center justify-between pb-3 border-b border-gold/15">
              <div>
                <h3 className={`text-base font-bold ${themeClasses.heading}`}>
                  Asignar Cuadrilla al Evento
                </h3>
                <p className="text-xs text-gold font-medium truncate max-w-[280px]">
                  {assigningEvent.title}
                </p>
              </div>
              <button
                onClick={() => setAssigningEvent(null)}
                className={`p-2 rounded-xl transition-all ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-600 hover:text-black hover:bg-slate-200'
                }`}
              >
                <Icons.X size={18} />
              </button>
            </div>

            <p className={`text-xs ${themeClasses.muted}`}>
              Haz clic en cada colaborador para agregarlo o removerlo de la cuadrilla técnica para este evento:
            </p>

            <div className="space-y-2">
              {employees.map(emp => {
                const isAssigned = (assigningEvent.assignedTeam || []).includes(emp.name);
                return (
                  <div
                    key={emp.id}
                    onClick={() => toggleStaffInEvent(assigningEvent.id, emp.name)}
                    className={`p-3 rounded-2xl flex items-center justify-between cursor-pointer transition-all border ${
                      isAssigned 
                        ? 'bg-gold/15 border-gold text-white font-semibold' 
                        : `${themeClasses.subCard} hover:border-gold/40`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img 
                        src={emp.avatar || DEFAULT_AVATARS[emp.department]} 
                        alt={emp.name}
                        className="w-9 h-9 rounded-xl object-cover" 
                      />
                      <div>
                        <div className={`text-xs font-bold ${isAssigned ? 'text-gold' : themeClasses.heading}`}>
                          {emp.name}
                        </div>
                        <div className={`text-[11px] ${themeClasses.muted}`}>
                          {emp.role} • {emp.department}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAssigned ? (
                        <span className="px-2.5 py-1 rounded-lg bg-gold text-black text-[10px] font-bold flex items-center gap-1">
                          <Icons.Check size={11} /> Asignado
                        </span>
                      ) : (
                        <span className={`px-2.5 py-1 rounded-lg ${themeClasses.neutralBtn} text-[10px] font-semibold`}>
                          + Asignar
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-gold/15 flex justify-end">
              <button
                onClick={() => setAssigningEvent(null)}
                className="px-6 py-2.5 rounded-xl bg-gold hover:bg-[#d6b26b] text-black font-bold text-xs uppercase tracking-wider"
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
