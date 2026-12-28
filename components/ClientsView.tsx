import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { Client, EventItem, Quotation } from '../types';
import { GlassCard, GoldButton, LuxuryHeading, LuxurySelect } from './UI';
import { MaterialIcon } from './MaterialIcon';
import { ClientModal } from './ClientModal';
import { 
  getClients, 
  deleteClient, 
  getEvents, 
  saveEvent,
  getQuotations, 
  saveQuotation,
  addActivityLog,
  DB_CHANGE_EVENT 
} from '../services/database';

const formatCurrency = (amount: number) => 
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount);

export const ClientsView: React.FC = () => {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [allQuotations, setAllQuotations] = useState<Quotation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('Todos');

  // Modales
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  const [selectedClientDetail, setSelectedClientDetail] = useState<Client | null>(null);
  const [deleteConfirmClient, setDeleteConfirmClient] = useState<Client | null>(null);
  const [quickQuoteOpen, setQuickQuoteOpen] = useState(false);
  const [quickEventOpen, setQuickEventOpen] = useState(false);

  const [quickQuoteForm, setQuickQuoteForm] = useState({
    eventType: 'Boda',
    eventDate: '',
    description: 'Decoración Integral & Diseño Floral',
    amount: '150000'
  });

  const [quickEventForm, setQuickEventForm] = useState({
    title: '',
    date: '',
    location: '',
    theme: 'Boda',
    guestCount: '120',
    budget: '150000',
    notes: ''
  });

  // Carga reactiva de clientes y cotizaciones
  const loadData = () => {
    const freshClients = getClients();
    setClients(freshClients);
    setAllQuotations(getQuotations());
    setSelectedClientDetail((prev) =>
      prev ? freshClients.find((c) => c.id === prev.id) || null : null
    );
  };

  useEffect(() => {
    loadData();
    window.addEventListener(DB_CHANGE_EVENT, loadData);
    return () => {
      window.removeEventListener(DB_CHANGE_EVENT, loadData);
    };
  }, []);

  // Clientes filtrados
  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.company && c.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      (c.city && c.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.eventInterest.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterType === 'Todos') return true;
    if (filterType === 'Activos') return c.status === 'Activo';
    if (filterType === 'Prospectos') return c.status === 'Prospecto';
    if (filterType === 'Empresas') return c.type === 'Empresa';
    if (filterType === 'Bodas') return c.eventInterest === 'Boda';
    if (filterType === 'XV Años') return c.eventInterest === 'XV Años';
    if (filterType === 'Corporativo') return c.eventInterest === 'Corporativo';

    return true;
  });

  const handleDelete = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`¿Estás seguro de eliminar al cliente "${name}"? Esta acción no se puede deshacer.`)) {
      deleteClient(id);
      if (selectedClientDetail?.id === id) {
        setSelectedClientDetail(null);
      }
    }
  };

  const handleEdit = (client: Client, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/dashboard/clients/edit/${client.id}`);
  };

  // Obtener eventos y cotizaciones asociadas para el cliente seleccionado
  const clientEvents: EventItem[] = selectedClientDetail 
    ? getEvents().filter(e => e.clientId === selectedClientDetail.id || e.clientEmail === selectedClientDetail.email)
    : [];

  const clientQuotations: Quotation[] = selectedClientDetail 
    ? getQuotations().filter(q => q.clientId === selectedClientDetail.id || q.clientEmail === selectedClientDetail.email)
    : [];

  const getClientIconName = (client: Client) => {
    if (client.type === 'Empresa') return 'apartment';
    if (client.gender === 'Femenino') return 'woman';
    if (client.gender === 'Masculino') return 'man';
    return 'person';
  };

  const renderClientCard = (client: Client) => {
    const initials = client.name
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    const activeQuotesCount = allQuotations.filter(
      q =>
        (q.clientId === client.id ||
          (q.clientEmail && q.clientEmail.toLowerCase() === client.email.toLowerCase()) ||
          q.clientName.toLowerCase() === client.name.toLowerCase()) &&
        q.status !== 'Cancelled'
    ).length;

    const entityLabel =
      client.company && client.company.trim().length > 0
        ? client.company
        : 'Personal';

    return (
      <div
        key={client.id}
        onClick={() => setSelectedClientDetail(client)}
        className="cursor-pointer transition-all duration-300 group rounded-[24px] p-4 sm:p-5 bg-white ring-1 ring-black/[0.05] shadow-[0_8px_24px_-10px_rgba(17,24,39,0.08)] hover:-translate-y-1 staff-fade-up"
      >
        {/* Fila superior estilo tarjeta compacta */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-[18px] bg-[#1F1F23] text-[#FACC15] flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-105 shrink-0">
            <Icons.User size={28} />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-lg text-[#1F1F23] leading-tight truncate">
              {client.name}
            </h4>
            <p className="text-xs text-[#7A766E] truncate mt-0.5">
              {entityLabel}
            </p>

            <div className="flex items-center justify-between mt-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedClientDetail(client);
                }}
                className="px-4 py-1 rounded-full bg-[#1F1F23] text-white text-[11px] font-bold tracking-wide hover:opacity-90 transition-all"
              >
                VER
              </button>
              <Icons.ArrowUpRight
                size={16}
                className="text-[#7A766E] group-hover:text-[#1F1F23] transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Fila inferior compacta: Cotizaciones activas + métricas */}
        <div className="mt-4 pt-3 border-t border-black/[0.06] grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#7A766E]">
              Cotizaciones
            </div>
            <div className="text-sm font-extrabold text-[#1F1F23] mt-0.5">
              {activeQuotesCount}
            </div>
            <div className="text-[10px] font-semibold text-[#7A766E]">
              {activeQuotesCount > 0 ? 'Activas' : 'Ninguna'}
            </div>
          </div>

          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#7A766E]">
              Eventos
            </div>
            <div className="text-sm font-extrabold text-[#1F1F23] mt-0.5">
              {client.eventsCount || 0}
            </div>
            <div className="text-[10px] font-semibold text-[#7A766E]">
              {client.eventInterest || 'General'}
            </div>
          </div>

          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#7A766E]">
              Estado
            </div>
            <div className="mt-1">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  client.status === 'Activo'
                    ? 'bg-[#FACC15] text-[#1F1F23]'
                    : 'bg-[#F7F4ED] text-[#7A766E]'
                }`}
              >
                {client.status}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleCreateQuickQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientDetail) return;
    const total = Number(quickQuoteForm.amount) || 0;
    const newQuote: Quotation = {
      id: `QT-${Date.now().toString().slice(-4)}`,
      clientId: selectedClientDetail.id,
      clientName: selectedClientDetail.name,
      clientEmail: selectedClientDetail.email,
      clientPhone: selectedClientDetail.phone,
      eventDate: quickQuoteForm.eventDate,
      eventType: quickQuoteForm.eventType,
      items: [
        {
          id: `ITEM-${Date.now()}`,
          description: quickQuoteForm.description,
          quantity: 1,
          unitPrice: total
        }
      ],
      total,
      status: 'Sent',
      createdAt: new Date().toISOString().split('T')[0]
    };
    saveQuotation(newQuote);
    addActivityLog('Cotizaciones', 'Cotización Rápida Creada', `Folio ${newQuote.id} para ${selectedClientDetail.name}.`, 'success');
    setQuickQuoteOpen(false);
    loadData();
  };

  const handleCreateQuickEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientDetail) return;
    const newEvent: EventItem = {
      id: `EV-${Date.now().toString().slice(-4)}`,
      title: quickEventForm.title.trim() || `${quickEventForm.theme} - ${selectedClientDetail.name}`,
      clientId: selectedClientDetail.id,
      clientName: selectedClientDetail.name,
      clientEmail: selectedClientDetail.email,
      clientPhone: selectedClientDetail.phone,
      date: quickEventForm.date,
      location: quickEventForm.location.trim() || 'Por definir',
      theme: quickEventForm.theme,
      guestCount: Number(quickEventForm.guestCount) || 100,
      budget: Number(quickEventForm.budget) || 0,
      status: 'Pending',
      notes: quickEventForm.notes.trim(),
      assignedTeam: ['Elena Rostova']
    };
    saveEvent(newEvent);
    addActivityLog('Eventos', 'Evento Rápido Creado', `${newEvent.title} (${newEvent.date}) para ${selectedClientDetail.name}.`, 'success');
    setQuickEventOpen(false);
    loadData();
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      {!selectedClientDetail && (
        <>
          {/* Barra superior con Título y Botón Agregar Cliente */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1F23]">
            Gestión de Clientes
          </h1>
          <p className="text-xs sm:text-sm mt-1 text-[#7A766E]">
            Directorio de clientes, preferencias y presupuestos
          </p>
        </div>

        {/* Botón Agregar Nuevo Cliente */}
        <GoldButton
          onClick={() => navigate('/dashboard/clients/new')}
          className="flex items-center gap-2 px-6 py-3 shadow-xl shadow-gold/20"
        >
          <Icons.UserPlus size={18} />
          <span>Agregar Nuevo Cliente</span>
        </GoldButton>
      </div>

      {/* Métricas rápidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <GlassCard className="p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Total Clientes</p>
            <h4 className="text-2xl font-bold text-white mt-1">{clients.length}</h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Icons.Users size={20} />
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Clientes Activos</p>
            <h4 className="text-2xl font-bold text-emerald-400 mt-1">
              {clients.filter(c => c.status === 'Activo').length}
            </h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Icons.CheckCircle2 size={20} />
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Empresas</p>
            <h4 className="text-2xl font-bold text-blue-400 mt-1">
              {clients.filter(c => c.type === 'Empresa').length}
            </h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
            <Icons.Building2 size={20} />
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Presupuesto en Gestión</p>
            <h4 className="text-xl font-bold text-gold mt-1">
              {formatCurrency(clients.reduce((acc, c) => acc + (c.budgetEstimate || 0), 0))}
            </h4>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gold/10 text-gold flex items-center justify-center">
            <Icons.DollarSign size={20} />
          </div>
        </GlassCard>
      </div>

      {/* Buscador y Filtros */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Barra de Búsqueda */}
        <div className="relative w-full md:w-96">
          <Icons.Search size={18} className="absolute left-4 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, empresa, email, teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-2xl glass-input text-white text-sm outline-none transition-all placeholder:text-slate-500"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white"
            >
              <Icons.X size={16} />
            </button>
          )}
        </div>

        {/* Filtros rápidos */}

        <div className="flex bg-white/[0.03] p-1 rounded-2xl items-center overflow-x-auto w-full md:w-auto no-scrollbar">
          {['Todos', 'Activos', 'Prospectos', 'Empresas', 'Bodas', 'XV Años', 'Corporativo'].map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterType(filter)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all uppercase tracking-wider ${
                filterType === filter
                  ? 'bg-gold text-black font-bold shadow-md shadow-gold/25'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
          </div>
        </>
      )}

      {/* GRID DE TARJETAS DE CLIENTES */}
      {filteredClients.length === 0 ? (
        <div className="py-20 text-center rounded-3xl bg-white/[0.02] space-y-4">
          <div className="w-16 h-16 rounded-full bg-white/5 text-slate-500 flex items-center justify-center mx-auto">
            <Icons.Users size={32} />
          </div>
          <h4 className="luxury-font text-xl font-bold text-white">No se encontraron clientes</h4>
          <p className="text-slate-400 text-sm max-w-sm mx-auto font-light">
            No hay registros que coincidan con los filtros seleccionados o tu búsqueda.
          </p>
          <GoldButton 
            onClick={() => {
              setSearchTerm('');
              setFilterType('Todos');
              navigate('/dashboard/clients/new');
            }}
            className="text-xs py-2.5 px-6"
          >
            Registrar Primer Cliente
          </GoldButton>
        </div>
      ) : !selectedClientDetail ? (
        /* MODO CUADRÍCULA COMPLETA (Sin cliente seleccionado) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
          {filteredClients.map((client) => renderClientCard(client))}
        </div>
      ) : (
        /* SUB-SECCIÓN EN TODA LA PANTALLA CON TODA LA INFORMACIÓN DEL CLIENTE */
        <div className="w-full space-y-6 animate-fade-in-up">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setSelectedClientDetail(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/[0.04] hover:bg-gold/15 border border-gold/25 text-xs font-bold uppercase tracking-wider text-gold transition-all"
            >
              <Icons.ArrowLeft size={15} />
              <span>Volver al Directorio de Clientes</span>
            </button>

            <button
              type="button"
              onClick={(e) => handleDelete(selectedClientDetail.id, selectedClientDetail.name, e)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/25 text-xs font-semibold transition-all"
            >
              <Icons.Trash2 size={14} />
              <span>Eliminar Cliente</span>
            </button>
          </div>

          <div className="w-full animate-fade-in-up">
            <div className="liquid-glass rounded-3xl p-6 md:p-8 transition-all duration-500 overflow-hidden">
              {/* Header del Panel Lateral (limpio, sin línea divisoria dura) */}
              <div className="p-6 bg-gradient-to-r from-gold/10 via-transparent to-transparent flex items-start justify-between relative">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-gold/15 text-gold flex items-center justify-center font-bold text-xl shadow-lg flex-shrink-0">
                    <MaterialIcon name={getClientIconName(selectedClientDetail)} size={28} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold text-black">
                        {selectedClientDetail.type}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        selectedClientDetail.status === 'Activo'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {selectedClientDetail.status}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        ID: {selectedClientDetail.id}
                      </span>
                    </div>
                    <h3 className="luxury-font text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                      {selectedClientDetail.name}
                    </h3>
                    {selectedClientDetail.company && (
                      <p className="text-xs sm:text-sm text-gold font-medium mt-0.5 flex items-center gap-1 truncate">
                        <Icons.Briefcase size={12} className="text-gold flex-shrink-0" />
                        <span className="truncate">{selectedClientDetail.company}</span>
                      </p>
                    )}
                  </div>
                </div>

                <button 
                  onClick={() => setSelectedClientDetail(null)}
                  className="w-9 h-9 rounded-full bg-white/[0.04] hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all hover:scale-105 flex-shrink-0"
                  title="Cerrar panel y volver a la cuadrícula"
                >
                  <Icons.X size={18} />
                </button>
              </div>

              {/* Contenido scrolleable con toda la información (superficies limpias sin bordes de caja) */}
              <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-200 text-sm pr-3">
                {/* Tarjetas de contacto y ubicación */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white/[0.025] space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block flex items-center gap-1.5">
                      <Icons.Phone size={13} className="text-gold" />
                      <span>Teléfono / WhatsApp</span>
                    </span>
                    <p className="font-mono text-sm text-white font-semibold">
                      {selectedClientDetail.phone}
                    </p>
                    <button 
                      onClick={() => window.open(`https://wa.me/${selectedClientDetail.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hola ${selectedClientDetail.name}, te contactamos de 3B Decoraciones.`)}`, '_blank')}
                      className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 pt-0.5"
                    >
                      <Icons.MessageSquare size={12} />
                      <span>Abrir en WhatsApp</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.025] space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block flex items-center gap-1.5">
                      <Icons.Mail size={13} className="text-gold" />
                      <span>Correo Electrónico</span>
                    </span>
                    <p className="text-sm text-white truncate font-semibold" title={selectedClientDetail.email}>
                      {selectedClientDetail.email}
                    </p>
                    <a 
                      href={`mailto:${selectedClientDetail.email}`}
                      className="text-[11px] text-blue-400 hover:underline block pt-0.5 truncate"
                    >
                      Enviar correo
                    </a>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.025] space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block flex items-center gap-1.5">
                      <Icons.MapPin size={13} className="text-gold" />
                      <span>Ciudad & Dirección</span>
                    </span>
                    <p className="text-sm text-white font-semibold truncate">
                      {selectedClientDetail.city || 'No especificada'}
                    </p>
                    <p className="text-xs text-slate-400 truncate" title={selectedClientDetail.address || ''}>
                      {selectedClientDetail.address || 'Sin dirección registrada'}
                    </p>
                  </div>
                </div>

                {/* Notas de Decoración y Requerimientos */}
                {selectedClientDetail.notes && (
                  <div className="p-4 rounded-2xl bg-white/[0.025]">
                    <h5 className="text-xs uppercase tracking-wider text-gold font-semibold mb-1.5 flex items-center gap-1.5">
                      <Icons.FileText size={14} />
                      <span>Preferencias & Notas de Decoración</span>
                    </h5>
                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-light">
                      {selectedClientDetail.notes}
                    </p>
                  </div>
                )}

                {/* Historial de Eventos del Cliente */}
                <div>
                  <h5 className="text-xs uppercase tracking-wider text-gold font-semibold mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Icons.CalendarCheck size={14} />
                      <span>Eventos del Cliente ({clientEvents.length})</span>
                    </span>
                    <button 
                      onClick={() => {
                        navigate('/dashboard/events/new');
                      }}
                      className="text-[11px] text-gold hover:underline font-semibold"
                    >
                      + Nuevo Evento
                    </button>
                  </h5>

                  {clientEvents.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-white/[0.015] text-center text-xs text-slate-500">
                      Este cliente aún no tiene eventos agendados.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {clientEvents.map((evt) => (
                        <div key={evt.id} className="p-3.5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.04] transition-colors flex items-center justify-between">
                          <div>
                            <h6 className="font-semibold text-white text-xs sm:text-sm">{evt.title}</h6>
                            <p className="text-[11px] text-slate-400">{evt.date} • {evt.location}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-gold">{formatCurrency(evt.budget)}</span>
                            <span className="block text-[10px] text-emerald-400 font-semibold">{evt.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Historial de Cotizaciones del Cliente */}
                <div>
                  <h5 className="text-xs uppercase tracking-wider text-gold font-semibold mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Icons.FileText size={14} />
                      <span>Cotizaciones Registradas ({clientQuotations.length})</span>
                    </span>
                    <button 
                      onClick={() => {
                        navigate('/dashboard/quotations/new');
                      }}
                      className="text-[11px] text-gold hover:underline font-semibold"
                    >
                      + Nueva Cotización
                    </button>
                  </h5>

                  {clientQuotations.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-white/[0.015] text-center text-xs text-slate-500">
                      No hay cotizaciones para este cliente.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {clientQuotations.map((q) => (
                        <div key={q.id} className="p-3.5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.04] transition-colors flex items-center justify-between">
                          <div>
                            <h6 className="font-semibold text-white text-xs sm:text-sm">Folio: {q.id} • {q.eventType}</h6>
                            <p className="text-[11px] text-slate-400">Fecha: {q.eventDate || 'Por definir'}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-gold">{formatCurrency(q.total)}</span>
                            <span className="block text-[10px] text-amber-400 font-semibold">{q.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer de Acciones: Editar, Eliminar, Nueva Cotización y Nuevo Evento */}
              <div className="p-6 bg-[#05080F]/90 backdrop-blur-md border-t border-gold/15 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setClientToEdit(selectedClientDetail);
                      setIsAddModalOpen(true);
                    }}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-gold hover:bg-gold/10 border border-gold/30 flex items-center gap-1.5 transition-colors"
                  >
                    <MaterialIcon name="edit" size={14} />
                    <span>Editar Cliente</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirmClient(selectedClientDetail)}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-red-400 hover:bg-red-500/15 border border-red-500/30 flex items-center gap-1.5 transition-colors"
                  >
                    <MaterialIcon name="delete" size={14} />
                    <span>Eliminar Cliente</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <GoldButton
                    variant="outline"
                    onClick={() => {
                      setQuickEventForm({
                        title: `${selectedClientDetail.eventInterest || 'Celebración'} - ${selectedClientDetail.name}`,
                        date: new Date().toISOString().split('T')[0],
                        location: selectedClientDetail.city || '',
                        theme: selectedClientDetail.eventInterest || 'Boda',
                        guestCount: '120',
                        budget: String(selectedClientDetail.budgetEstimate || 150000),
                        notes: ''
                      });
                      setQuickEventOpen(true);
                    }}
                    className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <MaterialIcon name="auto_awesome" size={14} />
                    <span>Nuevo Evento</span>
                  </GoldButton>

                  <GoldButton
                    onClick={() => {
                      setQuickQuoteForm({
                        eventType: selectedClientDetail.eventInterest || 'Boda',
                        eventDate: new Date().toISOString().split('T')[0],
                        description: 'Decoración Integral & Diseño Floral',
                        amount: String(selectedClientDetail.budgetEstimate || 150000)
                      });
                      setQuickQuoteOpen(true);
                    }}
                    className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-gold/20"
                  >
                    <MaterialIcon name="description" size={14} />
                    <span>Nueva Cotización</span>
                  </GoldButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA AGREGAR / EDITAR CLIENTE */}
      <ClientModal 
        isOpen={isAddModalOpen} 
        onClose={() => {
          setIsAddModalOpen(false);
          setClientToEdit(null);
        }}
        clientToEdit={clientToEdit}
      />

      {/* MODAL CONFIRMACIÓN ELIMINAR CLIENTE */}
      {deleteConfirmClient &&
        createPortal(
          <div className="fixed inset-0 z-[120] liquid-modal-backdrop flex items-center justify-center p-4" onClick={() => setDeleteConfirmClient(null)}>
            <div className="w-full max-w-md rounded-3xl liquid-glass border border-red-500/40 p-6 text-center space-y-5 animate-smooth-scale" onClick={(e) => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
                <MaterialIcon name="warning" size={28} />
              </div>
              <div>
                <h4 className="luxury-font text-xl font-bold text-white">¿Eliminar Cliente?</h4>
                <p className="text-xs text-slate-300 mt-1">
                  Se eliminará permanentemente a <strong className="text-white">{deleteConfirmClient.name}</strong> del directorio.
                </p>
              </div>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmClient(null)}
                  className="px-5 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5 border border-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteClient(deleteConfirmClient.id);
                    setDeleteConfirmClient(null);
                    setSelectedClientDetail(null);
                  }}
                  className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider"
                >
                  Sí, Eliminar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL DINÁMICO: NUEVA COTIZACIÓN PARA EL CLIENTE */}
      {quickQuoteOpen && selectedClientDetail &&
        createPortal(
          <div className="fixed inset-0 z-[120] liquid-modal-backdrop flex items-center justify-center p-4" onClick={() => setQuickQuoteOpen(false)}>
            <div className="w-full max-w-lg rounded-3xl liquid-glass border border-gold/35 p-6 sm:p-8 space-y-5 animate-smooth-scale" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gold tracking-widest">Nueva Cotización</span>
                  <h4 className="luxury-font text-2xl font-bold text-white">{selectedClientDetail.name}</h4>
                </div>
                <button onClick={() => setQuickQuoteOpen(false)} className="text-slate-400 hover:text-white">
                  <MaterialIcon name="close" size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateQuickQuote} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Tipo de Evento</label>
                    <LuxurySelect
                      value={quickQuoteForm.eventType}
                      onChange={(val) => setQuickQuoteForm({ ...quickQuoteForm, eventType: val })}
                      options={['Boda', 'XV Años', 'Corporativo', 'Aniversario', 'Graduación', 'Otro']}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Fecha del Evento</label>
                    <input
                      type="date"
                      value={quickQuoteForm.eventDate}
                      onChange={(e) => setQuickQuoteForm({ ...quickQuoteForm, eventDate: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Concepto / Servicio Principal *</label>
                  <input
                    required
                    type="text"
                    value={quickQuoteForm.description}
                    onChange={(e) => setQuickQuoteForm({ ...quickQuoteForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Monto Total ($) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={quickQuoteForm.amount}
                    onChange={(e) => setQuickQuoteForm({ ...quickQuoteForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-mono text-gold font-bold outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setQuickQuoteOpen(false)} className="px-4 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5">
                    Cancelar
                  </button>
                  <GoldButton type="submit" className="px-6 py-2.5 text-xs">
                    Guardar Cotización
                  </GoldButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL DINÁMICO: NUEVO EVENTO PARA EL CLIENTE */}
      {quickEventOpen && selectedClientDetail &&
        createPortal(
          <div className="fixed inset-0 z-[120] liquid-modal-backdrop flex items-center justify-center p-4" onClick={() => setQuickEventOpen(false)}>
            <div className="w-full max-w-lg rounded-3xl liquid-glass border border-gold/35 p-6 sm:p-8 space-y-5 animate-smooth-scale" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gold tracking-widest">Nuevo Evento</span>
                  <h4 className="luxury-font text-2xl font-bold text-white">{selectedClientDetail.name}</h4>
                </div>
                <button onClick={() => setQuickEventOpen(false)} className="text-slate-400 hover:text-white">
                  <MaterialIcon name="close" size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateQuickEvent} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Título del Evento *</label>
                  <input
                    required
                    type="text"
                    value={quickEventForm.title}
                    onChange={(e) => setQuickEventForm({ ...quickEventForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Fecha *</label>
                    <input
                      required
                      type="date"
                      value={quickEventForm.date}
                      onChange={(e) => setQuickEventForm({ ...quickEventForm, date: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Tema / Categoría</label>
                    <LuxurySelect
                      value={quickEventForm.theme}
                      onChange={(val) => setQuickEventForm({ ...quickEventForm, theme: val })}
                      options={['Boda', 'XV Años', 'Corporativo', 'Aniversario', 'Graduación', 'Especial']}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Locación / Salón</label>
                    <input
                      type="text"
                      value={quickEventForm.location}
                      onChange={(e) => setQuickEventForm({ ...quickEventForm, location: e.target.value })}
                      placeholder="Ej. Quinta Las Nubes"
                      className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Invitados</label>
                    <input
                      type="number"
                      min="1"
                      value={quickEventForm.guestCount}
                      onChange={(e) => setQuickEventForm({ ...quickEventForm, guestCount: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Presupuesto ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={quickEventForm.budget}
                    onChange={(e) => setQuickEventForm({ ...quickEventForm, budget: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-mono text-gold font-bold outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setQuickEventOpen(false)} className="px-4 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5">
                    Cancelar
                  </button>
                  <GoldButton type="submit" className="px-6 py-2.5 text-xs">
                    Crear Evento
                  </GoldButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
