import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import * as Icons from 'lucide-react';
import { GoldButton } from './UI';
import { ServiceDetail } from './ServiceModal';
import { getLandingConfig, saveLandingQuote } from '../services/database';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  service?: ServiceDetail | null;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose, service }) => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    eventDate: '',
    guestCount: '',
    notes: ''
  });

  if (!isOpen) return null;

  const serviceTitle = service ? service.title : 'Decoración & Planificación Integral';

  const handleWhatsApp = () => {
    const config = getLandingConfig();
    const text = `Hola 3B Decoraciones, me gustaría solicitar información y presupuesto sobre: "${serviceTitle}". Mi nombre es ${formData.name || 'un cliente interesado'}.`;
    window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveLandingQuote({
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      eventDate: formData.eventDate,
      guestCount: formData.guestCount,
      serviceTitle,
      notes: formData.notes
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({
        name: '',
        phone: '',
        email: '',
        eventDate: '',
        guestCount: '',
        notes: ''
      });
      onClose();
    }, 2800);
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 lg:p-8 overflow-y-auto">
      {/* Fondo con desenfoque profundo */}
      <div 
        className="liquid-modal-backdrop fixed inset-0 transition-opacity duration-500"
        onClick={onClose}
      />

      <div 
        className="relative w-full h-full sm:h-auto sm:max-h-[94vh] sm:max-w-2xl bg-[#070c18]/95 backdrop-blur-3xl border border-gold/30 sm:rounded-3xl shadow-2xl p-6 sm:p-8 md:p-10 z-10 animate-smooth-scale overflow-y-auto flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow dorado decorativo */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold/10 rounded-full blur-[90px] pointer-events-none" />

        {/* Botón Cerrar */}
        <button 
          onClick={onClose}
          aria-label="Cerrar modal"
          className="absolute top-6 right-6 w-11 h-11 rounded-full bg-black/60 hover:bg-gold text-slate-300 hover:text-black border border-gold/30 flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-110 active:scale-95 group z-20"
        >
          <Icons.X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
        </button>

        {submitted ? (
          <div className="py-16 text-center space-y-5 animate-fade-in my-auto">
            <div className="w-20 h-20 bg-gold/20 text-gold border border-gold/40 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-gold/20">
              <Icons.CheckCircle2 size={44} />
            </div>
            <h3 className="luxury-font text-3xl font-bold text-white">
              ¡Solicitud Recibida con Éxito!
            </h3>
            <p className="text-slate-300 text-base max-w-md mx-auto font-light leading-relaxed">
              Nuestro equipo de diseño de <span className="text-gold font-medium">3B Decoraciones</span> se pondrá en contacto contigo en breve para dar forma a tu visión.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="pr-12">
              <span className="text-gold text-xs font-semibold uppercase tracking-widest block mb-1.5">
                Atención Exclusiva & Personalizada
              </span>
              <h3 className="luxury-font text-2xl sm:text-4xl font-bold text-white">
                Contactar a un Diseñador
              </h3>
              {service && (
                <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-medium">
                  <Icons.Sparkles size={14} />
                  <span>Servicio seleccionado: {service.title}</span>
                </div>
              )}
            </div>

            {/* Botón Rápido WhatsApp */}
            <div>
              <button
                type="button"
                onClick={handleWhatsApp}
                className="w-full py-4 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center justify-center gap-2.5 transition-all shadow-lg hover:shadow-emerald-500/25 active:scale-98 text-sm sm:text-base"
              >
                <Icons.MessageSquare size={20} />
                <span>Conversar de inmediato por WhatsApp</span>
              </button>
              
              <div className="flex items-center gap-3 my-5">
                <div className="glass-divider flex-1" />
                <span className="text-xs uppercase text-slate-500 font-medium tracking-wider">o déjanos tu solicitud directa</span>
                <div className="glass-divider flex-1" />
              </div>
            </div>

            {/* Formulario sin bordes blancos */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Valeria Montes"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+58 412 000 0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                    Fecha del Evento
                  </label>
                  <input
                    type="date"
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                    Invitados Estimados
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Ej. 150"
                    value={formData.guestCount}
                    onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-medium">
                  Comentarios o Ideas del Evento
                </label>
                <textarea
                  rows={3}
                  placeholder="Cuéntanos sobre tu visión, número estimado de invitados o colores preferidos..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl glass-input text-white text-sm resize-none"
                />
              </div>

              <div className="pt-2">
                <GoldButton className="w-full py-4 text-sm font-semibold tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-gold/20">
                  <Icons.Send size={16} />
                  <span>Enviar Consulta de Cotización</span>
                </GoldButton>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
