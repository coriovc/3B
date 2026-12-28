import React, { useState, useEffect, useRef } from 'react';
import { MaterialIcon } from './MaterialIcon';
import { GlassCard, GoldButton, Badge, LuxuryHeading, LuxurySelect } from './UI';
import { useTheme } from './ThemeContext';
import {
  getEvents,
  getClients,
  getQuotations,
  getInvoices,
  getPayments,
  getEmployees,
  getTeamMembers,
  saveTeamMember,
  deleteTeamMember,
  getSystemUsers,
  saveSystemUser,
  deleteSystemUser,
  getActivityLogs,
  addActivityLog,
  clearActivityLogs,
  exportDatabaseJSON,
  downloadSQLDump,
  importDatabaseJSON,
  resetToSeedData,
  clearAllDatabaseData,
  getLandingConfig,
  saveLandingConfig,
  resetLandingConfig,
  DB_CHANGE_EVENT
} from '../services/database';
import { EventItem, TeamMember, SystemUser, ActivityLog, LandingConfig } from '../types';

type SettingsTab = 'equipo' | 'usuario' | 'apariencia' | 'landing' | 'sistema';

const PRIVILEGE_OPTIONS: { id: string; label: string; desc: string }[] = [
  { id: 'clientes', label: 'Clientes', desc: 'Ver, crear y editar directorio de clientes' },
  { id: 'cotizaciones', label: 'Cotizaciones', desc: 'Generar presupuestos y enviar propuestas' },
  { id: 'facturacion', label: 'Facturación y Pagos', desc: 'Gestionar facturas, cobros y egresos' },
  { id: 'eventos', label: 'Eventos y Calendario', desc: 'Administrar eventos y agenda maestra' },
  { id: 'staff', label: 'Portal Staff', desc: 'Gestionar personal y asignaciones' },
  { id: 'ajustes', label: 'Ajustes y Base de Datos', desc: 'Usuarios, respaldos y configuración crítica' }
];

const ROLE_DEFAULT_PRIVILEGES: Record<SystemUser['role'], string[]> = {
  SuperAdmin: ['clientes', 'cotizaciones', 'facturacion', 'eventos', 'staff', 'ajustes'],
  Admin: ['clientes', 'cotizaciones', 'facturacion', 'eventos', 'staff'],
  Coordinador: ['clientes', 'cotizaciones', 'eventos', 'staff'],
  Staff: ['eventos']
};

export const SettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('equipo');
  const { isDark, setTheme } = useTheme();

  // Shared reactive data
  const [events, setEvents] = useState<EventItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [landingForm, setLandingForm] = useState<LandingConfig>(getLandingConfig);
  const [landingSavedMsg, setLandingSavedMsg] = useState<string | null>(null);
  const [dbCounts, setDbCounts] = useState({
    clients: 0,
    quotations: 0,
    events: 0,
    invoices: 0,
    payments: 0,
    employees: 0,
    teamMembers: 0,
    systemUsers: 0
  });

  const refreshData = () => {
    const evs = getEvents();
    const tm = getTeamMembers();
    const su = getSystemUsers();
    setEvents(evs);
    setTeamMembers(tm);
    setSystemUsers(su);
    setActivityLogs(getActivityLogs());
    setDbCounts({
      clients: getClients().length,
      quotations: getQuotations().length,
      events: evs.length,
      invoices: getInvoices().length,
      payments: getPayments().length,
      employees: getEmployees().length,
      teamMembers: tm.length,
      systemUsers: su.length
    });
  };

  useEffect(() => {
    refreshData();
    window.addEventListener(DB_CHANGE_EVENT, refreshData);
    return () => window.removeEventListener(DB_CHANGE_EVENT, refreshData);
  }, []);

  // =========================================================================
  // TAB 1: EQUIPO
  // =========================================================================
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState({
    firstName: '',
    lastName: '',
    cedula: '',
    salary: '',
    assignedEventId: ''
  });
  const [teamSearch, setTeamSearch] = useState('');

  const handleSaveTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedEvent = events.find(ev => ev.id === memberForm.assignedEventId);
    saveTeamMember({
      id: editingMemberId || undefined,
      firstName: memberForm.firstName.trim(),
      lastName: memberForm.lastName.trim(),
      cedula: memberForm.cedula.trim(),
      salary: Number(memberForm.salary) || 0,
      assignedEventId: selectedEvent?.id || '',
      assignedEventTitle: selectedEvent?.title || ''
    });
    setEditingMemberId(null);
    setMemberForm({ firstName: '', lastName: '', cedula: '', salary: '', assignedEventId: '' });
  };

  const handleEditTeamMember = (member: TeamMember) => {
    setEditingMemberId(member.id);
    setMemberForm({
      firstName: member.firstName,
      lastName: member.lastName,
      cedula: member.cedula,
      salary: String(member.salary),
      assignedEventId: member.assignedEventId || ''
    });
  };

  const filteredTeam = teamMembers.filter(m =>
    `${m.firstName} ${m.lastName} ${m.cedula} ${m.assignedEventTitle || ''}`
      .toLowerCase()
      .includes(teamSearch.toLowerCase())
  );

  // =========================================================================
  // TAB 2: USUARIO
  // =========================================================================
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<{
    name: string;
    email: string;
    password: string;
    role: SystemUser['role'];
    privileges: string[];
    status: 'Activo' | 'Suspendido';
  }>({
    name: '',
    email: '',
    password: '',
    role: 'Coordinador',
    privileges: ROLE_DEFAULT_PRIVILEGES.Coordinador,
    status: 'Activo'
  });

  const handleRoleChange = (role: SystemUser['role']) => {
    setUserForm(prev => ({
      ...prev,
      role,
      privileges: ROLE_DEFAULT_PRIVILEGES[role]
    }));
  };

  const togglePrivilege = (privId: string) => {
    setUserForm(prev => ({
      ...prev,
      privileges: prev.privileges.includes(privId)
        ? prev.privileges.filter(p => p !== privId)
        : [...prev.privileges, privId]
    }));
  };

  const handleSaveSystemUser = (e: React.FormEvent) => {
    e.preventDefault();
    saveSystemUser({
      id: editingUserId || undefined,
      name: userForm.name.trim(),
      email: userForm.email.trim(),
      password: userForm.password,
      role: userForm.role,
      privileges: userForm.privileges,
      status: userForm.status
    });
    setEditingUserId(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'Coordinador',
      privileges: ROLE_DEFAULT_PRIVILEGES.Coordinador,
      status: 'Activo'
    });
  };

  const handleEditSystemUser = (u: SystemUser) => {
    setEditingUserId(u.id);
    setUserForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      privileges: u.privileges,
      status: u.status
    });
  };

  // =========================================================================
  // TAB 4: SISTEMA (Respaldo, Importación, Borrado con 3 confirmaciones, Logs)
  // =========================================================================
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [systemFeedback, setSystemFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | ActivityLog['severity']>('all');
  const [logSearch, setLogSearch] = useState('');

  // Estado para modal de eliminación total con confirmaciones dinámicas (3 pasos)
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [wipeStep, setWipeStep] = useState<1 | 2 | 3>(1);
  const [dynamicCode, setDynamicCode] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [phraseInput, setPhraseInput] = useState('');
  const [wipeAckChecked, setWipeAckChecked] = useState(false);

  const openWipeModal = () => {
    const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
    setDynamicCode(`3B-${randomPart}`);
    setCodeInput('');
    setPhraseInput('');
    setWipeAckChecked(false);
    setWipeStep(1);
    setWipeModalOpen(true);
  };

  const executeTotalWipe = () => {
    clearAllDatabaseData();
    setWipeModalOpen(false);
    setSystemFeedback({
      type: 'success',
      text: 'Toda la información de la base de datos fue eliminada correctamente y quedó registrada en la auditoría.'
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const ok = importDatabaseJSON(content);
      setSystemFeedback(
        ok
          ? { type: 'success', text: `Respaldo "${file.name}" importado correctamente.` }
          : { type: 'error', text: 'El archivo seleccionado no tiene un formato JSON válido de respaldo 3B.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredLogs = activityLogs.filter(log => {
    const matchesSeverity = logFilter === 'all' || log.severity === logFilter;
    const matchesQuery = `${log.user} ${log.module} ${log.action} ${log.details}`
      .toLowerCase()
      .includes(logSearch.toLowerCase());
    return matchesSeverity && matchesQuery;
  });

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'equipo', label: 'Equipo', icon: <MaterialIcon name="Users" size={16} /> },
    { id: 'usuario', label: 'Usuario', icon: <MaterialIcon name="UserCog" size={16} /> },
    { id: 'apariencia', label: 'Apariencia', icon: <MaterialIcon name="Palette" size={16} /> },
    { id: 'landing', label: 'Landing', icon: <MaterialIcon name="Globe" size={16} /> },
    { id: 'sistema', label: 'Sistema', icon: <MaterialIcon name="Database" size={16} /> }
  ];

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Cabecera */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold text-gold tracking-widest block mb-1">
            Configuración Central
          </span>
          <LuxuryHeading className="!text-2xl md:!text-3xl">Ajustes del Sistema</LuxuryHeading>
          <p className="text-slate-400 text-xs mt-1">
            Administra el equipo operativo, usuarios con privilegios, apariencia visual y mantenimiento de la base de datos.
          </p>
        </div>
      </div>

      {/* Sub-navegación de pestañas */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl liquid-glass w-fit">
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'bg-gold text-black shadow-lg shadow-gold/25'
                  : 'text-slate-400 hover:text-gold hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          SUB-SECCIÓN 1: EQUIPO
         ===================================================================== */}
      {activeTab === 'equipo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Formulario Agregar / Editar Miembro */}
          <GlassCard className="lg:col-span-4 h-fit">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold">
                  <MaterialIcon name="UserPlus" size={18} />
                </div>
                <div>
                  <h3 className="luxury-font font-bold text-lg text-white">
                    {editingMemberId ? 'Editar Integrante' : 'Agregar al Equipo'}
                  </h3>
                  <p className="text-[11px] text-slate-400">Personal operativo y asignación</p>
                </div>
              </div>
              {editingMemberId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMemberId(null);
                    setMemberForm({ firstName: '', lastName: '', cedula: '', salary: '', assignedEventId: '' });
                  }}
                  className="text-xs text-slate-400 hover:text-gold"
                >
                  Cancelar
                </button>
              )}
            </div>

            <form onSubmit={handleSaveTeamMember} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Nombre *
                  </label>
                  <input
                    required
                    type="text"
                    value={memberForm.firstName}
                    onChange={e => setMemberForm({ ...memberForm, firstName: e.target.value })}
                    placeholder="Ej. María"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Apellido *
                  </label>
                  <input
                    required
                    type="text"
                    value={memberForm.lastName}
                    onChange={e => setMemberForm({ ...memberForm, lastName: e.target.value })}
                    placeholder="Ej. González"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Cédula *
                  </label>
                  <input
                    required
                    type="text"
                    value={memberForm.cedula}
                    onChange={e => setMemberForm({ ...memberForm, cedula: e.target.value })}
                    placeholder="V-24.567.890"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Sueldo ($) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={memberForm.salary}
                    onChange={e => setMemberForm({ ...memberForm, salary: e.target.value })}
                    placeholder="450"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Evento Asignado
                </label>
                <LuxurySelect
                  value={memberForm.assignedEventId}
                  onChange={(val) => setMemberForm({ ...memberForm, assignedEventId: val })}
                  icon="Sparkles"
                  options={[
                    { value: '', label: 'Sin evento asignado' },
                    ...events.map((ev) => ({
                      value: ev.id,
                      label: `${ev.title} (${ev.date})`
                    }))
                  ]}
                />
              </div>

              <GoldButton type="submit" className="w-full py-3 text-xs uppercase tracking-wider flex items-center justify-center gap-2">
                <MaterialIcon name="Save" size={15} />
                <span>{editingMemberId ? 'Guardar Cambios' : 'Agregar Integrante'}</span>
              </GoldButton>
            </form>
          </GlassCard>

          {/* Listado del Equipo */}
          <GlassCard className="lg:col-span-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="luxury-font font-bold text-lg text-white">
                  Integrantes del Equipo ({teamMembers.length})
                </h3>
                <p className="text-xs text-slate-400">Nómina registrada y asignación por evento</p>
              </div>
              <div className="relative w-full sm:w-64">
                <MaterialIcon name="Search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={teamSearch}
                  onChange={e => setTeamSearch(e.target.value)}
                  placeholder="Buscar por nombre, cédula o evento..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-xs outline-none"
                />
              </div>
            </div>

            {filteredTeam.length === 0 ? (
              <div className="py-14 text-center border border-dashed border-gold/20 rounded-2xl">
                <MaterialIcon name="Users" size={36} className="text-gold/50 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No hay integrantes registrados en el equipo.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gold/15 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Nombre y Apellido</th>
                      <th className="py-3 px-3">Cédula</th>
                      <th className="py-3 px-3">Sueldo</th>
                      <th className="py-3 px-3">Evento Asignado</th>
                      <th className="py-3 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {filteredTeam.map(m => (
                      <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-3 font-semibold text-white">
                          {m.firstName} {m.lastName}
                        </td>
                        <td className="py-3.5 px-3 text-slate-300 font-mono">{m.cedula}</td>
                        <td className="py-3.5 px-3 text-gold font-semibold">
                          ${Number(m.salary).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-3">
                          {m.assignedEventTitle ? (
                            <Badge variant="gold">{m.assignedEventTitle}</Badge>
                          ) : (
                            <span className="text-slate-500 italic">Sin asignar</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleEditTeamMember(m)}
                              title="Editar"
                              className="p-1.5 rounded-lg hover:bg-gold/15 text-slate-400 hover:text-gold transition-colors"
                            >
                              <MaterialIcon name="Pencil" size={14} />
                            </button>
                            <button
                              onClick={() => deleteTeamMember(m.id)}
                              title="Eliminar"
                              className="p-1.5 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 transition-colors"
                            >
                              <MaterialIcon name="Trash2" size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* =====================================================================
          SUB-SECCIÓN 2: USUARIO (CON PRIVILEGIOS DEL SISTEMA)
         ===================================================================== */}
      {activeTab === 'usuario' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <GlassCard className="lg:col-span-5 h-fit">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold">
                  <MaterialIcon name="ShieldCheck" size={18} />
                </div>
                <div>
                  <h3 className="luxury-font font-bold text-lg text-white">
                    {editingUserId ? 'Editar Usuario' : 'Crear Usuario Nuevo'}
                  </h3>
                  <p className="text-[11px] text-slate-400">Acceso y privilegios del sistema</p>
                </div>
              </div>
              {editingUserId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUserId(null);
                    setUserForm({
                      name: '',
                      email: '',
                      password: '',
                      role: 'Coordinador',
                      privileges: ROLE_DEFAULT_PRIVILEGES.Coordinador,
                      status: 'Activo'
                    });
                  }}
                  className="text-xs text-slate-400 hover:text-gold"
                >
                  Cancelar
                </button>
              )}
            </div>

            <form onSubmit={handleSaveSystemUser} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Nombre Completo *
                </label>
                <input
                  required
                  type="text"
                  value={userForm.name}
                  onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Correo / Usuario *
                  </label>
                  <input
                    required
                    type="email"
                    value={userForm.email}
                    onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="usuario@3bdecoraciones.com"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    {editingUserId ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                  </label>
                  <input
                    required={!editingUserId}
                    type="password"
                    value={userForm.password}
                    onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Rol / Nivel
                  </label>
                  <LuxurySelect
                    value={userForm.role}
                    onChange={(val) => handleRoleChange(val as SystemUser['role'])}
                    options={[
                      { value: 'SuperAdmin', label: 'SuperAdmin' },
                      { value: 'Admin', label: 'Administrador' },
                      { value: 'Coordinador', label: 'Coordinador' },
                      { value: 'Staff', label: 'Staff Operativo' }
                    ]}
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Estado
                  </label>
                  <LuxurySelect
                    value={userForm.status}
                    onChange={(val) => setUserForm({ ...userForm, status: val as 'Activo' | 'Suspendido' })}
                    options={[
                      { value: 'Activo', label: 'Activo' },
                      { value: 'Suspendido', label: 'Suspendido' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">
                  Privilegios del Sistema ({userForm.privileges.length}/{PRIVILEGE_OPTIONS.length})
                </label>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {PRIVILEGE_OPTIONS.map(priv => {
                    const checked = userForm.privileges.includes(priv.id);
                    return (
                      <label
                        key={priv.id}
                        className={`flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                          checked
                            ? 'border-gold/40 bg-gold/10'
                            : 'border-gold/10 bg-white/[0.02] hover:border-gold/25'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePrivilege(priv.id)}
                          className="mt-0.5 accent-[#C5A059]"
                        />
                        <div className="leading-tight">
                          <span className="text-xs font-semibold text-white block">{priv.label}</span>
                          <span className="text-[10px] text-slate-400">{priv.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <GoldButton type="submit" className="w-full py-3 text-xs uppercase tracking-wider flex items-center justify-center gap-2">
                <MaterialIcon name="UserCheck" size={15} />
                <span>{editingUserId ? 'Actualizar Usuario' : 'Crear Usuario'}</span>
              </GoldButton>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7">
            <h3 className="luxury-font font-bold text-lg text-white mb-1">
              Usuarios Registrados ({systemUsers.length})
            </h3>
            <p className="text-xs text-slate-400 mb-5">Cuentas con acceso al panel y sus permisos asignados</p>

            <div className="space-y-3">
              {systemUsers.map(u => (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl border border-gold/15 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white">{u.name}</span>
                      <Badge variant={u.role === 'SuperAdmin' || u.role === 'Admin' ? 'gold' : 'info'}>
                        {u.role}
                      </Badge>
                      <Badge variant={u.status === 'Activo' ? 'success' : 'danger'}>{u.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-400">{u.email}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {u.privileges.map(p => (
                        <span
                          key={p}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-gold/10 border border-gold/25 text-gold capitalize"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <button
                      onClick={() => handleEditSystemUser(u)}
                      title="Editar usuario y privilegios"
                      className="p-2 rounded-xl hover:bg-gold/15 text-slate-400 hover:text-gold transition-colors"
                    >
                      <MaterialIcon name="Pencil" size={15} />
                    </button>
                    <button
                      onClick={() => deleteSystemUser(u.id)}
                      title="Eliminar usuario"
                      className="p-2 rounded-xl hover:bg-red-500/15 text-slate-400 hover:text-red-400 transition-colors"
                    >
                      <MaterialIcon name="Trash2" size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* =====================================================================
          SUB-SECCIÓN 3: APARIENCIA (MODO CLARO Y OSCURO)
         ===================================================================== */}
      {activeTab === 'apariencia' && (
        <GlassCard>
          <div className="mb-6">
            <h3 className="luxury-font font-bold text-xl text-white">Apariencia del Sistema</h3>
            <p className="text-xs text-slate-400 mt-1">
              Elige entre Modo Oscuro (elegancia nocturna) o Modo Claro (alta visibilidad diurna). El cambio se aplica en toda la plataforma.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tarjeta Modo Oscuro */}
            <button
              type="button"
              onClick={() => {
                setTheme('dark');
                addActivityLog('Apariencia', 'Cambio de Tema', 'Se activó el Modo Oscuro global.', 'info');
              }}
              className={`text-left p-6 rounded-2xl border-2 transition-all ${
                isDark
                  ? 'border-gold bg-gold/10 shadow-xl shadow-gold/10'
                  : 'border-gold/15 hover:border-gold/40 bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#05080F] border border-gold/40 flex items-center justify-center text-amber-400">
                    <MaterialIcon name="Moon" size={22} />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-white">Modo Oscuro</h4>
                    <p className="text-xs text-slate-400">Elegancia nocturna & contraste dorado</p>
                  </div>
                </div>
                {isDark && <Badge variant="gold">Activo</Badge>}
              </div>
              <div className="h-24 rounded-xl bg-[#05080F] border border-gold/20 p-3 flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gold" />
                  <span className="h-2 w-24 rounded bg-slate-700" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded bg-slate-800" />
                  <div className="h-2 w-2/3 rounded bg-slate-800" />
                </div>
              </div>
            </button>

            {/* Tarjeta Modo Claro */}
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                addActivityLog('Apariencia', 'Cambio de Tema', 'Se activó el Modo Claro global.', 'info');
              }}
              className={`text-left p-6 rounded-2xl border-2 transition-all ${
                !isDark
                  ? 'border-gold bg-gold/10 shadow-xl shadow-gold/10'
                  : 'border-gold/15 hover:border-gold/40 bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center text-amber-500">
                    <MaterialIcon name="Sun" size={22} />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-white">Modo Claro</h4>
                    <p className="text-xs text-slate-400">Luminosidad diurna para eventos y oficina</p>
                  </div>
                </div>
                {!isDark && <Badge variant="gold">Activo</Badge>}
              </div>
              <div className="h-24 rounded-xl bg-[#F8FAFC] border border-slate-200 p-3 flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C5A059]" />
                  <span className="h-2 w-24 rounded bg-slate-300" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded bg-slate-200" />
                  <div className="h-2 w-2/3 rounded bg-slate-200" />
                </div>
              </div>
            </button>
          </div>
        </GlassCard>
      )}

      {/* =====================================================================
          SUB-SECCIÓN: LANDING (CONTACTO WHATSAPP Y DATOS PÚBLICOS)
         ===================================================================== */}
      {activeTab === 'landing' && (
        <GlassCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="luxury-font font-bold text-xl text-white">Configuración de la Landing</h3>
              <p className="text-xs text-slate-400 mt-1">
                Edita el número de WhatsApp, teléfono, redes sociales y todos los textos visibles en la página principal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const defaults = resetLandingConfig();
                setLandingForm(defaults);
                setLandingSavedMsg('Se restablecieron los valores predeterminados de la Landing.');
              }}
              className="px-4 py-2 rounded-full border border-gold/25 text-xs text-slate-300 hover:text-gold hover:border-gold/50 transition-colors flex items-center gap-1.5 w-fit"
            >
              <MaterialIcon name="RotateCcw" size={14} />
              <span>Restablecer</span>
            </button>
          </div>

          {landingSavedMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MaterialIcon name="CheckCircle2" size={16} />
                <span>{landingSavedMsg}</span>
              </div>
              <button onClick={() => setLandingSavedMsg(null)}>
                <MaterialIcon name="X" size={15} />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const saved = saveLandingConfig(landingForm);
              setLandingForm(saved);
              setLandingSavedMsg('Datos de la Landing guardados y publicados correctamente.');
            }}
            className="space-y-6"
          >
            {/* Contacto Directo y Redes */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-gold border-b border-gold/15 pb-2">
                Canales de Contacto y Redes Sociales
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Número de WhatsApp (solo dígitos, con código país) *
                  </label>
                  <input
                    required
                    type="text"
                    value={landingForm.whatsappNumber}
                    onChange={(e) => setLandingForm({ ...landingForm, whatsappNumber: e.target.value })}
                    placeholder="584120000000"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Teléfono para Llamadas *
                  </label>
                  <input
                    required
                    type="text"
                    value={landingForm.phoneNumber}
                    onChange={(e) => setLandingForm({ ...landingForm, phoneNumber: e.target.value })}
                    placeholder="+58 412 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Email de Contacto
                  </label>
                  <input
                    type="email"
                    value={landingForm.contactEmail}
                    onChange={(e) => setLandingForm({ ...landingForm, contactEmail: e.target.value })}
                    placeholder="contacto@3bdecoraciones.com"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Mensaje Predeterminado de WhatsApp
                  </label>
                  <input
                    type="text"
                    value={landingForm.whatsappDefaultMessage}
                    onChange={(e) => setLandingForm({ ...landingForm, whatsappDefaultMessage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Ubicación / Texto Showroom & Taller
                  </label>
                  <input
                    type="text"
                    value={landingForm.address}
                    onChange={(e) => setLandingForm({ ...landingForm, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    URL de Instagram
                  </label>
                  <input
                    type="url"
                    value={landingForm.instagramUrl}
                    onChange={(e) => setLandingForm({ ...landingForm, instagramUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    URL de Facebook
                  </label>
                  <input
                    type="url"
                    value={landingForm.facebookUrl}
                    onChange={(e) => setLandingForm({ ...landingForm, facebookUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Textos Principales de la Landing */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-gold border-b border-gold/15 pb-2">
                Textos y Encabezados de la Landing
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Badge Superior (Hero)
                  </label>
                  <input
                    type="text"
                    value={landingForm.heroBadge}
                    onChange={(e) => setLandingForm({ ...landingForm, heroBadge: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Título Principal (Hero)
                  </label>
                  <input
                    type="text"
                    value={landingForm.heroTitle}
                    onChange={(e) => setLandingForm({ ...landingForm, heroTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Descripción Principal (Hero)
                </label>
                <textarea
                  rows={2}
                  value={landingForm.heroSubtitle}
                  onChange={(e) => setLandingForm({ ...landingForm, heroSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Subtítulo Servicios
                  </label>
                  <input
                    type="text"
                    value={landingForm.servicesSubtitle}
                    onChange={(e) => setLandingForm({ ...landingForm, servicesSubtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Título Servicios
                  </label>
                  <input
                    type="text"
                    value={landingForm.servicesTitle}
                    onChange={(e) => setLandingForm({ ...landingForm, servicesTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Subtítulo Contacto
                  </label>
                  <input
                    type="text"
                    value={landingForm.contactSubtitle}
                    onChange={(e) => setLandingForm({ ...landingForm, contactSubtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                    Título Contacto
                  </label>
                  <input
                    type="text"
                    value={landingForm.contactTitle}
                    onChange={(e) => setLandingForm({ ...landingForm, contactTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Texto del Footer (Derechos de Autor)
                </label>
                <input
                  type="text"
                  value={landingForm.footerText}
                  onChange={(e) => setLandingForm({ ...landingForm, footerText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <GoldButton type="submit" className="px-8 py-3 text-xs uppercase tracking-wider flex items-center gap-2">
                <MaterialIcon name="Save" size={16} />
                <span>Guardar Configuración de Landing</span>
              </GoldButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* =====================================================================
          SUB-SECCIÓN 4: SISTEMA (RESPALDO, BORRADO CRÍTICO, AUDITORÍA)
         ===================================================================== */}
      {activeTab === 'sistema' && (
        <div className="space-y-6">
          {systemFeedback && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium ${
                systemFeedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {systemFeedback.type === 'success' ? <MaterialIcon name="CheckCircle2" size={18} /> : <MaterialIcon name="AlertTriangle" size={18} />}
                <span>{systemFeedback.text}</span>
              </div>
              <button onClick={() => setSystemFeedback(null)} className="hover:opacity-75">
                <MaterialIcon name="X" size={16} />
              </button>
            </div>
          )}

          {/* Respaldo e Importación + Zona de Peligro */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold">
                  <MaterialIcon name="HardDriveDownload" size={20} />
                </div>
                <div>
                  <h3 className="luxury-font font-bold text-lg text-white">Respaldo e Importación</h3>
                  <p className="text-xs text-slate-400">Exporta o restaura tu base de datos en JSON o SQL</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <GoldButton
                  onClick={() => {
                    exportDatabaseJSON();
                    setSystemFeedback({ type: 'success', text: 'Copia de seguridad JSON descargada.' });
                  }}
                  className="py-3 px-4 text-xs flex items-center justify-center gap-2"
                >
                  <MaterialIcon name="FileJson" size={16} />
                  <span>Respaldo JSON</span>
                </GoldButton>

                <GoldButton
                  variant="outline"
                  onClick={() => {
                    downloadSQLDump();
                    setSystemFeedback({ type: 'success', text: 'Archivo SQL exportado correctamente.' });
                  }}
                  className="py-3 px-4 text-xs flex items-center justify-center gap-2"
                >
                  <MaterialIcon name="Database" size={16} />
                  <span>Exportar SQL</span>
                </GoldButton>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-3 px-4 rounded-full border border-blue-400/40 text-blue-300 hover:bg-blue-500/10 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <MaterialIcon name="Upload" size={16} />
                  <span>Importar JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetToSeedData();
                    setSystemFeedback({ type: 'success', text: 'Datos de demostración restaurados.' });
                  }}
                  className="py-3 px-4 rounded-full border border-amber-400/40 text-amber-300 hover:bg-amber-500/10 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <MaterialIcon name="RotateCcw" size={16} />
                  <span>Restaurar Muestra</span>
                </button>
              </div>
            </GlassCard>

            {/* Zona de Peligro */}
            <GlassCard className="border-red-500/30 bg-red-500/[0.03]">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
                  <MaterialIcon name="AlertOctagon" size={20} />
                </div>
                <div>
                  <h3 className="luxury-font font-bold text-lg text-white">Zona de Peligro</h3>
                  <p className="text-xs text-slate-400">Eliminación total con confirmaciones dinámicas</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Esta operación vaciará por completo los registros de clientes ({dbCounts.clients}), cotizaciones ({dbCounts.quotations}), eventos ({dbCounts.events}), facturas ({dbCounts.invoices}), pagos ({dbCounts.payments}), equipo ({dbCounts.teamMembers}) y usuarios ({dbCounts.systemUsers}).
              </p>

              <button
                type="button"
                onClick={openWipeModal}
                className="w-full py-3 px-4 rounded-full bg-red-600/90 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/20"
              >
                <MaterialIcon name="Trash2" size={16} />
                <span>Eliminar Toda la Base de Datos</span>
              </button>
            </GlassCard>
          </div>

          {/* Registro de Actividades del Sistema */}
          <GlassCard>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="luxury-font font-bold text-lg text-white">
                  Registro de Actividades del Sistema ({filteredLogs.length})
                </h3>
                <p className="text-xs text-slate-400">Auditoría cronológica de operaciones, respaldos y cambios</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <MaterialIcon name="Search" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={e => setLogSearch(e.target.value)}
                    placeholder="Filtrar actividad..."
                    className="pl-8 pr-3 py-2 rounded-xl glass-input text-xs outline-none w-48"
                  />
                </div>
                <div className="w-44">
                  <LuxurySelect
                    value={logFilter}
                    onChange={(val) => setLogFilter(val as any)}
                    className="!py-2 text-xs"
                    options={[
                      { value: 'all', label: 'Todos los niveles' },
                      { value: 'info', label: 'Info' },
                      { value: 'success', label: 'Éxito' },
                      { value: 'warning', label: 'Advertencia' },
                      { value: 'danger', label: 'Crítico' }
                    ]}
                  />
                </div>
                {activityLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={clearActivityLogs}
                    className="px-3 py-2 rounded-xl border border-gold/20 text-xs text-slate-400 hover:text-red-400 hover:border-red-400/40 transition-colors"
                  >
                    Limpiar historial
                  </button>
                )}
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-gold/20 rounded-2xl">
                <MaterialIcon name="Activity" size={34} className="text-gold/50 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No hay actividades registradas aún.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {filteredLogs.map(log => {
                  const badgeVariant =
                    log.severity === 'danger'
                      ? 'danger'
                      : log.severity === 'warning'
                      ? 'warning'
                      : log.severity === 'success'
                      ? 'success'
                      : 'info';
                  return (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl border border-gold/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={badgeVariant}>{log.module}</Badge>
                          <span className="font-bold text-white">{log.action}</span>
                          <span className="text-slate-500">• por {log.user}</span>
                        </div>
                        <p className="text-slate-300">{log.details}</p>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* =====================================================================
          MODAL DE CONFIRMACIÓN DINÁMICA DE 3 PASOS PARA ELIMINACIÓN TOTAL
         ===================================================================== */}
      {wipeModalOpen && (
        <div className="fixed inset-0 z-[100] liquid-modal-backdrop flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl liquid-glass border border-red-500/40 p-6 md:p-8 shadow-2xl space-y-5 animate-smooth-scale">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center">
                  <MaterialIcon name="ShieldAlert" size={22} />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-red-400 tracking-widest">
                    Confirmación {wipeStep} de 3
                  </span>
                  <h4 className="luxury-font font-bold text-lg text-white">Eliminar Toda la Base de Datos</h4>
                </div>
              </div>
              <button onClick={() => setWipeModalOpen(false)} className="text-slate-400 hover:text-white">
                <MaterialIcon name="X" size={20} />
              </button>
            </div>

            {wipeStep === 1 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Estás a punto de borrar permanentemente toda la información almacenada en el sistema. Se eliminarán:
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Clientes: <strong className="text-white">{dbCounts.clients}</strong></div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Cotizaciones: <strong className="text-white">{dbCounts.quotations}</strong></div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Eventos: <strong className="text-white">{dbCounts.events}</strong></div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Facturas / Pagos: <strong className="text-white">{dbCounts.invoices + dbCounts.payments}</strong></div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Equipo: <strong className="text-white">{dbCounts.teamMembers}</strong></div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-red-500/20">Usuarios: <strong className="text-white">{dbCounts.systemUsers}</strong></div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setWipeModalOpen(false)}
                    className="px-4 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => setWipeStep(2)}
                    className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Continuar (Paso 2)
                  </button>
                </div>
              </div>
            )}

            {wipeStep === 2 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Para verificar que no es un error accidental, escribe exactamente el código dinámico generado:
                </p>
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center font-mono text-lg font-bold tracking-widest text-red-300 select-none">
                  {dynamicCode}
                </div>
                <input
                  type="text"
                  value={codeInput}
                  onChange={e => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Ingresa el código exacto"
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono text-center outline-none"
                />
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setWipeStep(1)}
                    className="px-4 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5"
                  >
                    Atrás
                  </button>
                  <button
                    disabled={codeInput.trim() !== dynamicCode}
                    onClick={() => setWipeStep(3)}
                    className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Validar Código (Paso 3)
                  </button>
                </div>
              </div>
            )}

            {wipeStep === 3 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Última confirmación: escribe <strong className="text-red-400">ELIMINAR TODO</strong> y marca la casilla de responsabilidad.
                </p>
                <input
                  type="text"
                  value={phraseInput}
                  onChange={e => setPhraseInput(e.target.value)}
                  placeholder="Escribe: ELIMINAR TODO"
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-center outline-none"
                />
                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wipeAckChecked}
                    onChange={e => setWipeAckChecked(e.target.checked)}
                    className="mt-0.5 accent-red-500"
                  />
                  <span>Confirmo que esta acción es irreversible y deseo eliminar toda la base de datos.</span>
                </label>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setWipeStep(2)}
                    className="px-4 py-2.5 rounded-full text-xs text-slate-300 hover:bg-white/5"
                  >
                    Atrás
                  </button>
                  <button
                    disabled={phraseInput.trim().toUpperCase() !== 'ELIMINAR TODO' || !wipeAckChecked}
                    onClick={executeTotalWipe}
                    className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Confirmar Eliminación Total
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsView;
