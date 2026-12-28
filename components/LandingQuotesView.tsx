import React, { useState, useEffect } from 'react';
import { GlassCard, Badge, LuxuryHeading, LuxurySelect } from './UI';
import { MaterialIcon } from './MaterialIcon';
import {
  getLandingQuotes,
  updateLandingQuoteStatus,
  deleteLandingQuote,
  DB_CHANGE_EVENT
} from '../services/database';
import { LandingQuoteRequest } from '../types';

const STATUS_BADGE: Record<LandingQuoteRequest['status'], 'warning' | 'info' | 'success' | 'danger'> = {
  Pendiente: 'warning',
  Contactado: 'info',
  Cotizado: 'success',
  Archivado: 'danger'
};

export const LandingQuotesView: React.FC = () => {
  const [quotes, setQuotes] = useState<LandingQuoteRequest[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LandingQuoteRequest['status']>('all');

  const refresh = () => setQuotes(getLandingQuotes());

  useEffect(() => {
    refresh();
    window.addEventListener(DB_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(DB_CHANGE_EVENT, refresh);
  }, []);

  const filtered = quotes.filter((q) => {
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    const matchesSearch = `${q.name} ${q.phone} ${q.email || ''} ${q.serviceTitle} ${q.notes || ''}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const cleanPhoneForWhatsApp = (phone: string) => phone.replace(/[^\d]/g, '');

  const handleCall = (q: LandingQuoteRequest) => {
    if (q.status === 'Pendiente') {
      updateLandingQuoteStatus(q.id, 'Contactado');
    }
    window.location.href = `tel:${q.phone}`;
  };

  const handleWhatsApp = (q: LandingQuoteRequest) => {
    if (q.status === 'Pendiente') {
      updateLandingQuoteStatus(q.id, 'Contactado');
    }
    const digits = cleanPhoneForWhatsApp(q.phone);
    const msg = `Hola ${q.name}, te saludamos de 3B Decoraciones. Recibimos tu solicitud de cotización para "${q.serviceTitle}"${
      q.eventDate ? ` (fecha estimada: ${q.eventDate})` : ''
    }. ¿En qué horario podemos conversar los detalles?`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const counts = {
    total: quotes.length,
    pendiente: quotes.filter((q) => q.status === 'Pendiente').length,
    contactado: quotes.filter((q) => q.status === 'Contactado').length,
    cotizado: quotes.filter((q) => q.status === 'Cotizado').length
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold text-gold tracking-widest block mb-1">
            Solicitudes Web en Vivo
          </span>
          <LuxuryHeading className="!text-2xl md:!text-3xl">Landing Cotizaciones</LuxuryHeading>
          <p className="text-slate-400 text-xs mt-1">
            Todas las solicitudes enviadas desde el formulario de la página principal con respuesta directa por llamada o WhatsApp.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="!p-5">
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-1">
            Total Recibidas
          </span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{counts.total}</span>
            <MaterialIcon name="Receipt" size={24} className="text-gold" />
          </div>
        </GlassCard>
        <GlassCard className="!p-5">
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-400 block mb-1">
            Pendientes
          </span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{counts.pendiente}</span>
            <MaterialIcon name="AlertTriangle" size={24} className="text-amber-400" />
          </div>
        </GlassCard>
        <GlassCard className="!p-5">
          <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 block mb-1">
            Contactados
          </span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{counts.contactado}</span>
            <MaterialIcon name="PhoneCall" size={24} className="text-blue-400" />
          </div>
        </GlassCard>
        <GlassCard className="!p-5">
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 block mb-1">
            Cotizados
          </span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{counts.cotizado}</span>
            <MaterialIcon name="CheckCircle2" size={24} className="text-emerald-400" />
          </div>
        </GlassCard>
      </div>

      {/* Filtros */}
      <GlassCard className="!p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <MaterialIcon
            name="Search"
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, teléfono, correo, servicio o comentarios..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-xs outline-none"
          />
        </div>
        <div className="w-full sm:w-56">
          <LuxurySelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as any)}
            icon="filter_list"
            options={[
              { value: 'all', label: 'Todos los estados' },
              { value: 'Pendiente', label: 'Pendiente' },
              { value: 'Contactado', label: 'Contactado' },
              { value: 'Cotizado', label: 'Cotizado' },
              { value: 'Archivado', label: 'Archivado' }
            ]}
          />
        </div>
      </GlassCard>

      {/* Lista de Solicitudes */}
      {filtered.length === 0 ? (
        <GlassCard className="py-16 text-center">
          <MaterialIcon name="MessageCircle" size={44} className="text-gold/50 mx-auto mb-3" />
          <h3 className="luxury-font text-lg font-bold text-white mb-1">
            Sin solicitudes de cotización aún
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Cuando un visitante envíe el formulario de cotización o asesoría desde la Landing, aparecerá aquí con todos sus datos y botones de respuesta rápida.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((q) => (
            <GlassCard key={q.id} className="!p-6 border-gold/20 hover:border-gold/40">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                {/* Datos completos del solicitante */}
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[11px] font-mono text-gold/80">{q.id}</span>
                    <h3 className="luxury-font text-xl font-bold text-white">{q.name}</h3>
                    <Badge variant={STATUS_BADGE[q.status]}>{q.status}</Badge>
                    <Badge variant="gold">{q.serviceTitle}</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs pt-1">
                    <div className="flex items-center gap-2 text-slate-300">
                      <MaterialIcon name="Phone" size={16} className="text-gold" />
                      <span className="font-mono">{q.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-300">
                      <MaterialIcon name="Mail" size={16} className="text-gold" />
                      <span>{q.email || 'No especificado'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-300">
                      <MaterialIcon name="Calendar" size={16} className="text-gold" />
                      <span>Fecha evento: {q.eventDate || 'Por definir'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-300">
                      <MaterialIcon name="Users" size={16} className="text-gold" />
                      <span>Invitados: {q.guestCount || 'No indicado'}</span>
                    </div>
                  </div>

                  {q.notes && (
                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-gold/10 text-xs text-slate-300 leading-relaxed">
                      <span className="text-[10px] uppercase font-bold text-gold tracking-wider block mb-1">
                        Detalles / Ideas del cliente
                      </span>
                      {q.notes}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-500">
                    Recibido el {new Date(q.createdAt).toLocaleString()}
                  </div>
                </div>

                {/* Acciones de respuesta y estado */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:w-56 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleWhatsApp(q)}
                    className="w-full py-2.5 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
                  >
                    <MaterialIcon name="MessageCircle" size={16} />
                    <span>Escribir por WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCall(q)}
                    className="w-full py-2.5 px-4 rounded-full border border-gold/40 text-gold hover:bg-gold/10 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                  >
                    <MaterialIcon name="PhoneCall" size={16} />
                    <span>Responder por Llamada</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <LuxurySelect
                        value={q.status}
                        onChange={(val) =>
                          updateLandingQuoteStatus(q.id, val as LandingQuoteRequest['status'])
                        }
                        className="!py-2 text-xs"
                        options={[
                          { value: 'Pendiente', label: 'Pendiente' },
                          { value: 'Contactado', label: 'Contactado' },
                          { value: 'Cotizado', label: 'Cotizado' },
                          { value: 'Archivado', label: 'Archivado' }
                        ]}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteLandingQuote(q.id)}
                      title="Eliminar solicitud"
                      className="p-2 rounded-xl border border-red-500/25 text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <MaterialIcon name="Trash2" size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default LandingQuotesView;
