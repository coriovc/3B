import React, { useState, useEffect, useMemo } from 'react';
import * as Icons from 'lucide-react';
import { InventoryItem } from '../types';
import {
  getInventoryItems,
  saveInventoryItem,
  deleteInventoryItem,
  syncFromServer,
  DB_CHANGE_EVENT,
} from '../services/database';
import { useTheme } from './ThemeContext';

export const InventoryView: React.FC = () => {
  const { isDark } = useTheme();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    quantity: 0,
    location: '',
    color: '',
  });

  const loadItems = () => {
    setItems(getInventoryItems());
  };

  useEffect(() => {
    loadItems();
    window.addEventListener(DB_CHANGE_EVENT, loadItems);

    // Sincronización en tiempo real si se actualiza desde despacho.html u otra pestaña
    const handleStorage = (e: StorageEvent) => {
      if (e.key === '3b_inventory') loadItems();
    };
    window.addEventListener('storage', handleStorage);

    const poll = setInterval(() => {
      void syncFromServer();
    }, 8000);

    return () => {
      window.removeEventListener(DB_CHANGE_EVENT, loadItems);
      window.removeEventListener('storage', handleStorage);
      clearInterval(poll);
    };
  }, []);

  const locations = useMemo(() => {
    const set = new Set(items.map((i) => i.location).filter(Boolean));
    return ['Todos', ...Array.from(set).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q);
      const matchesLoc = selectedLocation === 'Todos' || item.location === selectedLocation;
      return matchesSearch && matchesLoc;
    });
  }, [items, searchTerm, selectedLocation]);

  const totalUnits = items.reduce((acc, i) => acc + (i.quantity || 0), 0);
  const lowStockCount = items.filter((i) => i.quantity <= 5).length;

  const openCreate = () => {
    setEditingItem(null);
    setFormData({ name: '', description: '', quantity: 1, location: '', color: '' });
    setIsModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      quantity: item.quantity,
      location: item.location,
      color: item.color,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.location.trim() || !formData.color.trim()) {
      alert('Completa Nombre, Ubicación (estante) y Color.');
      return;
    }
    saveInventoryItem({
      id: editingItem?.id,
      name: formData.name,
      description: formData.description,
      quantity: Number(formData.quantity),
      location: formData.location,
      color: formData.color,
    });
    setIsModalOpen(false);
  };

  const handleDelete = (item: InventoryItem) => {
    if (window.confirm(`¿Eliminar "${item.name}" del Inventario Principal?`)) {
      deleteInventoryItem(item.id);
    }
  };

  const despachoHref =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/3B')
      ? '/3B/despacho.html'
      : './despacho.html';

  const ui = {
    card: isDark
      ? 'bg-[#1C1C21] ring-1 ring-white/[0.08] shadow-xl'
      : 'bg-white ring-1 ring-[#1F1F23]/[0.05] shadow-[0_8px_28px_-10px_rgba(31,31,35,0.07)]',
    inner: isDark
      ? 'bg-[#25252B] ring-1 ring-white/[0.05]'
      : 'bg-[#F7F4ED] ring-1 ring-[#1F1F23]/[0.04]',
    heading: isDark ? 'text-white' : 'text-[#1F1F23]',
    muted: isDark ? 'text-[#A1A1AA]' : 'text-[#7A766E]',
    darkPill: isDark ? 'bg-[#FACC15] text-[#1F1F23]' : 'bg-[#1F1F23] text-white',
    input: isDark
      ? 'bg-[#25252B] text-white placeholder-[#71717A] ring-1 ring-white/10 focus:ring-[#FACC15]'
      : 'bg-[#F7F4ED] text-[#1F1F23] placeholder-[#8E8A80] ring-1 ring-[#1F1F23]/10 focus:ring-[#1F1F23]',
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Cabecera */}
      <div
        className={`rounded-[26px] p-5 sm:p-6 ${ui.card} staff-fade-up flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
      >
        <div>
          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FACC15] text-[#1F1F23]">
            Almacén Central 3B
          </span>
          <h1 className={`text-xl sm:text-2xl font-bold mt-2 ${ui.heading}`}>
            Inventario Principal
          </h1>
          <p className={`text-xs sm:text-sm mt-0.5 ${ui.muted}`}>
            Telas, parabanes, cubiertos, mobiliario y control de stock en tiempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={despachoHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all hover:-translate-y-0.5 ${ui.inner} ${ui.heading}`}
          >
            <Icons.ClipboardCheck size={15} />
            <span>Abrir Despacho y Checklist</span>
            <Icons.ExternalLink size={12} />
          </a>

          <button
            onClick={openCreate}
            className={`px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all hover:scale-[1.03] active:scale-[0.97] ${ui.darkPill}`}
          >
            <Icons.Plus size={15} />
            <span>Nuevo Artículo</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 staff-fade-up" style={{ animationDelay: '60ms' }}>
        <div className={`rounded-[22px] p-4 ${ui.card} flex items-center justify-between`}>
          <div>
            <div className={`text-xs ${ui.muted}`}>Artículos Registrados</div>
            <div className={`text-2xl font-extrabold mt-0.5 ${ui.heading}`}>{items.length}</div>
          </div>
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${ui.darkPill}`}>
            <Icons.Package size={18} />
          </div>
        </div>

        <div className={`rounded-[22px] p-4 ${ui.card} flex items-center justify-between`}>
          <div>
            <div className={`text-xs ${ui.muted}`}>Unidades Disponibles</div>
            <div className={`text-2xl font-extrabold mt-0.5 ${ui.heading}`}>{totalUnits}</div>
          </div>
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[#FACC15] text-[#1F1F23]">
            <Icons.Layers size={18} />
          </div>
        </div>

        <div className={`rounded-[22px] p-4 ${ui.card} flex items-center justify-between`}>
          <div>
            <div className={`text-xs ${ui.muted}`}>Stock Bajo (≤ 5)</div>
            <div className={`text-2xl font-extrabold mt-0.5 ${lowStockCount > 0 ? 'text-rose-500' : ui.heading}`}>
              {lowStockCount}
            </div>
          </div>
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${ui.inner} ${ui.heading}`}>
            <Icons.AlertTriangle size={18} />
          </div>
        </div>
      </div>

      {/* Buscador y Filtros por Estante */}
      <div
        className={`rounded-[24px] p-4 ${ui.card} staff-fade-up flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3`}
        style={{ animationDelay: '120ms' }}
      >
        <div className="relative flex-1 max-w-md">
          <Icons.Search size={15} className={`absolute left-4 top-1/2 -translate-y-1/2 ${ui.muted}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, descripción, estante o color..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-full text-xs outline-none ${ui.input}`}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {locations.map((loc) => (
            <button
              key={loc}
              onClick={() => setSelectedLocation(loc)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedLocation === loc ? ui.darkPill : `${ui.inner} ${ui.muted}`
              }`}
            >
              {loc === 'Todos' ? 'Todos los estantes' : `Estante ${loc}`}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Artículos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredItems.map((item, idx) => (
          <div
            key={item.id}
            style={{ animationDelay: `${Math.min(idx * 45, 300)}ms` }}
            className={`staff-fade-up rounded-[24px] p-5 ${ui.card} flex flex-col justify-between gap-4 transition-all duration-300 hover:-translate-y-1`}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className={`text-base font-bold leading-snug ${ui.heading}`}>{item.name}</h3>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                    item.quantity === 0
                      ? 'bg-rose-500/15 text-rose-500'
                      : item.quantity <= 5
                        ? 'bg-amber-500/20 text-amber-600'
                        : 'bg-[#FACC15] text-[#1F1F23]'
                  }`}
                >
                  {item.quantity} disp.
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${ui.muted}`}>
                {item.description || 'Sin descripción adicional.'}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${ui.inner} ${ui.heading}`}>
                  Estante {item.location}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${ui.inner} ${ui.muted}`}>
                  {item.color}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openEdit(item)}
                  title="Editar artículo"
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${ui.inner} ${ui.heading} hover:opacity-80`}
                >
                  <Icons.Pencil size={13} />
                </button>
                <button
                  onClick={() => handleDelete(item)}
                  title="Eliminar artículo"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors"
                >
                  <Icons.Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className={`col-span-full rounded-[24px] p-10 text-center ${ui.card}`}>
            <Icons.PackageOpen size={36} className={`mx-auto mb-2 ${ui.muted}`} />
            <p className={`text-sm font-semibold ${ui.heading}`}>No se encontraron artículos</p>
            <p className={`text-xs mt-1 ${ui.muted}`}>Agrega un artículo o cambia los filtros de búsqueda.</p>
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Artículo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-[28px] p-6 ${ui.card} staff-pop-in space-y-4`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#FACC15] text-[#1F1F23] flex items-center justify-center">
                  <Icons.Package size={18} />
                </div>
                <h3 className={`text-base font-bold ${ui.heading}`}>
                  {editingItem ? 'Editar Artículo' : 'Nuevo Artículo de Almacén'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${ui.inner} ${ui.heading}`}
              >
                <Icons.X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Nombre *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Tela Chiffon Imperial"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Descripción</label>
                <textarea
                  rows={2}
                  placeholder="Medidas, material o detalles del artículo..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Cantidad *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Estante *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: A-12"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${ui.heading}`}>Color *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Dorado"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-2xl text-xs outline-none ${ui.input}`}
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2.5 rounded-full text-xs font-semibold ${ui.inner} ${ui.heading}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-full text-xs font-bold ${ui.darkPill}`}
                >
                  {editingItem ? 'Guardar Cambios' : 'Agregar al Inventario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryView;
