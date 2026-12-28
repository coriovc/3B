import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { Client } from '../types';
import { GlassCard, GoldButton, LuxuryHeading, LuxurySelect } from './UI';
import { MaterialIcon } from './MaterialIcon';
import { getClientById, saveClient } from '../services/database';

export const CreateClient: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  const [savedClientModal, setSavedClientModal] = useState<Client | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    type: 'Persona' as 'Persona' | 'Empresa',
    gender: 'Masculino' as 'Masculino' | 'Femenino',
    address: '',
    city: 'Caracas',
    eventInterest: 'Boda',
    budgetEstimate: '',
    notes: '',
    status: 'Activo' as 'Activo' | 'Prospecto' | 'Inactivo'
  });

  useEffect(() => {
    if (id) {
      const client = getClientById(id);
      if (client) {
        setFormData({
          name: client.name || '',
          company: client.company || '',
          phone: client.phone || '',
          email: client.email || '',
          type: client.type || 'Persona',
          gender: client.gender || 'Masculino',
          address: client.address || '',
          city: client.city || '',
          eventInterest: client.eventInterest || 'Boda',
          budgetEstimate: client.budgetEstimate ? client.budgetEstimate.toString() : '',
          notes: client.notes || '',
          status: client.status || 'Activo'
        });
      }
    }
  }, [id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Por favor ingresa el nombre del cliente o titular.');
      return;
    }
    if (!formData.phone.trim()) {
      alert('Por favor ingresa el teléfono o WhatsApp de contacto.');
      return;
    }
    if (!formData.email.trim()) {
      alert('Por favor ingresa el correo electrónico.');
      return;
    }

    const saved = saveClient({
      id: isEditing ? id : undefined,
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

    setSavedClientModal(saved);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      {/* Barra superior con botón regresar y título */}
      <div className="flex items-center gap-4 mb-2">
        <button 
          onClick={() => navigate('/dashboard/clients')} 
          className="p-2 hover:bg-gold/15 rounded-full text-slate-400 hover:text-gold transition-soft"
          title="Regresar a Clientes"
        >
          <Icons.ArrowLeft size={20} />
        </button>
        <div>
          <LuxuryHeading className="!text-2xl">
            {isEditing ? `Editar Cliente: ${formData.name || id}` : 'Registrar Nuevo Cliente'}
          </LuxuryHeading>
          <p className="text-xs text-slate-400 font-light mt-0.5">
            {isEditing 
              ? 'Actualiza los datos de contacto, empresa y preferencias de decoración.'
              : 'Ingresa los datos para registrar un nuevo cliente o empresa en la base de datos.'}
          </p>
        </div>
      </div>

      <GlassCard className="space-y-8 border-gold/25 shadow-2xl">
        {/* Banner destacado: Tipo de Cliente y Estado */}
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

            <div className="space-y-1.5 min-w-[220px]">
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
            Al registrar el cliente podrás seleccionarlo directamente en las cotizaciones y eventos con un solo clic.
          </p>
        </div>

        {/* Formulario Principal */}
        <form onSubmit={handleSubmit} className="space-y-8">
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
                <div className="relative">
                  <Icons.Compass size={16} className="absolute left-3.5 top-3.5 text-gold" />
                  <input 
                    type="text" 
                    value={formData.city} 
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })} 
                    className="w-full pl-10 pr-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm" 
                    placeholder="Ej. Caracas, Valencia, Maracay"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-500 uppercase tracking-widest font-bold">
                  Dirección Completa / Salón de Referencia
                </label>
                <div className="relative">
                  <Icons.MapPin size={16} className="absolute left-3.5 top-3.5 text-gold" />
                  <input 
                    type="text" 
                    value={formData.address} 
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })} 
                    className="w-full pl-10 pr-4 py-3 glass-input rounded-xl outline-none transition-soft text-white text-sm" 
                    placeholder="Ej. Altamira Norte, Res. Mirador Penthouse"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ACCIONES */}
          <div className="pt-6 border-t border-gold/15 flex justify-end items-center gap-3">
            <button 
              type="button"
              onClick={() => navigate('/dashboard/clients')} 
              className="px-6 py-2.5 border border-gold/25 hover:border-gold/50 rounded-full text-xs font-bold uppercase hover:bg-gold/10 transition-soft text-slate-300 hover:text-white"
            >
              Cancelar
            </button>
            <GoldButton type="submit" className="!px-8 flex items-center gap-2">
              <Icons.Save size={16} />
              <span>{isEditing ? 'Actualizar Cliente' : 'Guardar Cliente'}</span>
            </GoldButton>
          </div>
        </form>
      </GlassCard>

      {/* Modal de Confirmación al Guardar Cliente */}
      {savedClientModal &&
        createPortal(
          <div className="fixed inset-0 z-[120] liquid-modal-backdrop flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl liquid-glass border border-gold/35 p-7 text-center space-y-5 shadow-2xl animate-smooth-scale">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/15">
                <MaterialIcon name="check_circle" size={34} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gold block mb-1">
                  {isEditing ? 'Cliente Actualizado' : 'Registro Exitoso'}
                </span>
                <h3 className="luxury-font text-2xl font-bold text-white">
                  {isEditing ? '¡Datos actualizados!' : '¡Cliente registrado!'}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5">
                  <strong className="text-gold">{savedClientModal.name}</strong> ya se encuentra guardado en la base de datos. ¿Qué deseas hacer ahora?
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <GoldButton
                  onClick={() =>
                    navigate('/dashboard/quotations/new', { state: { client: savedClientModal } })
                  }
                  className="w-full py-3 text-xs flex items-center justify-center gap-2"
                >
                  <MaterialIcon name="description" size={16} />
                  <span>Realizar Cotización</span>
                </GoldButton>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/dashboard/events/new', { state: { client: savedClientModal } })
                  }
                  className="w-full py-3 px-4 rounded-full border border-gold/40 text-gold hover:bg-gold/10 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <MaterialIcon name="auto_awesome" size={16} />
                  <span>Crear un Evento a este Cliente</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/dashboard/clients')}
                  className="w-full py-2.5 text-xs text-slate-400 hover:text-white transition-colors"
                >
                  Volver al Directorio de Clientes
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
