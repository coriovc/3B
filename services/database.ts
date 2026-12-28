import { Client, Quotation, EventItem, Invoice, PaymentItem, Employee, TeamMember, SystemUser, ActivityLog, LandingConfig, LandingQuoteRequest, InventoryItem, DispatchChecklist } from '../types';

// Claves de almacenamiento
const STORAGE_KEYS = {
  CLIENTS: '3b_clients',
  QUOTATIONS: '3b_quotations',
  EVENTS: '3b_events',
  INVOICES: '3b_invoices',
  PAYMENTS: '3b_payments',
  EMPLOYEES: '3b_employees',
  TEAM_MEMBERS: '3b_team_members',
  SYSTEM_USERS: '3b_system_users',
  ACTIVITY_LOGS: '3b_activity_logs',
  LANDING_CONFIG: '3b_landing_config',
  LANDING_QUOTES: '3b_landing_quotes',
  INVENTORY: '3b_inventory',
  DISPATCH_CHECKLISTS: '3b_dispatch_checklists',
  INITIALIZED: '3b_db_initialized_v2'
};

// Evento custom para reactividad entre componentes
export const DB_CHANGE_EVENT = '3b_database_updated';
const notifyChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT));
  }
};

// --- SINCRONIZACIÓN CON API PHP + MYSQL ---
const getApiEndpoint = (): string => {
  const customUrl = (import.meta as unknown as { env?: Record<string, string> })?.env?.VITE_API_URL;
  if (customUrl) return customUrl;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/3B')) {
    return '/3B/api/sync.php';
  }
  return './api/sync.php';
};

let pendingSyncBatch: Record<string, unknown> = {};
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let isSyncingFromRemote = false;

const flushRemoteSync = async () => {
  const batch = pendingSyncBatch;
  pendingSyncBatch = {};
  syncTimer = null;

  if (Object.keys(batch).length === 0 || typeof window === 'undefined') return;

  try {
    await fetch(getApiEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: batch }),
    });
  } catch (err) {
    console.warn('No se pudo sincronizar con MySQL (modo offline local activo):', err);
  }
};

const queueRemoteSync = (key: string, value: unknown) => {
  if (isSyncingFromRemote || typeof window === 'undefined') return;
  pendingSyncBatch[key] = value;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void flushRemoteSync();
  }, 150);
};

const saveStorageItem = (key: string, serializedValue: string, syncRemote = true) => {
  localStorage.setItem(key, serializedValue);
  if (syncRemote && key !== STORAGE_KEYS.INITIALIZED) {
    try {
      queueRemoteSync(key, JSON.parse(serializedValue));
    } catch {
      queueRemoteSync(key, serializedValue);
    }
  }
};

export const syncFromServer = async (): Promise<boolean> => {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch(getApiEndpoint(), { method: 'GET' });
    if (!res.ok) return false;
    const json = await res.json();
    if (!json?.ok || typeof json.data !== 'object') return false;

    const remoteData = json.data as Record<string, unknown>;
    const remoteKeys = Object.keys(remoteData);

    if (remoteKeys.length > 0) {
      isSyncingFromRemote = true;
      try {
        for (const [key, val] of Object.entries(remoteData)) {
          localStorage.setItem(key, JSON.stringify(val));
        }
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      } finally {
        isSyncingFromRemote = false;
      }
      notifyChange();
    } else {
      // Base de datos remota vacía: subir datos semilla iniciales
      const initialBatch: Record<string, unknown> = {};
      for (const key of Object.values(STORAGE_KEYS)) {
        if (key === STORAGE_KEYS.INITIALIZED) continue;
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            initialBatch[key] = JSON.parse(raw);
          } catch {
            initialBatch[key] = raw;
          }
        }
      }
      if (Object.keys(initialBatch).length > 0) {
        await fetch(getApiEndpoint(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: initialBatch }),
        });
      }
    }
    return true;
  } catch (err) {
    console.warn('API MySQL no disponible, usando caché localStorage:', err);
    return false;
  }
};

// DATOS SEMILLA INICIALES DE LUJO
const SEED_CLIENTS: Client[] = [
  {
    id: 'CLI-001',
    name: 'Valeria Montes de Oca',
    company: 'Montes de Oca Holdings',
    phone: '+58 412 876 5432',
    email: 'valeria.montes@holding.com',
    type: 'Persona',
    city: 'Caracas',
    address: 'Altamira Norte, Res. Mirador Penthouse',
    eventInterest: 'Boda',
    budgetEstimate: 285000,
    notes: 'Boda imperial blanco y oro con candelabros de cristal y senderos de velas aromáticas.',
    status: 'Activo',
    createdAt: '2026-08-15',
    totalSpent: 330000,
    eventsCount: 2
  },
  {
    id: 'CLI-002',
    name: 'Carlos Eduardo Mendoza',
    company: 'Grupo Inmobiliario Nexus',
    phone: '+58 414 123 4567',
    email: 'carlos.mendoza@nexuscorp.com',
    type: 'Empresa',
    city: 'Valencia',
    address: 'Av. Bolívar Norte, Torre Nexus Empresarial',
    eventInterest: 'Corporativo',
    budgetEstimate: 350000,
    notes: 'Gala anual corporativa con iluminación perimetral y backing de prensa volumétrico.',
    status: 'Activo',
    createdAt: '2026-08-20',
    totalSpent: 350000,
    eventsCount: 1
  },
  {
    id: 'CLI-003',
    name: 'Mariana Silveira',
    company: 'Familia Silveira',
    phone: '+58 424 987 6543',
    email: 'mariana.silveira@gmail.com',
    type: 'Persona',
    city: 'Maracay',
    address: 'Urb. La Soledad, Quinta Las Rosas',
    eventInterest: 'XV Años',
    budgetEstimate: 195000,
    notes: 'Temática de bosque encantado con cerezos en flor, micro-leds colgantes y vals en las nubes.',
    status: 'Activo',
    createdAt: '2026-09-02',
    totalSpent: 195000,
    eventsCount: 1
  },
  {
    id: 'CLI-004',
    name: 'Dr. Andrés Rivas',
    company: 'Clínica San Rafael',
    phone: '+58 416 333 7788',
    email: 'andres.rivas@sanrafael.com',
    type: 'Persona',
    city: 'Caracas',
    address: 'Valle Arriba, Calle Los Laureles',
    eventInterest: 'Aniversario',
    budgetEstimate: 140000,
    notes: 'Celebración de 25 años de matrimonio. Mesa imperial con cristalería tallada y flower runners.',
    status: 'Activo',
    createdAt: '2026-09-10',
    totalSpent: 140000,
    eventsCount: 1
  },
  {
    id: 'CLI-005',
    name: 'Sofía Benítez',
    company: 'Moda & Estilo Boutique',
    phone: '+58 412 555 9911',
    email: 'sofia@modayestilo.com',
    type: 'Empresa',
    city: 'Caracas',
    address: 'Las Mercedes, Calle París',
    eventInterest: 'Corporativo',
    budgetEstimate: 180000,
    notes: 'Pasarela y lanzamiento de temporada. Requiere tarima acrílica espejada e iluminación blanca fría.',
    status: 'Prospecto',
    createdAt: '2026-10-01',
    totalSpent: 0,
    eventsCount: 0
  },
  {
    id: 'CLI-006',
    name: 'Fernando Castillo',
    company: '',
    phone: '+58 414 444 2200',
    email: 'fernando.castillo@outlook.com',
    type: 'Persona',
    city: 'Caracas',
    address: 'El Hatillo, Conjunto Los Robles',
    eventInterest: 'Boda',
    budgetEstimate: 220000,
    notes: 'Boda campestre al atardecer bajo carpa transparente con 10,000 micro-bombillos.',
    status: 'Activo',
    createdAt: '2026-10-05',
    totalSpent: 0,
    eventsCount: 1
  }
];

const SEED_EMPLOYEES: Employee[] = [
  { 
    id: 'EMP-01', 
    name: 'Elena Rostova', 
    role: 'Directora Creativa & Florista Master', 
    email: 'elena@3bdecoraciones.com', 
    phone: '+58 412 111 2233', 
    salary: 35000, 
    status: 'Activo', 
    department: 'Diseño',
    specialty: 'Arte Floral de Gran Escala & Centros de Mesa Imperiales',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    notes: 'Líder en diseño botánico europeo. Responsable de selección floral en viveros premium.'
  },
  { 
    id: 'EMP-02', 
    name: 'Marcos Silva', 
    role: 'Jefe de Montaje y Estructuras', 
    email: 'marcos@3bdecoraciones.com', 
    phone: '+58 414 222 3344', 
    salary: 26000, 
    status: 'Activo', 
    department: 'Operaciones',
    specialty: 'Truss Panorámicos, Entarimados & Hangares Transparentes',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    notes: 'Certificación en seguridad estructural y anclaje para eventos masivos.'
  },
  { 
    id: 'EMP-03', 
    name: 'Roberto Gómez', 
    role: 'Ingeniero de Iluminación & Efectos', 
    email: 'roberto@3bdecoraciones.com', 
    phone: '+58 424 333 4455', 
    salary: 28000, 
    status: 'Activo', 
    department: 'Técnica',
    specialty: 'Cabezales Robóticos DMX, Micro-Leds Cálidos & Pirotecnia Fría',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    notes: 'Programador de shows lumínicos para entrada de novios y hora loca premium.'
  },
  { 
    id: 'EMP-04', 
    name: 'Patricia Mora', 
    role: 'Coordinadora de Eventos & Protocolo', 
    email: 'patricia@3bdecoraciones.com', 
    phone: '+58 416 444 5566', 
    salary: 24000, 
    status: 'Activo', 
    department: 'Operaciones',
    specialty: 'Timing de Minuto a Minuto, Protocolo Nupcial & Atención VIP',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
    notes: 'Enlace directo con wedding planners y gerentes de locación.'
  },
  { 
    id: 'EMP-05', 
    name: 'Gabriel Soto', 
    role: 'Diseñador Escenográfico 3D', 
    email: 'gabriel@3bdecoraciones.com', 
    phone: '+58 412 555 6677', 
    salary: 25000, 
    status: 'Activo', 
    department: 'Diseño',
    specialty: 'Renders Fotorrealistas en Blender & Planimetría CAD',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    notes: 'Modela los planos a escala antes de que el equipo inicie el montaje.'
  }
];

const SEED_EVENTS: EventItem[] = [
  {
    id: 'EV-101',
    title: 'Boda Imperial Valeria & Alejandro',
    clientId: 'CLI-001',
    clientName: 'Valeria Montes de Oca',
    clientEmail: 'valeria.montes@holding.com',
    clientPhone: '+58 412 876 5432',
    date: '2026-10-28',
    location: 'Salón Real Las Nubes',
    theme: 'Imperial Blanco & Oro',
    guestCount: 220,
    budget: 285000,
    status: 'Confirmed',
    notes: 'Montaje 3D con candelabros de cristal y senderos florales.',
    assignedTeam: ['Elena Rostova', 'Marcos Silva', 'Gabriel Soto']
  },
  {
    id: 'EV-102',
    title: 'Gala Anual de Fin de Año Nexus Corp',
    clientId: 'CLI-002',
    clientName: 'Carlos Eduardo Mendoza',
    clientEmail: 'carlos.mendoza@nexuscorp.com',
    clientPhone: '+58 414 123 4567',
    date: '2026-11-15',
    location: 'Centro Internacional de Convenciones',
    theme: 'Midnight Velvet & Gold',
    guestCount: 350,
    budget: 350000,
    status: 'Confirmed',
    notes: 'Iluminación robótica y mobiliario lounge en terciopelo.',
    assignedTeam: ['Elena Rostova', 'Roberto Gómez', 'Patricia Mora']
  },
  {
    id: 'EV-103',
    title: 'XV Años Mariana - Bosque Encantado',
    clientId: 'CLI-003',
    clientName: 'Mariana Silveira',
    clientEmail: 'mariana.silveira@gmail.com',
    clientPhone: '+58 424 987 6543',
    date: '2026-11-02',
    location: 'Quinta Esmeralda',
    theme: 'Fantasía de Cerezo & Hadas',
    guestCount: 180,
    budget: 195000,
    status: 'Confirmed',
    notes: 'Pista LED, niebla de hielo seco y chisperos fríos.',
    assignedTeam: ['Elena Rostova', 'Marcos Silva']
  },
  {
    id: 'EV-104',
    title: 'Bodas de Plata Dr. Andrés Rivas',
    clientId: 'CLI-004',
    clientName: 'Dr. Andrés Rivas',
    clientEmail: 'andres.rivas@sanrafael.com',
    clientPhone: '+58 416 333 7788',
    date: '2026-10-24',
    location: 'Country Club Metropolitano',
    theme: 'Cristal Austriaco & Rosa Inglesa',
    guestCount: 90,
    budget: 140000,
    status: 'Confirmed',
    notes: 'Cena de etiqueta, flower runners y vajilla con filo de oro.',
    assignedTeam: ['Gabriel Soto', 'Patricia Mora']
  },
  {
    id: 'EV-105',
    title: 'Pasarela Moda & Estilo Runway',
    clientId: 'CLI-005',
    clientName: 'Sofía Benítez',
    clientEmail: 'sofia@modayestilo.com',
    clientPhone: '+58 412 555 9911',
    date: '2026-11-20',
    location: 'Terraza Magnolia',
    theme: 'Minimalista Oro & Negro',
    guestCount: 120,
    budget: 180000,
    status: 'Pending',
    notes: 'Fondo de prensa de autor y tarima iluminada.',
    assignedTeam: ['Roberto Gómez']
  },
  {
    id: 'EV-106',
    title: 'Boda Campestre Fernando & Daniela',
    clientId: 'CLI-006',
    clientName: 'Fernando Castillo',
    clientEmail: 'fernando.castillo@outlook.com',
    clientPhone: '+58 414 444 2200',
    date: '2026-12-05',
    location: 'Hacienda San José',
    theme: 'Boho Chic & Micro-Leds',
    guestCount: 160,
    budget: 220000,
    status: 'Pending',
    notes: 'Techo panorámico bajo carpa transparente.',
    assignedTeam: ['Marcos Silva']
  }
];

const SEED_QUOTATIONS: Quotation[] = [
  {
    id: 'QT-8901',
    clientId: 'CLI-001',
    clientName: 'Valeria Montes de Oca',
    clientEmail: 'valeria.montes@holding.com',
    clientPhone: '+58 412 876 5432',
    eventDate: '2026-10-28',
    eventType: 'Boda',
    items: [
      { id: '1', description: 'Diseño Conceptual & Altar Nupcial Floral', quantity: 1, unitPrice: 85000 },
      { id: '2', description: 'Candelabros de Cristal de Bohemia (Juego de 20)', quantity: 20, unitPrice: 4000 },
      { id: '3', description: 'Techo Drapeado en Seda con Micro-Leds', quantity: 1, unitPrice: 65000 },
      { id: '4', description: 'Mesas Imperiales Espejadas y Sillas Dior', quantity: 22, unitPrice: 2500 }
    ],
    total: 285000,
    status: 'Approved',
    createdAt: '2026-09-12'
  },
  {
    id: 'QT-8902',
    clientId: 'CLI-002',
    clientName: 'Carlos Eduardo Mendoza',
    clientEmail: 'carlos.mendoza@nexuscorp.com',
    clientPhone: '+58 414 123 4567',
    eventDate: '2026-11-15',
    eventType: 'Corporativo',
    items: [
      { id: '1', description: 'Escenario Principal & Podium de Lujo', quantity: 1, unitPrice: 120000 },
      { id: '2', description: 'Iluminación Arquitectónica Perimetral Robótica', quantity: 1, unitPrice: 90000 },
      { id: '3', description: 'Salas Lounge Velvet & Mesas de Centro Doradas', quantity: 14, unitPrice: 10000 }
    ],
    total: 350000,
    status: 'Approved',
    createdAt: '2026-09-20'
  },
  {
    id: 'QT-8903',
    clientId: 'CLI-003',
    clientName: 'Mariana Silveira',
    clientEmail: 'mariana.silveira@gmail.com',
    clientPhone: '+58 424 987 6543',
    eventDate: '2026-11-02',
    eventType: 'XV Años',
    items: [
      { id: '1', description: 'Escenografía Bosque Encantado con Cerezos', quantity: 1, unitPrice: 75000 },
      { id: '2', description: 'Pista de Baile LED con Monograma Dorado', quantity: 1, unitPrice: 50000 },
      { id: '3', description: 'Efecto Nubes (Hielo Seco) & 6 Chisperos Fríos', quantity: 1, unitPrice: 35000 },
      { id: '4', description: 'Centros de Mesa con Luces de Hadas', quantity: 18, unitPrice: 1944.44 }
    ],
    total: 195000,
    status: 'Approved',
    createdAt: '2026-10-01'
  },
  {
    id: 'QT-8904',
    clientId: 'CLI-004',
    clientName: 'Dr. Andrés Rivas',
    clientEmail: 'andres.rivas@sanrafael.com',
    clientPhone: '+58 416 333 7788',
    eventDate: '2026-10-24',
    eventType: 'Aniversario',
    items: [
      { id: '1', description: 'Flower Runners con Rosas Inglesas y Eucalipto', quantity: 6, unitPrice: 12000 },
      { id: '2', description: 'Vajilla con Borde de Oro & Cristalería Fina', quantity: 90, unitPrice: 400 },
      { id: '3', description: 'Candelabros y Velas Cónicas Flotantes', quantity: 1, unitPrice: 32000 }
    ],
    total: 140000,
    status: 'Approved',
    createdAt: '2026-10-05'
  },
  {
    id: 'QT-8905',
    clientId: 'CLI-005',
    clientName: 'Sofía Benítez',
    clientEmail: 'sofia@modayestilo.com',
    clientPhone: '+58 412 555 9911',
    eventDate: '2026-11-20',
    eventType: 'Corporativo',
    items: [
      { id: '1', description: 'Pasarela Espejada con Iluminación LED', quantity: 1, unitPrice: 100000 },
      { id: '2', description: 'Backdrop de Prensa Floral & Acrílico', quantity: 1, unitPrice: 80000 }
    ],
    total: 180000,
    status: 'Sent',
    createdAt: '2026-10-14'
  },
  {
    id: 'QT-8906',
    clientId: 'CLI-006',
    clientName: 'Fernando Castillo',
    clientEmail: 'fernando.castillo@outlook.com',
    clientPhone: '+58 414 444 2200',
    eventDate: '2026-12-05',
    eventType: 'Boda',
    items: [
      { id: '1', description: 'Carpa Panorámica Transparente con Iluminación', quantity: 1, unitPrice: 130000 },
      { id: '2', description: 'Mobiliario Rústico Chic & Arreglos Silvestres', quantity: 1, unitPrice: 90000 }
    ],
    total: 220000,
    status: 'Sent',
    createdAt: '2026-10-16'
  },
  {
    id: 'QT-8907',
    clientId: 'CLI-001',
    clientName: 'Valeria Montes de Oca',
    clientEmail: 'valeria.montes@holding.com',
    clientPhone: '+58 412 876 5432',
    eventDate: '2026-10-27',
    eventType: 'Coctel de Bienvenida',
    items: [
      { id: '1', description: 'Barra de Coctelería con Follaje y Luces Neón', quantity: 1, unitPrice: 45000 }
    ],
    total: 45000,
    status: 'Draft',
    createdAt: '2026-10-18'
  }
];

const SEED_INVOICES: Invoice[] = [
  {
    id: 'QT-8901',
    invoiceNumber: 'FAC-2026-1001',
    clientId: 'CLI-001',
    clientName: 'Valeria Montes de Oca',
    clientEmail: 'valeria.montes@holding.com',
    eventDate: '2026-10-28',
    eventType: 'Boda',
    items: SEED_QUOTATIONS[0].items,
    total: 285000,
    status: 'Approved',
    createdAt: '2026-09-15',
    dueDate: '2026-10-20',
    paymentStatus: 'Paid'
  },
  {
    id: 'QT-8902',
    invoiceNumber: 'FAC-2026-1002',
    clientId: 'CLI-002',
    clientName: 'Carlos Eduardo Mendoza',
    clientEmail: 'carlos.mendoza@nexuscorp.com',
    eventDate: '2026-11-15',
    eventType: 'Corporativo',
    items: SEED_QUOTATIONS[1].items,
    total: 350000,
    status: 'Approved',
    createdAt: '2026-09-25',
    dueDate: '2026-11-01',
    paymentStatus: 'Paid'
  },
  {
    id: 'QT-8903',
    invoiceNumber: 'FAC-2026-1003',
    clientId: 'CLI-003',
    clientName: 'Mariana Silveira',
    clientEmail: 'mariana.silveira@gmail.com',
    eventDate: '2026-11-02',
    eventType: 'XV Años',
    items: SEED_QUOTATIONS[2].items,
    total: 195000,
    status: 'Approved',
    createdAt: '2026-10-02',
    dueDate: '2026-10-25',
    paymentStatus: 'Paid'
  },
  {
    id: 'QT-8904',
    invoiceNumber: 'FAC-2026-1004',
    clientId: 'CLI-004',
    clientName: 'Dr. Andrés Rivas',
    clientEmail: 'andres.rivas@sanrafael.com',
    eventDate: '2026-10-24',
    eventType: 'Aniversario',
    items: SEED_QUOTATIONS[3].items,
    total: 140000,
    status: 'Approved',
    createdAt: '2026-10-08',
    dueDate: '2026-10-15',
    paymentStatus: 'Paid'
  },
  {
    id: 'QT-8905',
    invoiceNumber: 'FAC-2026-1005',
    clientId: 'CLI-005',
    clientName: 'Sofía Benítez',
    clientEmail: 'sofia@modayestilo.com',
    eventDate: '2026-11-20',
    eventType: 'Corporativo',
    items: SEED_QUOTATIONS[4].items,
    total: 180000,
    status: 'Sent',
    createdAt: '2026-10-14',
    dueDate: '2026-11-10',
    paymentStatus: 'Pending'
  }
];

const SEED_PAYMENTS: PaymentItem[] = [
  { id: 'PAY-01', title: 'Nómina Staff de Montaje & Logística', amount: 45000, date: '2026-10-15', type: 'Employee', recipient: 'Staff de Montaje', status: 'Paid', category: 'Nómina' },
  { id: 'PAY-02', title: 'Honorarios Florista Master Elena Rostova', amount: 35000, date: '2026-10-15', type: 'Employee', recipient: 'Elena Rostova', status: 'Paid', category: 'Honorarios' },
  { id: 'PAY-03', title: 'Proveedor Flores Casa Real - Rosas & Orquídeas', amount: 48000, date: '2026-10-10', type: 'Supplier', recipient: 'Casa Flores SC', status: 'Paid', category: 'Flores' },
  { id: 'PAY-04', title: 'Alquiler Estructuras & Truss de Iluminación', amount: 32000, date: '2026-10-12', type: 'Supplier', recipient: 'Estructuras Andamios Pro', status: 'Paid', category: 'Estructuras' },
  { id: 'PAY-05', title: 'Pirotecnia Fría & Hielo Seco para Vals', amount: 16500, date: '2026-10-18', type: 'Supplier', recipient: 'Efectos Especiales FX', status: 'Paid', category: 'Efectos' },
  { id: 'PAY-06', title: 'Importación Cristalería Tallada & Candelabros', amount: 28000, date: '2026-10-05', type: 'Supplier', recipient: 'Bohemia Crystal Import', status: 'Paid', category: 'Mobiliario' },
  { id: 'PAY-07', title: 'Nómina Operaciones & Iluminación Roberto Gómez', amount: 28000, date: '2026-10-15', type: 'Employee', recipient: 'Roberto Gómez', status: 'Paid', category: 'Nómina' },
  { id: 'PAY-08', title: 'Combustible & Mantenimiento Flota de Camiones', amount: 12500, date: '2026-10-14', type: 'Operational', recipient: 'Logística 3B', status: 'Paid', category: 'Transporte' }
];

// INICIALIZADOR DE BASE DE DATOS LOCAL
export const initDatabase = () => {
  if (typeof window === 'undefined') return;

  const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
  if (!initialized) {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(SEED_CLIENTS));
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(SEED_EMPLOYEES));
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(SEED_QUOTATIONS));
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(SEED_INVOICES));
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(SEED_PAYMENTS));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    notifyChange();
  }
};

// Auto-inicializar al importar y sincronizar con MySQL
initDatabase();
void syncFromServer();

// --- REPOSITORIO DE CLIENTES ---
export const getClients = (): Client[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    return raw ? JSON.parse(raw) : SEED_CLIENTS;
  } catch (e) {
    return SEED_CLIENTS;
  }
};

export const getClientById = (id: string): Client | undefined => {
  return getClients().find(c => c.id === id);
};

export const saveClient = (client: Partial<Client> & { name: string; phone: string; email: string }): Client => {
  const clients = getClients();
  const isEditing = !!client.id;
  
  const savedClient: Client = {
    id: isEditing ? client.id! : `CLI-${Date.now().toString().slice(-4)}`,
    name: client.name,
    company: client.company || '',
    phone: client.phone,
    email: client.email,
    type: client.type || 'Persona',
    address: client.address || '',
    city: client.city || '',
    eventInterest: client.eventInterest || 'Boda',
    budgetEstimate: Number(client.budgetEstimate) || 0,
    notes: client.notes || '',
    status: client.status || 'Activo',
    createdAt: client.createdAt || new Date().toISOString().split('T')[0],
    totalSpent: client.totalSpent || 0,
    eventsCount: client.eventsCount || 0
  };

  const updated = isEditing
    ? clients.map(c => c.id === savedClient.id ? savedClient : c)
    : [savedClient, ...clients];

  saveStorageItem(STORAGE_KEYS.CLIENTS, JSON.stringify(updated));
  notifyChange();
  return savedClient;
};

export const deleteClient = (id: string) => {
  const clients = getClients().filter(c => c.id !== id);
  saveStorageItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  notifyChange();
};

// --- REPOSITORIO DE COTIZACIONES ---
export const getQuotations = (): Quotation[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.QUOTATIONS);
    return raw ? JSON.parse(raw) : SEED_QUOTATIONS;
  } catch (e) {
    return SEED_QUOTATIONS;
  }
};

export const getQuotationById = (id: string): Quotation | undefined => {
  return getQuotations().find(q => q.id === id);
};

export const saveQuotation = (quotation: Quotation): Quotation => {
  const quotations = getQuotations();
  const isEditing = quotations.some(q => q.id === quotation.id);

  const updated = isEditing
    ? quotations.map(q => q.id === quotation.id ? quotation : q)
    : [quotation, ...quotations];

  saveStorageItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(updated));

  // Al cotizar un evento, guardarlo automáticamente en el calendario como "Pending" (Sin confirmar)
  // y si se aprueba la cotización, actualizarlo a "Confirmed" y generar el recibo.
  syncQuotationEvent(quotation);
  if (quotation.status === 'Approved') {
    syncApprovedQuotationToInvoiceAndEvent(quotation);
  }

  notifyChange();
  return quotation;
};

export const deleteQuotation = (id: string) => {
  const quotes = getQuotations().filter(q => q.id !== id);
  saveStorageItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(quotes));
  notifyChange();
};

const syncQuotationEvent = (quote: Quotation) => {
  const events = getEvents();
  const linkedId = `EV-${quote.id}`;
  const existing = events.find(e => e.id === linkedId);
  const nextStatus: EventItem['status'] =
    quote.status === 'Approved'
      ? 'Confirmed'
      : quote.status === 'Cancelled'
        ? 'Cancelled'
        : existing?.status === 'Confirmed' || existing?.status === 'Completed'
          ? existing.status
          : 'Pending';

  const eventObj: EventItem = {
    id: linkedId,
    title: `${quote.eventType} - ${quote.clientName}`,
    clientId: quote.clientId,
    clientName: quote.clientName,
    clientEmail: quote.clientEmail,
    clientPhone: quote.clientPhone,
    date: quote.eventDate || existing?.date || new Date().toISOString().split('T')[0],
    location: existing?.location || 'Por definir con el cliente',
    theme: quote.eventType,
    guestCount: existing?.guestCount || 150,
    budget: quote.total,
    status: nextStatus,
    notes: quote.notes || existing?.notes || 'Generado automáticamente desde cotización.',
    assignedTeam: existing?.assignedTeam || ['Elena Rostova', 'Marcos Silva'],
    cardColor: existing?.cardColor || 'amber',
  };

  const updatedEvents = existing
    ? events.map(e => (e.id === linkedId ? eventObj : e))
    : [eventObj, ...events];

  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(updatedEvents));
};

// Sincronización automática de cotización aprobada
const syncApprovedQuotationToInvoiceAndEvent = (quote: Quotation) => {
  // Factura
  const invoices = getInvoices();
  if (!invoices.some(inv => inv.id === quote.id)) {
    const newInvoice: Invoice = {
      ...quote,
      invoiceNumber: `FAC-2026-${Date.now().toString().slice(-4)}`,
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      paymentStatus: 'Pending'
    };
    saveStorageItem(STORAGE_KEYS.INVOICES, JSON.stringify([newInvoice, ...invoices]));
  }

  // Evento
  const events = getEvents();
  if (!events.some(e => e.id === `EV-${quote.id}`)) {
    const newEvent: EventItem = {
      id: `EV-${quote.id}`,
      title: `${quote.eventType} - ${quote.clientName}`,
      clientId: quote.clientId,
      clientName: quote.clientName,
      clientEmail: quote.clientEmail,
      clientPhone: quote.clientPhone,
      date: quote.eventDate || new Date().toISOString().split('T')[0],
      location: 'Por definir con el cliente',
      theme: quote.eventType,
      guestCount: 150,
      budget: quote.total,
      status: 'Confirmed',
      notes: quote.notes || 'Generado automáticamente desde cotización aprobada.',
      assignedTeam: ['Elena Rostova', 'Marcos Silva']
    };
    saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify([newEvent, ...events]));
  }
};

// --- REPOSITORIO DE EVENTOS ---
export const getEvents = (): EventItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EVENTS);
    return raw ? JSON.parse(raw) : SEED_EVENTS;
  } catch (e) {
    return SEED_EVENTS;
  }
};

export const saveEvent = (event: EventItem): EventItem => {
  const events = getEvents();
  const exists = events.some(e => e.id === event.id);
  const updated = exists
    ? events.map(e => e.id === event.id ? event : e)
    : [event, ...events];

  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));
  notifyChange();
  return event;
};

export const deleteEvent = (id: string) => {
  const events = getEvents().filter(e => e.id !== id);
  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
  notifyChange();
};

// --- REPOSITORIO DE FACTURAS ---
export const getInvoices = (): Invoice[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICES);
    return raw ? JSON.parse(raw) : SEED_INVOICES;
  } catch (e) {
    return SEED_INVOICES;
  }
};

export const saveInvoice = (invoice: Invoice): Invoice => {
  const invoices = getInvoices();
  const exists = invoices.some(i => i.id === invoice.id || i.invoiceNumber === invoice.invoiceNumber);
  const updated = exists
    ? invoices.map(i => (i.id === invoice.id || i.invoiceNumber === invoice.invoiceNumber) ? invoice : i)
    : [invoice, ...invoices];

  saveStorageItem(STORAGE_KEYS.INVOICES, JSON.stringify(updated));
  notifyChange();
  return invoice;
};

// --- REPOSITORIO DE PAGOS / GASTOS ---
export const getPayments = (): PaymentItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
    return raw ? JSON.parse(raw) : SEED_PAYMENTS;
  } catch (e) {
    return SEED_PAYMENTS;
  }
};

export const savePayment = (payment: PaymentItem): PaymentItem => {
  const payments = getPayments();
  const exists = payments.some(p => p.id === payment.id);
  const updated = exists
    ? payments.map(p => p.id === payment.id ? payment : p)
    : [payment, ...payments];

  saveStorageItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(updated));
  notifyChange();
  return payment;
};

// --- REPOSITORIO DE EMPLEADOS ---
export const getEmployees = (): Employee[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    return raw ? JSON.parse(raw) : SEED_EMPLOYEES;
  } catch (e) {
    return SEED_EMPLOYEES;
  }
};

export const saveEmployee = (emp: Employee): Employee => {
  const emps = getEmployees();
  const exists = emps.some(e => e.id === emp.id);
  const updated = exists
    ? emps.map(e => e.id === emp.id ? emp : e)
    : [emp, ...emps];

  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(updated));

  // Sincronizar bidireccionalmente con Equipo (Ajustes -> Equipo)
  const teamRaw = localStorage.getItem(STORAGE_KEYS.TEAM_MEMBERS);
  if (teamRaw !== null) {
    const team: TeamMember[] = JSON.parse(teamRaw);
    const parts = emp.name.trim().split(/\s+/);
    const firstName = parts[0] || emp.name;
    const lastName = parts.slice(1).join(' ') || '';
    const existingMember = team.find(m => m.id === emp.id);
    const syncedMember: TeamMember = existingMember
      ? { ...existingMember, firstName, lastName, salary: emp.salary }
      : {
          id: emp.id,
          firstName,
          lastName,
          cedula: 'Por asignar',
          salary: emp.salary,
          assignedEventId: '',
          assignedEventTitle: '',
          createdAt: new Date().toISOString()
        };
    const updatedTeam = existingMember
      ? team.map(m => (m.id === emp.id ? syncedMember : m))
      : [syncedMember, ...team];
    saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(updatedTeam));
  }

  notifyChange();
  return emp;
};

export const getEmployeeById = (id: string): Employee | undefined => {
  return getEmployees().find(e => e.id === id);
};

export const deleteEmployee = (id: string) => {
  const emps = getEmployees().filter(e => e.id !== id);
  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(emps));

  // Sincronizar eliminación con Equipo
  const teamRaw = localStorage.getItem(STORAGE_KEYS.TEAM_MEMBERS);
  if (teamRaw !== null) {
    const team: TeamMember[] = JSON.parse(teamRaw).filter((m: TeamMember) => m.id !== id);
    saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(team));
  }

  notifyChange();
};

// --- MÉTRICAS Y DATOS PARA EL RESUMEN (OVERVIEW) ---
export const getDashboardSummary = () => {
  const clients = getClients();
  const events = getEvents();
  const quotations = getQuotations();
  const invoices = getInvoices();
  const payments = getPayments();
  const employees = getEmployees();

  // Ingresos: Facturas pagadas o aprobadas + eventos confirmados
  const totalIncome = invoices
    .filter(inv => inv.paymentStatus === 'Paid' || inv.status === 'Approved')
    .reduce((acc, curr) => acc + (curr.total || 0), 0);

  // Gastos: Pagos realizados a proveedores, nómina y operaciones
  const totalExpenses = payments
    .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  // Utilidad neta
  const netProfit = totalIncome - totalExpenses;

  // Cotizaciones aprobadas
  const approvedQuotes = quotations.filter(q => q.status === 'Approved' || q.status === 'Accepted');
  const approvedQuotesCount = approvedQuotes.length;
  const approvedQuotesTotal = approvedQuotes.reduce((acc, curr) => acc + (curr.total || 0), 0);

  // Eventos activos y confirmados
  const confirmedEvents = events.filter(e => e.status === 'Confirmed');
  const pendingEvents = events.filter(e => e.status === 'Pending');

  // Próximos eventos ordenados por fecha
  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingEvents = [...events]
    .filter(e => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Datos para gráficas mensuales
  const monthlyData = [
    { name: 'Mayo', ingresos: 180000, gastos: 95000, utilidad: 85000 },
    { name: 'Junio', ingresos: 210000, gastos: 110000, utilidad: 100000 },
    { name: 'Julio', ingresos: 260000, gastos: 130000, utilidad: 130000 },
    { name: 'Ago', ingresos: 290000, gastos: 145000, utilidad: 145000 },
    { name: 'Sept', ingresos: 340000, gastos: 160000, utilidad: 180000 },
    { name: 'Oct (Actual)', ingresos: totalIncome > 0 ? totalIncome : 380000, gastos: totalExpenses > 0 ? totalExpenses : 245000, utilidad: netProfit }
  ];

  // Distribución de eventos por categoría
  const eventTypesCount: Record<string, number> = {};
  events.forEach(e => {
    const key = e.theme || 'Boda';
    const cleanKey = key.includes('Boda') ? 'Bodas' : key.includes('XV') ? 'XV Años' : key.includes('Corp') || key.includes('Gala') ? 'Corporativo' : 'Especiales';
    eventTypesCount[cleanKey] = (eventTypesCount[cleanKey] || 0) + 1;
  });

  const eventDistribution = Object.entries(eventTypesCount).map(([name, count]) => ({
    name,
    count
  }));

  return {
    totalIncome,
    totalExpenses,
    netProfit,
    totalClients: clients.length,
    totalEmployees: employees.length,
    totalEvents: events.length,
    confirmedEventsCount: confirmedEvents.length,
    pendingEventsCount: pendingEvents.length,
    approvedQuotesCount,
    approvedQuotesTotal,
    upcomingEvents,
    monthlyData,
    eventDistribution,
    recentClients: clients.slice(0, 4)
  };
};

// --- EXPORTAR A ARCHIVO SQL (PARA DESPLEGAR EN MYSQL / PHPMYADMIN / WEB HOSTING) ---
export const generateSQLDump = (): string => {
  const clients = getClients();
  const quotations = getQuotations();
  const events = getEvents();
  const invoices = getInvoices();
  const payments = getPayments();
  const employees = getEmployees();

  let sql = `-- =======================================================\n`;
  sql += `-- 3B DECORACIONES - ESQUEMA Y DATOS SQL PARA PRODUCCIÓN\n`;
  sql += `-- Generado automáticamente: ${new Date().toISOString()}\n`;
  sql += `-- Compatible con MySQL 8+, MariaDB y PostgreSQL (con mínimas adaptaciones)\n`;
  sql += `-- =======================================================\n\n`;

  sql += `CREATE DATABASE IF NOT EXISTS \`3b_decoraciones\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n`;
  sql += `USE \`3b_decoraciones\`;\n\n`;

  // Tabla Clientes
  sql += `-- -----------------------------------------------------\n`;
  sql += `-- Tabla: clientes\n`;
  sql += `-- -----------------------------------------------------\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`clientes\` (\n`;
  sql += `  \`id\` VARCHAR(32) PRIMARY KEY,\n`;
  sql += `  \`nombre\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`empresa\` VARCHAR(120) DEFAULT NULL,\n`;
  sql += `  \`telefono\` VARCHAR(30) NOT NULL,\n`;
  sql += `  \`email\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`tipo\` ENUM('Persona', 'Empresa') DEFAULT 'Persona',\n`;
  sql += `  \`direccion\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`ciudad\` VARCHAR(80) DEFAULT NULL,\n`;
  sql += `  \`interes_evento\` VARCHAR(80) DEFAULT 'Boda',\n`;
  sql += `  \`presupuesto_estimado\` DECIMAL(12,2) DEFAULT 0.00,\n`;
  sql += `  \`notas\` TEXT DEFAULT NULL,\n`;
  sql += `  \`estado\` ENUM('Activo', 'Prospecto', 'Inactivo') DEFAULT 'Activo',\n`;
  sql += `  \`creado_en\` DATE NOT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  if (clients.length > 0) {
    sql += `INSERT INTO \`clientes\` VALUES\n`;
    sql += clients.map(c => `  ('${c.id}', '${escapeSQL(c.name)}', '${escapeSQL(c.company || '')}', '${escapeSQL(c.phone)}', '${escapeSQL(c.email)}', '${c.type}', '${escapeSQL(c.address || '')}', '${escapeSQL(c.city || '')}', '${escapeSQL(c.eventInterest)}', ${c.budgetEstimate || 0}, '${escapeSQL(c.notes || '')}', '${c.status}', '${c.createdAt}')`).join(',\n') + ';\n\n';
  }

  // Tabla Empleados
  sql += `-- -----------------------------------------------------\n`;
  sql += `-- Tabla: empleados\n`;
  sql += `-- -----------------------------------------------------\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`empleados\` (\n`;
  sql += `  \`id\` VARCHAR(32) PRIMARY KEY,\n`;
  sql += `  \`nombre\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`cargo\` VARCHAR(100) NOT NULL,\n`;
  sql += `  \`email\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`telefono\` VARCHAR(30) NOT NULL,\n`;
  sql += `  \`salario\` DECIMAL(10,2) NOT NULL,\n`;
  sql += `  \`departamento\` VARCHAR(60) NOT NULL,\n`;
  sql += `  \`estado\` ENUM('Activo', 'Inactivo') DEFAULT 'Activo'\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  if (employees.length > 0) {
    sql += `INSERT INTO \`empleados\` VALUES\n`;
    sql += employees.map(e => `  ('${e.id}', '${escapeSQL(e.name)}', '${escapeSQL(e.role)}', '${escapeSQL(e.email)}', '${escapeSQL(e.phone)}', ${e.salary}, '${e.department}', '${e.status}')`).join(',\n') + ';\n\n';
  }

  // Tabla Cotizaciones
  sql += `-- -----------------------------------------------------\n`;
  sql += `-- Tabla: cotizaciones\n`;
  sql += `-- -----------------------------------------------------\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`cotizaciones\` (\n`;
  sql += `  \`id\` VARCHAR(32) PRIMARY KEY,\n`;
  sql += `  \`cliente_id\` VARCHAR(32) DEFAULT NULL,\n`;
  sql += `  \`cliente_nombre\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`cliente_email\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`cliente_telefono\` VARCHAR(30) DEFAULT NULL,\n`;
  sql += `  \`fecha_evento\` DATE DEFAULT NULL,\n`;
  sql += `  \`tipo_evento\` VARCHAR(80) NOT NULL,\n`;
  sql += `  \`items_json\` LONGTEXT NOT NULL,\n`;
  sql += `  \`total\` DECIMAL(12,2) NOT NULL,\n`;
  sql += `  \`estado\` ENUM('Draft', 'Sent', 'Accepted', 'Approved', 'Cancelled') DEFAULT 'Draft',\n`;
  sql += `  \`creado_en\` DATE NOT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  if (quotations.length > 0) {
    sql += `INSERT INTO \`cotizaciones\` VALUES\n`;
    sql += quotations.map(q => `  ('${q.id}', '${q.clientId || ''}', '${escapeSQL(q.clientName)}', '${escapeSQL(q.clientEmail)}', '${escapeSQL(q.clientPhone || '')}', '${q.eventDate}', '${escapeSQL(q.eventType)}', '${escapeSQL(JSON.stringify(q.items))}', ${q.total}, '${q.status}', '${q.createdAt}')`).join(',\n') + ';\n\n';
  }

  // Tabla Eventos
  sql += `-- -----------------------------------------------------\n`;
  sql += `-- Tabla: eventos\n`;
  sql += `-- -----------------------------------------------------\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`eventos\` (\n`;
  sql += `  \`id\` VARCHAR(32) PRIMARY KEY,\n`;
  sql += `  \`titulo\` VARCHAR(150) NOT NULL,\n`;
  sql += `  \`cliente_id\` VARCHAR(32) DEFAULT NULL,\n`;
  sql += `  \`cliente_nombre\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`cliente_email\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`fecha\` DATE NOT NULL,\n`;
  sql += `  \`locacion\` VARCHAR(150) NOT NULL,\n`;
  sql += `  \`tema\` VARCHAR(100) NOT NULL,\n`;
  sql += `  \`invitados\` INT DEFAULT 100,\n`;
  sql += `  \`presupuesto\` DECIMAL(12,2) NOT NULL,\n`;
  sql += `  \`estado\` ENUM('Pending', 'Confirmed', 'Completed', 'Cancelled') DEFAULT 'Pending',\n`;
  sql += `  \`equipo_asignado_json\` TEXT DEFAULT NULL,\n`;
  sql += `  \`notas\` TEXT DEFAULT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  if (events.length > 0) {
    sql += `INSERT INTO \`eventos\` VALUES\n`;
    sql += events.map(e => `  ('${e.id}', '${escapeSQL(e.title)}', '${e.clientId || ''}', '${escapeSQL(e.clientName)}', '${escapeSQL(e.clientEmail)}', '${e.date}', '${escapeSQL(e.location)}', '${escapeSQL(e.theme)}', ${e.guestCount}, ${e.budget}, '${e.status}', '${escapeSQL(JSON.stringify(e.assignedTeam))}', '${escapeSQL(e.notes || '')}')`).join(',\n') + ';\n\n';
  }

  // Tabla Pagos / Gastos
  sql += `-- -----------------------------------------------------\n`;
  sql += `-- Tabla: pagos_gastos\n`;
  sql += `-- -----------------------------------------------------\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`pagos_gastos\` (\n`;
  sql += `  \`id\` VARCHAR(32) PRIMARY KEY,\n`;
  sql += `  \`titulo\` VARCHAR(150) NOT NULL,\n`;
  sql += `  \`monto\` DECIMAL(12,2) NOT NULL,\n`;
  sql += `  \`fecha\` DATE NOT NULL,\n`;
  sql += `  \`tipo\` ENUM('Supplier', 'Employee', 'Operational') DEFAULT 'Operational',\n`;
  sql += `  \`destinatario\` VARCHAR(120) NOT NULL,\n`;
  sql += `  \`categoria\` VARCHAR(80) DEFAULT NULL,\n`;
  sql += `  \`estado\` ENUM('Pending', 'Paid') DEFAULT 'Paid'\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  if (payments.length > 0) {
    sql += `INSERT INTO \`pagos_gastos\` VALUES\n`;
    sql += payments.map(p => `  ('${p.id}', '${escapeSQL(p.title)}', ${p.amount}, '${p.date}', '${p.type}', '${escapeSQL(p.recipient)}', '${escapeSQL(p.category || '')}', '${p.status}')`).join(',\n') + ';\n\n';
  }

  return sql;
};

const escapeSQL = (str: string) => {
  return str.replace(/'/g, "''").replace(/\\/g, "\\\\");
};

// Descargar archivo SQL generado
export const downloadSQLDump = () => {
  const sql = generateSQLDump();
  const blob = new Blob([sql], { type: 'application/sql' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `3b_decoraciones_database_${new Date().toISOString().split('T')[0]}.sql`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  addActivityLog('Sistema', 'Exportación SQL', 'Se descargó el volcado SQL completo de la base de datos.', 'info');
};

// Exportar copia de seguridad en JSON
export const exportDatabaseJSON = () => {
  const backup = {
    version: '2.1',
    exportedAt: new Date().toISOString(),
    clients: getClients(),
    quotations: getQuotations(),
    events: getEvents(),
    invoices: getInvoices(),
    payments: getPayments(),
    employees: getEmployees(),
    teamMembers: getTeamMembers(),
    systemUsers: getSystemUsers()
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `3b_decoraciones_backup_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  addActivityLog('Sistema', 'Respaldo JSON', 'Se exportó una copia de seguridad completa en formato JSON.', 'success');
};

// Importar copia de seguridad en JSON
export const importDatabaseJSON = (jsonText: string) => {
  try {
    const data = JSON.parse(jsonText);
    if (data.clients) saveStorageItem(STORAGE_KEYS.CLIENTS, JSON.stringify(data.clients));
    if (data.quotations) saveStorageItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(data.quotations));
    if (data.events) saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(data.events));
    if (data.invoices) saveStorageItem(STORAGE_KEYS.INVOICES, JSON.stringify(data.invoices));
    if (data.payments) saveStorageItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(data.payments));
    if (data.employees) saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(data.employees));
    if (data.teamMembers) saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(data.teamMembers));
    if (data.systemUsers) saveStorageItem(STORAGE_KEYS.SYSTEM_USERS, JSON.stringify(data.systemUsers));
    saveStorageItem(STORAGE_KEYS.INITIALIZED, 'true');
    addActivityLog('Sistema', 'Importación JSON', 'Se importó y restauró una copia de seguridad JSON en la base de datos.', 'warning');
    notifyChange();
    return true;
  } catch (e) {
    console.error('Error importing JSON', e);
    return false;
  }
};

// Restaurar a datos de fábrica
export const resetToSeedData = () => {
  saveStorageItem(STORAGE_KEYS.CLIENTS, JSON.stringify(SEED_CLIENTS));
  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(SEED_EMPLOYEES));
  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
  saveStorageItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(SEED_QUOTATIONS));
  saveStorageItem(STORAGE_KEYS.INVOICES, JSON.stringify(SEED_INVOICES));
  saveStorageItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(SEED_PAYMENTS));
  saveStorageItem(STORAGE_KEYS.INITIALIZED, 'true');
  addActivityLog('Sistema', 'Restauración de Fábrica', 'Se restauraron los datos iniciales de demostración.', 'warning');
  notifyChange();
};

// ============================================================================
// GESTIÓN DE EQUIPO (AJUSTES -> EQUIPO) CONECTADO CON PORTAL STAFF
// ============================================================================
export const getTeamMembers = (): TeamMember[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TEAM_MEMBERS);
    if (raw !== null) {
      return JSON.parse(raw);
    }
    // Inicializar desde los empleados existentes del Staff para mantener sincronización
    const emps = getEmployees();
    const events = getEvents();
    const seeded: TeamMember[] = emps.map(emp => {
      const parts = emp.name.trim().split(/\s+/);
      const assignedEv = events.find(ev => (ev.assignedTeam || []).includes(emp.name));
      return {
        id: emp.id,
        firstName: parts[0] || emp.name,
        lastName: parts.slice(1).join(' ') || '',
        cedula: 'Por asignar',
        salary: emp.salary || 0,
        assignedEventId: assignedEv?.id || '',
        assignedEventTitle: assignedEv?.title || '',
        createdAt: new Date().toISOString()
      };
    });
    saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(seeded));
    return seeded;
  } catch {
    return [];
  }
};

export const saveTeamMember = (member: Omit<TeamMember, 'id' | 'createdAt'> & { id?: string }): TeamMember => {
  const list = getTeamMembers();
  const isEdit = Boolean(member.id);
  const prevMember = isEdit ? list.find(m => m.id === member.id) : undefined;
  const saved: TeamMember = {
    id: member.id || `EMP-${Date.now().toString().slice(-5)}`,
    firstName: member.firstName,
    lastName: member.lastName,
    cedula: member.cedula,
    salary: Number(member.salary) || 0,
    assignedEventId: member.assignedEventId || '',
    assignedEventTitle: member.assignedEventTitle || '',
    createdAt: prevMember?.createdAt || new Date().toISOString()
  };

  const updated = isEdit ? list.map(m => (m.id === saved.id ? saved : m)) : [saved, ...list];
  saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(updated));

  const fullName = `${saved.firstName} ${saved.lastName}`.trim();
  const prevFullName = prevMember ? `${prevMember.firstName} ${prevMember.lastName}`.trim() : fullName;

  // Sincronizar con Portal Staff (EMPLOYEES)
  const emps = getEmployees();
  const existingEmp = emps.find(e => e.id === saved.id);
  const syncedEmp: Employee = existingEmp
    ? { ...existingEmp, name: fullName, salary: saved.salary }
    : {
        id: saved.id,
        name: fullName,
        role: 'Equipo Operativo',
        email: `${saved.firstName.toLowerCase().replace(/\s+/g, '')}@3bdecoraciones.com`,
        phone: '+58 412 000 0000',
        salary: saved.salary,
        status: 'Activo',
        department: 'Operaciones',
        notes: `Cédula: ${saved.cedula}`
      };
  const updatedEmps = existingEmp
    ? emps.map(e => (e.id === saved.id ? syncedEmp : e))
    : [syncedEmp, ...emps];
  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(updatedEmps));

  // Sincronizar asignación de evento en EVENTS.assignedTeam
  const events = getEvents();
  const updatedEvents = events.map(ev => {
    let team = (ev.assignedTeam || []).filter(n => n !== prevFullName && n !== fullName);
    if (saved.assignedEventId && ev.id === saved.assignedEventId) {
      team = [...team, fullName];
    }
    return { ...ev, assignedTeam: team };
  });
  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(updatedEvents));

  addActivityLog(
    'Equipo',
    isEdit ? 'Miembro Actualizado' : 'Miembro Agregado',
    `${fullName} (C.I: ${saved.cedula})${saved.assignedEventTitle ? ` — Evento: ${saved.assignedEventTitle}` : ''}`,
    'success'
  );
  notifyChange();
  return saved;
};

export const deleteTeamMember = (id: string) => {
  const list = getTeamMembers();
  const target = list.find(m => m.id === id);
  const updated = list.filter(m => m.id !== id);
  saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify(updated));

  // Eliminar también del Portal Staff y de eventos asignados
  const emps = getEmployees().filter(e => e.id !== id);
  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(emps));

  if (target) {
    const fullName = `${target.firstName} ${target.lastName}`.trim();
    const events = getEvents().map(ev => ({
      ...ev,
      assignedTeam: (ev.assignedTeam || []).filter(n => n !== fullName)
    }));
    saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    addActivityLog('Equipo', 'Miembro Eliminado', `Se eliminó a ${fullName} (C.I: ${target.cedula}).`, 'warning');
  }
  notifyChange();
};

// ============================================================================
// GESTIÓN DE USUARIOS DEL SISTEMA (AJUSTES -> USUARIO)
// ============================================================================
const DEFAULT_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'USR-001',
    name: 'Administrador Principal',
    email: 'admin@3bdecoraciones.com',
    password: 'admin123',
    role: 'SuperAdmin',
    privileges: ['clientes', 'cotizaciones', 'facturacion', 'eventos', 'staff', 'ajustes'],
    status: 'Activo',
    createdAt: '2026-08-01T10:00:00.000Z'
  }
];

export const getSystemUsers = (): SystemUser[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SYSTEM_USERS);
    if (!raw) {
      saveStorageItem(STORAGE_KEYS.SYSTEM_USERS, JSON.stringify(DEFAULT_SYSTEM_USERS));
      return DEFAULT_SYSTEM_USERS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_SYSTEM_USERS;
  }
};

export const saveSystemUser = (user: Omit<SystemUser, 'id' | 'createdAt'> & { id?: string }): SystemUser => {
  const list = getSystemUsers();
  const isEdit = Boolean(user.id);
  const existing = isEdit ? list.find(u => u.id === user.id) : undefined;
  const saved: SystemUser = {
    id: user.id || `USR-${Date.now().toString().slice(-5)}`,
    name: user.name,
    email: user.email,
    password: user.password || existing?.password || '',
    role: user.role,
    privileges: user.privileges,
    status: user.status || 'Activo',
    createdAt: existing?.createdAt || new Date().toISOString()
  };

  const updated = isEdit ? list.map(u => (u.id === saved.id ? saved : u)) : [saved, ...list];
  saveStorageItem(STORAGE_KEYS.SYSTEM_USERS, JSON.stringify(updated));
  addActivityLog(
    'Usuarios',
    isEdit ? 'Usuario Actualizado' : 'Usuario Creado',
    `${saved.name} (${saved.email}) — Rol: ${saved.role}, Privilegios: ${saved.privileges.length}`,
    'success'
  );
  notifyChange();
  return saved;
};

export const deleteSystemUser = (id: string) => {
  const list = getSystemUsers();
  const target = list.find(u => u.id === id);
  const updated = list.filter(u => u.id !== id);
  saveStorageItem(STORAGE_KEYS.SYSTEM_USERS, JSON.stringify(updated));
  if (target) {
    addActivityLog('Usuarios', 'Usuario Eliminado', `Se eliminó el usuario ${target.name} (${target.email}).`, 'warning');
  }
  notifyChange();
};

export const authenticateUser = (
  email: string,
  password: string
): { ok: true; user: SystemUser } | { ok: false; error: string } => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Ingresa tu correo y contraseña.' };
  }

  const users = getSystemUsers();
  const found = users.find(u => u.email.trim().toLowerCase() === normalizedEmail);
  if (!found) {
    return { ok: false, error: 'Usuario no encontrado. Verifica el correo ingresado.' };
  }

  if (found.status === 'Suspendido') {
    return { ok: false, error: 'Esta cuenta se encuentra suspendida. Contacta al administrador.' };
  }

  const expectedPassword = found.password || (found.id === 'USR-001' ? 'admin123' : '');
  if (!expectedPassword || password !== expectedPassword) {
    return { ok: false, error: 'Contraseña incorrecta.' };
  }

  return { ok: true, user: found };
};

// ============================================================================
// REGISTRO DE ACTIVIDADES DEL SISTEMA (AJUSTES -> SISTEMA)
// ============================================================================
const getCurrentOperatorName = (): string => {
  try {
    const raw = localStorage.getItem('3b_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.name || parsed.email || 'Administrador';
    }
  } catch {
    // ignore
  }
  return 'Administrador';
};

export const getActivityLogs = (): ActivityLog[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const addActivityLog = (
  module: string,
  action: string,
  details: string,
  severity: ActivityLog['severity'] = 'info'
): ActivityLog => {
  const logs = getActivityLogs();
  const entry: ActivityLog = {
    id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    user: getCurrentOperatorName(),
    module,
    action,
    details,
    severity
  };
  const updated = [entry, ...logs].slice(0, 250);
  saveStorageItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(updated));
  notifyChange();
  return entry;
};

export const clearActivityLogs = () => {
  saveStorageItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify([]));
  notifyChange();
};

// Eliminar TODA la data de la base de datos (operación destructiva)
export const clearAllDatabaseData = () => {
  saveStorageItem(STORAGE_KEYS.CLIENTS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.EVENTS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.INVOICES, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.TEAM_MEMBERS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.SYSTEM_USERS, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.LANDING_QUOTES, JSON.stringify([]));
  saveStorageItem(STORAGE_KEYS.INITIALIZED, 'true');
  addActivityLog('Sistema', 'Eliminación Total de Base de Datos', 'Se eliminaron todos los registros de la base de datos tras confirmar las validaciones de seguridad.', 'danger');
  notifyChange();
};

// ============================================================================
// CONFIGURACIÓN DE LA LANDING (AJUSTES -> LANDING)
// ============================================================================
export const DEFAULT_LANDING_CONFIG: LandingConfig = {
  whatsappNumber: '584120000000',
  whatsappDefaultMessage: 'Hola 3B Decoraciones, deseo cotizar la decoración de un evento.',
  phoneNumber: '+584120000000',
  contactEmail: 'contacto@3bdecoraciones.com',
  address: 'Showroom & Taller — Caracas, Venezuela',
  instagramUrl: 'https://instagram.com',
  facebookUrl: 'https://facebook.com',
  heroBadge: 'Diseño de Eventos Exclusivos',
  heroTitle: 'Creamos Momentos Eternos',
  heroSubtitle: 'Diseño de lujo para eventos exclusivos. Transformamos espacios en experiencias sensoriales que perduran como recuerdos imborrables.',
  servicesSubtitle: 'Excelencia en Diseño',
  servicesTitle: 'Nuestros Servicios Exclusivos',
  contactSubtitle: 'Hablemos de tu Celebración',
  contactTitle: 'Diseñemos Juntos tu Próximo Evento',
  footerText: '3B Decoraciones. Todos los derechos reservados. Creando recuerdos que perduran para siempre.'
};

export const getLandingConfig = (): LandingConfig => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LANDING_CONFIG);
    if (!raw) return DEFAULT_LANDING_CONFIG;
    return { ...DEFAULT_LANDING_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_LANDING_CONFIG;
  }
};

export const saveLandingConfig = (config: LandingConfig): LandingConfig => {
  const clean: LandingConfig = {
    ...DEFAULT_LANDING_CONFIG,
    ...config,
    whatsappNumber: config.whatsappNumber.replace(/[^\d]/g, '') || DEFAULT_LANDING_CONFIG.whatsappNumber
  };
  saveStorageItem(STORAGE_KEYS.LANDING_CONFIG, JSON.stringify(clean));
  addActivityLog('Landing', 'Configuración Actualizada', 'Se actualizaron los datos de contacto y textos de la página Landing.', 'success');
  notifyChange();
  return clean;
};

export const resetLandingConfig = (): LandingConfig => {
  saveStorageItem(STORAGE_KEYS.LANDING_CONFIG, JSON.stringify(DEFAULT_LANDING_CONFIG));
  addActivityLog('Landing', 'Configuración Restablecida', 'Se restablecieron los textos y contactos predeterminados de la Landing.', 'warning');
  notifyChange();
  return DEFAULT_LANDING_CONFIG;
};

// ============================================================================
// COTIZACIONES RECIBIDAS DESDE LA LANDING (LANDING COTIZACIONES)
// ============================================================================
export const getLandingQuotes = (): LandingQuoteRequest[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LANDING_QUOTES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLandingQuote = (
  quote: Omit<LandingQuoteRequest, 'id' | 'status' | 'createdAt'>
): LandingQuoteRequest => {
  const list = getLandingQuotes();
  const created: LandingQuoteRequest = {
    id: `LCOT-${Date.now().toString().slice(-6)}`,
    name: quote.name.trim(),
    phone: quote.phone.trim(),
    email: quote.email?.trim() || '',
    eventDate: quote.eventDate || '',
    guestCount: quote.guestCount?.trim() || '',
    serviceTitle: quote.serviceTitle || 'Decoración & Planificación Integral',
    notes: quote.notes?.trim() || '',
    status: 'Pendiente',
    createdAt: new Date().toISOString()
  };
  const updated = [created, ...list];
  saveStorageItem(STORAGE_KEYS.LANDING_QUOTES, JSON.stringify(updated));
  addActivityLog(
    'Landing Cotizaciones',
    'Nueva Solicitud Recibida',
    `${created.name} (${created.phone}) solicitó cotización para "${created.serviceTitle}".`,
    'info'
  );
  notifyChange();
  return created;
};

export const updateLandingQuoteStatus = (
  id: string,
  status: LandingQuoteRequest['status']
) => {
  const list = getLandingQuotes();
  const target = list.find(q => q.id === id);
  const updated = list.map(q => (q.id === id ? { ...q, status } : q));
  saveStorageItem(STORAGE_KEYS.LANDING_QUOTES, JSON.stringify(updated));
  if (target) {
    addActivityLog(
      'Landing Cotizaciones',
      'Estado Actualizado',
      `Solicitud de ${target.name} marcada como "${status}".`,
      'success'
    );
  }
  notifyChange();
};

export const deleteLandingQuote = (id: string) => {
  const list = getLandingQuotes();
  const target = list.find(q => q.id === id);
  const updated = list.filter(q => q.id !== id);
  saveStorageItem(STORAGE_KEYS.LANDING_QUOTES, JSON.stringify(updated));
  if (target) {
    addActivityLog(
      'Landing Cotizaciones',
      'Solicitud Eliminada',
      `Se eliminó la solicitud de cotización de ${target.name}.`,
      'warning'
    );
  }
  notifyChange();
};

// =============================================================================
// REPOSITORIO: INVENTARIO PRINCIPAL Y CHECKLISTS DE DESPACHO
// =============================================================================
const SEED_INVENTORY: InventoryItem[] = [
  {
    id: 'INV-001',
    name: 'Tela Chiffon Imperial',
    description: 'Cortinaje de tela chiffon fluida de 6 metros para techos y arcos.',
    quantity: 45,
    location: 'A-12',
    color: 'Blanco Marfil',
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'INV-002',
    name: 'Parabán Metálico Arco Romano',
    description: 'Estructura modular de hierro forjado de 2.40m de altura para backing.',
    quantity: 8,
    location: 'B-04',
    color: 'Dorado Champagne',
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'INV-003',
    name: 'Juego de Cubiertos Royal',
    description: 'Set de 4 piezas en acero inoxidable pulido espejo (tenedor, cuchillo, cuchara, postre).',
    quantity: 320,
    location: 'C-01',
    color: 'Oro Mate',
    createdAt: '2026-10-02',
    updatedAt: '2026-10-02',
  },
  {
    id: 'INV-004',
    name: 'Silla Tiffany Cristal',
    description: 'Silla acrílica transparente de alta resistencia para banquetes de gala.',
    quantity: 250,
    location: 'D-08',
    color: 'Transparente',
    createdAt: '2026-10-03',
    updatedAt: '2026-10-03',
  },
  {
    id: 'INV-005',
    name: 'Candelabro Imperial 5 Brazos',
    description: 'Candelabro de cristal tallado de 85cm con base pesada para mesa imperial.',
    quantity: 24,
    location: 'E-03',
    color: 'Cristal / Plata',
    createdAt: '2026-10-04',
    updatedAt: '2026-10-04',
  },
];

export const getInventoryItems = (): InventoryItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INVENTORY);
    if (!raw) {
      saveStorageItem(STORAGE_KEYS.INVENTORY, JSON.stringify(SEED_INVENTORY));
      return SEED_INVENTORY;
    }
    return JSON.parse(raw);
  } catch {
    return SEED_INVENTORY;
  }
};

export const saveInventoryItem = (
  item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): InventoryItem => {
  const items = getInventoryItems();
  const today = new Date().toISOString().split('T')[0];
  const existing = item.id ? items.find((i) => i.id === item.id) : undefined;

  const saved: InventoryItem = {
    id: existing ? existing.id : `INV-${Date.now().toString().slice(-4)}`,
    name: item.name.trim(),
    description: item.description.trim(),
    quantity: Math.max(0, Math.floor(Number(item.quantity) || 0)),
    location: item.location.trim(),
    color: item.color.trim(),
    createdAt: existing ? existing.createdAt : today,
    updatedAt: today,
  };

  const updated = existing
    ? items.map((i) => (i.id === saved.id ? saved : i))
    : [saved, ...items];

  saveStorageItem(STORAGE_KEYS.INVENTORY, JSON.stringify(updated));
  addActivityLog(
    'Inventario',
    existing ? 'Artículo Actualizado' : 'Artículo Registrado',
    `${saved.name} (${saved.quantity} und. • Estante ${saved.location} • ${saved.color}).`,
    'success'
  );
  notifyChange();
  return saved;
};

export const deleteInventoryItem = (id: string) => {
  const items = getInventoryItems();
  const target = items.find((i) => i.id === id);
  const updated = items.filter((i) => i.id !== id);
  saveStorageItem(STORAGE_KEYS.INVENTORY, JSON.stringify(updated));
  if (target) {
    addActivityLog(
      'Inventario',
      'Artículo Eliminado',
      `Se eliminó "${target.name}" del almacén.`,
      'warning'
    );
  }
  notifyChange();
};

export const getDispatchChecklists = (): DispatchChecklist[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DISPATCH_CHECKLISTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};
