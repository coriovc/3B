import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { Client } from '../types';
import { GoldButton, LuxurySelect } from './UI';
import { MaterialIcon } from './MaterialIcon';
import { saveClient } from '../services/database';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientToEdit?: Client | null;
  onClientSaved?: (newClient: Client) => void;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  isOpen,
  onClose,
  clientToEdit,
  onClientSaved
}) => {
  const isEditing = !!clientToEdit;

  const [formData, setFormData] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    type: 'Persona' as 'Persona' | 'Empresa',
    gender: 'Masculino' as 'Masculino' | 'Femenino',
    address: '',
    city: '',
    eventInterest: 'Boda',
    budgetEstimate: '',
    notes: '',
    status: 'Activo' as 'Activo' | 'Prospecto' | 'Inactivo'
  });

  useEffect(() => {
    if (clientToEdit) {
      setFormData({
        name: clientToEdit.name || '',
        company: clientToEdit.company || '',
        phone: clientToEdit.phone || '',
        email: clientToEdit.email || '',
        type: clientToEdit.type || 'Persona',
        gender: clientToEdit.gender || 'Masculino',
        address: clientToEdit.address || '',
        city: clientToEdit.city || '',
        eventInterest: clientToEdit.eventInterest || 'Boda',
        budgetEstimate: clientToEdit.budgetEstimate ? clientToEdit.budgetEstimate.toString() : '',
        notes: clientToEdit.notes || '',
        status: clientToEdit.status || 'Activo'
      });
    } else {
      setFormData({
        name: '',
        company: '',
        phone: '',
        email: '',
        type: 'Persona',
        gender: 'Masculino',
        address: '',
        city: 'Caracas',
        eventInterest: 'Boda',
        budgetEstimate: '',
        notes: '',
        status: 'Activo'
      });
    }
  }, [clientToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.email.trim()) {
      alert('Por favor completa el nombre, teléfono y correo electrónico.');
      return;
    }

    const saved = saveClient({
      id: clientToEdit?.id,
      name: formData.name.trim(),
      company: formData.company.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      type: formData.type,
      gender: formData.type === 'Persona' ? formData.gender : undefined,
      address: formData.address.trim(),
      city: formData.city.trim(),
      eventInterest: formData.eventInterest,
      budgetEstimate: Number(formData.budgetEstimate) || 0,
      notes: formData.notes.trim(),
      status: formData.status
    });

    if (onClientSaved) {
      onClientSaved(saved);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 lg:p-8 overflow-y-auto">
      {/* Fondo con desenfoque profundo */}
      <div 
        className="liquid-modal-backdrop fixed inset-0 transition-opacity duration-500"
        onClick={onClose}
      />

      {/* Modal Container Expansivo en Pantalla */}
      <div 
        className="relative w-full bordernormal h-full sm:h-auto sm:max-h-[94vh] sm:max-w-3xl bg-[#070c18]/95 backdrop-blur-3xl border border-gold/50 sm:rounded-3xl shadow-2xl overflow-hidden z-10 animate-smooth-scale flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header con acento dorado sin bordes blancos */}
        <div className="p-6 sm:p-8 border-b bordernormal border-gold/20 flex items-center justify-between bg-white/[0.01]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gold/15 border bordernormal border-gold/30 text-gold flex items-center justify-center shadow-lg shadow-gold/10">
              <Icons.UserPlus size={24} />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-widest text-gold font-semibold block">
                {isEditing ? 'Actualizar Información' : 'Nuevo Registro de Cliente'}
              </span>
              <h3 className="luxury-font text-2xl sm:text-3xl font-bold text-white">
                {isEditing ? 'Editar Cliente' : 'Agregar Nuevo Cliente'}
              </h3>
            </div>
          </div>
          <button 
            onClick={onClose}
            aria-label="Cerrar modal"
            className="w-10 h-10 rounded-full bg-black/60 hover:bg-gold text-slate-300 hover:text-black border border-gold/30 flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-110 active:scale-95 group"
          >
            <Icons.X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>

        {/* Formulario scrolleable sin bordes blancos */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 md:p-10 overflow-y-auto space-y-8 flex-1 text-slate-200 no-scrollbar">
          {/* Banner destacado: Tipo de Cliente & Estado */}
          <div className="p-5 rounded-2xl bg-gold/5 border border-gold/25 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-widest font-bold text-gold flex items-center gap-1.5">
                  <Icons.UserCheck size={16} />
                  <span>Tipo de Cliente</span>
                </label>
                <div className="flex flex-wrap gap-2 p-1 bg-white/[0.03] rounded-xl border border-gold/20">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'Persona', gender: 'Masculino' })}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
                      formData.type === 'Persona' && formData.gender === 'Masculino'
                        ? 'bg-gold text-black shadow-md shadow-gold/20 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MaterialIcon name="man" size={16} />
                    <span>Masculino</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'Persona', gender: 'Femenino' })}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
                      formData.type === 'Persona' && formData.gender === 'Femenino'
                        ? 'bg-gold text-black shadow-md shadow-gold/20 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MaterialIcon name="woman" size={16} />
                    <span>Femenino</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'Empresa' })}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
                      formData.type === 'Empresa'
                        ? 'bg-gold text-black shadow-md shadow-gold/20 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MaterialIcon name="apartment" size={16} />
                    <span>Empresa</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 min-w-[200px]">
                <label className="text-xs uppercase tracking-widest font-bold text-gold flex items-center gap-1.5">
                  <Icons.Activity size={15} />
                  <span>Estado del Cliente</span>
                </label>
                <LuxurySelect
                  value={formData.status}
                  onChange={(val) => setFormData({ ...formData, status: val as any })}
                  className="!py-2.5 text-xs"
                  options={[
                    { value: 'Activo', label: 'Activo (Confirmado)' },
                    { value: 'Prospecto', label: 'Prospecto (En Cotización)' },
                    { value: 'Inactivo', label: 'Inactivo' }
                  ]}
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 font-light">
              El cliente se integrará inmediatamente al selector de cotizaciones y la base de datos de eventos.
            </p>
          </div>

          {/* SECCIÓN 1: DATOS PERSONALES & CONTACTO */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-gold flex items-center gap-2">
              <Icons.User size={16} />
              <span>Datos Personales & de Contacto</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Nombre Completo o Titular *
                </label>
                <input 
                  type="text" 
                  required
                  value={formData.name} 
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                  className="w-full glass-input rounded-xl px-4 py-3 outline-none transition-soft text-white text-sm" 
                  placeholder="Ej. Valeria Montes de Oca"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Empresa / Marca {formData.type === 'Empresa' ? '*' : '(Opcional)'}
                </label>
                <input 
                  type="text" 
                  value={formData.company} 
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })} 
                  className="w-full glass-input rounded-xl px-4 py-3 outline-none transition-soft text-white text-sm" 
                  placeholder="Ej. Montes de Oca Holdings C.A."
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Teléfono / WhatsApp *
                </label>
                <div className="relative">
                  <Icons.Phone size={16} className="absolute left-3.5 top-3.5 text-gold" />
                  <input 
                    type="tel" 
                    required
                    value={formData.phone} 
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                    className="w-full pl-10 pr-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm font-mono" 
                    placeholder="+58 412 000 0000"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Correo Electrónico *
                </label>
                <div className="relative">
                  <Icons.Mail size={16} className="absolute left-3.5 top-3.5 text-gold" />
                  <input 
                    type="email" 
                    required
                    value={formData.email} 
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                    className="w-full pl-10 pr-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm" 
                    placeholder="valeria.montes@holding.com"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECCIÓN 2: UBICACIÓN & DOMICILIO */}
          <div className="space-y-4 pt-6 border-t border-gold/15">
            <h3 className="text-sm font-bold uppercase tracking-widest text-gold flex items-center gap-2">
              <Icons.MapPin size={16} />
              <span>Ubicación & Domicilio</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Ciudad / Región
                </label>
                <input 
                  type="text" 
                  value={formData.city} 
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })} 
                  className="w-full px-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm" 
                  placeholder="Ej. Caracas, Valencia, Maracay"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Dirección Completa / Salón de Referencia
                </label>
                <input 
                  type="text" 
                  value={formData.address} 
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })} 
                  className="w-full px-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm" 
                  placeholder="Ej. Altamira Norte, Res. Mirador Penthouse"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 3: PREFERENCIAS DE EVENTO & PRESUPUESTO */}
          <div className="space-y-4 pt-6 border-t border-gold/15">
            <h3 className="text-sm font-bold uppercase tracking-widest text-gold flex items-center gap-2">
              <Icons.Sparkles size={16} />
              <span>Interés de Decoración & Presupuesto Estimado</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Tipo de Evento Principal
                </label>
                <LuxurySelect
                  value={formData.eventInterest}
                  onChange={(val) => setFormData({ ...formData, eventInterest: val })}
                  className="!py-3 text-sm"
                  options={[
                    { value: 'Boda', label: 'Boda de Ensueño' },
                    { value: 'XV Años', label: 'Fiesta de XV Años / Sweet 16' },
                    { value: 'Corporativo', label: 'Evento Corporativo / Gala' },
                    { value: 'Aniversario', label: 'Aniversario de Bodas' },
                    { value: 'Graduación', label: 'Graduación / Prom' },
                    { value: 'Coctel de Bienvenida', label: 'Coctel de Bienvenida' },
                    { value: 'Diseño Floral', label: 'Diseño Floral Exclusivo' },
                    { value: 'Otro', label: 'Otro Concepto Especial' }
                  ]}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Presupuesto Estimado ($ MXN)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold font-bold text-sm">$</span>
                  <input 
                    type="number" 
                    value={formData.budgetEstimate} 
                    onChange={(e) => setFormData({ ...formData, budgetEstimate: e.target.value })} 
                    className="w-full pl-8 pr-4 py-3 glass-input rounded-xl outline-none transition-soft text-gold font-bold text-sm" 
                    placeholder="250000"
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Notas de Decoración & Requerimientos del Cliente
                </label>
                <textarea 
                  rows={3} 
                  value={formData.notes} 
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })} 
                  className="w-full glass-input rounded-xl p-3 text-sm outline-none transition-soft resize-none" 
                  placeholder="Requerimientos florales, paleta de colores preferida, candelabros, pista de baile, fecha tentativa del evento..."
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 4: RESUMEN Y ACCIONES (IDÉNTICO A CREATE QUOTATION) */}
          <div className="pt-8 border-t border-gold/15 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="space-y-1 text-center md:text-left">
              <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Ficha Resumen</p>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                <span>Tipo: <strong className="text-white">{formData.type}</strong></span>
                <span>Estado: <strong className="text-emerald-400">{formData.status}</strong></span>
                <span>Evento: <strong className="text-gold">{formData.eventInterest}</strong></span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                type="button"
                onClick={onClose} 
                className="px-6 py-2.5 border border-gold/25 hover:border-gold/50 rounded-full text-xs font-bold uppercase hover:bg-gold/10 transition-soft text-slate-300 hover:text-white"
              >
                Cancelar
              </button>
              <GoldButton type="submit" className="!px-8 flex items-center gap-2">
                <Icons.Save size={16} />
                <span>{isEditing ? 'Actualizar Cliente' : 'Guardar Cliente'}</span>
              </GoldButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
