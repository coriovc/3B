import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import * as Icons from 'lucide-react';
import { Client } from '../types';
import { saveClient } from '../services/database';
import { useTheme } from './ThemeContext';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientToEdit?: Client | null;
  onClientSaved?: (newClient: Client) => void;
}

const CLIENT_INTERESTS = ['Boda', 'XV Años', 'Corporativo', 'Aniversario', 'Graduación', 'Otro'];

export const ClientModal: React.FC<ClientModalProps> = ({
  isOpen,
  onClose,
  clientToEdit,
  onClientSaved,
}) => {
  const { isDark } = useTheme();
  const isEditing = !!clientToEdit;
  const [step, setStep] = useState<1 | 2 | 3>(1);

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
    status: 'Activo' as 'Activo' | 'Prospecto' | 'Inactivo',
  });

  useEffect(() => {
    if (isOpen) {
      setStep(1);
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
          status: clientToEdit.status || 'Activo',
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
          status: 'Activo',
        });
      }
    }
  }, [clientToEdit, isOpen]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (step === 1) {
      if (!formData.name.trim()) {
        alert('Por favor ingresa el nombre del cliente.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!formData.phone.trim() || !formData.email.trim()) {
        alert('Por favor ingresa el teléfono y el correo electrónico.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = () => {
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
      status: formData.status,
    });

    if (onClientSaved) onClientSaved(saved);
    onClose();
  };

  const stepHeaders: Record<1 | 2 | 3, { title: string; subtitle: string }> = {
    1: {
      title: isEditing ? `Editar: ${clientToEdit?.name}` : '¿Quién es el nuevo cliente?',
      subtitle: 'Define si es persona o empresa y sus datos principales.',
    },
    2: {
      title: 'Contacto y ubicación',
      subtitle: 'Ingresa teléfono, correo y dirección del cliente.',
    },
    3: {
      title: 'Preferencias del evento',
      subtitle: 'Selecciona el tipo de celebración de interés y notas.',
    },
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-[32px] p-6 sm:p-8 shadow-2xl staff-pop-in space-y-6 max-h-[92vh] overflow-y-auto no-scrollbar ${
          isDark ? 'bg-[#1C1C21] text-white ring-1 ring-white/10' : 'bg-white text-[#111827]'
        }`}
      >
        {/* Progreso superior Paso X/3 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDark ? 'text-[#A1A1AA]' : 'text-[#6B7280]'}`}>
              Paso {step}/3
            </span>
            <button
              type="button"
              onClick={onClose}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isDark ? 'bg-[#25252B] text-white hover:bg-white/10' : 'bg-[#F3F4F6] text-[#111827] hover:bg-gray-200'
              }`}
              aria-label="Cerrar modal"
            >
              <Icons.X size={15} />
            </button>
          </div>
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-[#25252B]' : 'bg-[#F3F4F6]'}`}>
            <div
              className="h-full rounded-full bg-[#FACC15] transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Título */}
        <div>
          <h2 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-[#111827]'}`}>
            {stepHeaders[step].title}
          </h2>
          <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-[#A1A1AA]' : 'text-[#6B7280]'}`}>
            {stepHeaders[step].subtitle}
          </p>
        </div>

        {/* PASO 1: TIPO, NOMBRE, EMPRESA, ESTADO */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold">Tipo de cliente:</label>
              <div className="flex flex-wrap gap-2">
                {(['Persona', 'Empresa'] as const).map((t) => {
                  const active = formData.type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: t })}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                        active
                          ? 'border-[#111827] bg-[#FEF9C3] text-[#111827]'
                          : isDark
                            ? 'border-white/10 bg-[#25252B] text-[#A1A1AA]'
                            : 'border-gray-200 bg-white text-[#4B5563]'
                      }`}
                    >
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-[#FACC15] text-[#111827] flex items-center justify-center">
                          <Icons.Check size={11} />
                        </span>
                      )}
                      <span>{t}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {formData.type === 'Persona' && (
              <div className="space-y-2">
                <label className="text-xs font-bold">Género:</label>
                <div className="flex gap-2">
                  {(['Masculino', 'Femenino'] as const).map((g) => {
                    const active = formData.gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g })}
                        className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                          active
                            ? 'border-[#111827] bg-[#FEF9C3] text-[#111827]'
                            : isDark
                              ? 'border-white/10 bg-[#25252B] text-[#A1A1AA]'
                              : 'border-gray-200 bg-white text-[#4B5563]'
                        }`}
                      >
                        {active && (
                          <span className="w-4 h-4 rounded-full bg-[#FACC15] text-[#111827] flex items-center justify-center">
                            <Icons.Check size={11} />
                          </span>
                        )}
                        <span>{g}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold">Nombre Completo *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ej: Valeria Montes de Oca"
                className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                  isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                }`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Empresa / Familia</label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="Opcional"
                  className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                    isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                  }`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Estado</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                    isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                  }`}
                >
                  <option value="Activo">Activo</option>
                  <option value="Prospecto">Prospecto</option>
                  <option value="Inactivo">Inactivo</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* PASO 2: CONTACTO Y UBICACIÓN */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Teléfono / WhatsApp *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+58 412 000 0000"
                  className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                    isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                  }`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Correo Electrónico *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="cliente@correo.com"
                  className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                    isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold">Ciudad</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Ej: Caracas, Valencia..."
                className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                  isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold">Dirección</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Urbanización, calle, quinta o torre..."
                className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                  isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                }`}
              />
            </div>
          </div>
        )}

        {/* PASO 3: PREFERENCIAS Y NOTAS */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold">Evento de interés:</label>
              <div className="flex flex-wrap gap-2">
                {CLIENT_INTERESTS.map((ev) => {
                  const active = formData.eventInterest === ev;
                  return (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => setFormData({ ...formData, eventInterest: ev })}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                        active
                          ? 'border-[#111827] bg-[#FEF9C3] text-[#111827]'
                          : isDark
                            ? 'border-white/10 bg-[#25252B] text-[#A1A1AA]'
                            : 'border-gray-200 bg-white text-[#4B5563]'
                      }`}
                    >
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-[#FACC15] text-[#111827] flex items-center justify-center">
                          <Icons.Check size={11} />
                        </span>
                      )}
                      <span>{ev}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold">
                Presupuesto Estimado <span className="font-normal opacity-60">(opcional)</span>
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.budgetEstimate}
                onChange={(e) => setFormData({ ...formData, budgetEstimate: e.target.value })}
                placeholder="Ej: 180000"
                className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none ${
                  isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold">Notas y Preferencias</label>
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Estilos, colores favoritos o detalles importantes..."
                className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none resize-none ${
                  isDark ? 'bg-[#25252B] border-white/10 text-white' : 'bg-white border-gray-200 text-[#111827]'
                }`}
              />
            </div>
          </div>
        )}

        {/* Pie de navegación */}
        <div className="pt-2 flex items-center justify-end gap-2.5">
          {step === 1 ? (
            <button
              type="button"
              onClick={onClose}
              className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
                isDark ? 'bg-[#25252B] text-white hover:bg-white/10' : 'bg-[#F3F4F6] text-[#111827] hover:bg-gray-200'
              }`}
            >
              Cancelar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1))}
              className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
                isDark ? 'bg-[#25252B] text-white hover:bg-white/10' : 'bg-[#F3F4F6] text-[#111827] hover:bg-gray-200'
              }`}
            >
              Atrás
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-xs font-extrabold text-[#111827] transition-all"
            >
              Siguiente
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-6 py-2.5 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-xs font-extrabold text-[#111827] transition-all shadow-sm"
            >
              {isEditing ? 'Guardar Cambios' : 'Guardar Cliente'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ClientModal;
