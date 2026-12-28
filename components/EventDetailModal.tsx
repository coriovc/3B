import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { EventItem } from '../types';
import { Badge, GoldButton } from './UI';
import { MaterialIcon } from './MaterialIcon';

interface EventDetailModalProps {
  event: EventItem | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: EventItem['status']) => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0
  }).format(amount);

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
  onUpdateStatus
}) => {
  const navigate = useNavigate();
  if (!event) return null;

  const statusBadgeVariant =
    event.status === 'Confirmed'
      ? 'success'
      : event.status === 'Completed'
      ? 'info'
      : event.status === 'Cancelled'
      ? 'danger'
      : 'warning';

  const statusLabel =
    event.status === 'Confirmed'
      ? 'Confirmado'
      : event.status === 'Completed'
      ? 'Completado'
      : event.status === 'Cancelled'
      ? 'Cancelado'
      : 'Pendiente';

  return createPortal(
    <div
      className="fixed inset-0 z-[120] liquid-modal-backdrop flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl overflow-hidden border border-gold/30 bg-[#070c18]/95 backdrop-blur-3xl shadow-2xl animate-smooth-scale my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera dinámica con degradado y brillo dorado */}
        <div
          className="relative p-6 sm:p-8 border-b border-gold/20 overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(197,160,89,0.16) 0%, rgba(5,8,15,0.95) 75%)'
          }}
        >
          <div className="absolute -top-14 -right-14 w-48 h-48 rounded-full bg-gold/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-gold text-[10px] font-bold uppercase tracking-widest inline-flex items-center gap-1.5">
                  <MaterialIcon name="Sparkles" size={13} />
                  {event.theme || 'Celebración Exclusiva'}
                </span>
                <Badge variant={statusBadgeVariant}>{statusLabel}</Badge>
              </div>
              <h3 className="luxury-font text-2xl sm:text-3xl font-bold text-white leading-tight">
                {event.title}
              </h3>
              <p className="text-xs text-slate-400 font-mono">Folio: {event.id}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal"
              className="w-10 h-10 rounded-full bg-black/50 hover:bg-gold text-slate-300 hover:text-black border border-gold/30 flex items-center justify-center transition-all shrink-0"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>
        </div>

        {/* Cuerpo ordenado en tarjetas */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Métricas principales */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-gold/15">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
                <MaterialIcon name="Calendar" size={14} className="text-gold" />
                <span>Fecha</span>
              </div>
              <div className="text-sm font-bold text-white">{event.date}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-gold/15">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
                <MaterialIcon name="Users" size={14} className="text-gold" />
                <span>Invitados</span>
              </div>
              <div className="text-sm font-bold text-white">{event.guestCount} personas</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-gold/10 border border-gold/30 sm:col-span-2">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-gold tracking-wider mb-1">
                <MaterialIcon name="TrendingUp" size={14} className="text-gold" />
                <span>Presupuesto Estimado</span>
              </div>
              <div className="text-lg font-extrabold text-gold">{formatCurrency(event.budget)}</div>
            </div>
          </div>

          {/* Cliente y Locación */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white/[0.025] border border-gold/15 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-gold tracking-widest block">
                Información del Cliente
              </span>
              <p className="text-sm font-bold text-white">{event.clientName}</p>
              <p className="text-xs text-slate-300 flex items-center gap-1.5">
                <MaterialIcon name="Mail" size={14} className="text-gold" />
                <span>{event.clientEmail || 'Sin correo'}</span>
              </p>
              {event.clientPhone && (
                <p className="text-xs text-slate-300 flex items-center gap-1.5">
                  <MaterialIcon name="Phone" size={14} className="text-gold" />
                  <span>{event.clientPhone}</span>
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.025] border border-gold/15 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-gold tracking-widest block">
                Locación / Salón
              </span>
              <p className="text-sm font-bold text-white flex items-start gap-2">
                <MaterialIcon name="location_on" size={18} className="text-gold shrink-0 mt-0.5" />
                <span>{event.location || 'Por definir'}</span>
              </p>
            </div>
          </div>

          {/* Equipo Asignado */}
          <div className="p-4 rounded-2xl bg-white/[0.025] border border-gold/15">
            <span className="text-[10px] uppercase font-bold text-gold tracking-widest block mb-2.5">
              Equipo Asignado ({event.assignedTeam?.length || 0})
            </span>
            {event.assignedTeam && event.assignedTeam.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {event.assignedTeam.map((member, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gold/10 text-gold border border-gold/25"
                  >
                    <MaterialIcon name="person" size={14} />
                    {member}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No hay personal asignado aún.</p>
            )}
          </div>

          {/* Notas */}
          {event.notes && (
            <div className="p-4 rounded-2xl bg-white/[0.025] border border-gold/15">
              <span className="text-[10px] uppercase font-bold text-gold tracking-widest block mb-1">
                Notas de Producción y Montaje
              </span>
              <p className="text-xs text-slate-300 leading-relaxed">{event.notes}</p>
            </div>
          )}

          {/* Acciones dinámicas */}
          <div className="pt-2 border-t border-gold/15 flex flex-wrap items-center justify-between gap-3">
            <GoldButton
              variant="outline"
              onClick={() => {
                onClose();
                navigate(`/dashboard/events/edit/${event.id}`);
              }}
              className="!py-2.5 !px-4 text-xs flex items-center gap-1.5"
            >
              <MaterialIcon name="edit" size={15} />
              <span>Editar Evento</span>
            </GoldButton>

            <div className="flex flex-wrap gap-2">
              {event.status !== 'Confirmed' && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(event.id, 'Confirmed')}
                  className="px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/30 transition-all flex items-center gap-1.5"
                >
                  <MaterialIcon name="check_circle" size={15} />
                  <span>Confirmar</span>
                </button>
              )}
              {event.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(event.id, 'Completed')}
                  className="px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/35 hover:bg-blue-500/30 transition-all flex items-center gap-1.5"
                >
                  <MaterialIcon name="task_alt" size={15} />
                  <span>Completar</span>
                </button>
              )}
              {event.status !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(event.id, 'Cancelled')}
                  className="px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-500/20 text-red-300 border border-red-500/35 hover:bg-red-500/30 transition-all flex items-center gap-1.5"
                >
                  <MaterialIcon name="cancel" size={15} />
                  <span>Cancelar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default EventDetailModal;
