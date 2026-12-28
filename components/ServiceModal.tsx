import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import * as Icons from 'lucide-react';
import { GoldButton } from './UI';

export interface ServiceDetail {
  id: string;
  icon: keyof typeof Icons;
  title: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  badge: string;
  inclusions: string[];
  idealFor: string;
  duration?: string;
}

export const SERVICES_DATA: ServiceDetail[] = [
  {
    id: 'bodas',
    icon: 'HeartHandshake',
    title: 'Bodas de Ensueño & Lujo Nupcial',
    shortDesc: 'Ambientación integral, senderos de cristal, arcos imperiales y techos drapeados de fantasía.',
    fullDesc: 'Transformamos el día más importante de tu vida en un escenario inolvidable. Cuidamos cada detalle desde el boceto inicial en 3D hasta el montaje final, integrando flores importadas, paletas de color personalizadas y escenografía romántica que cautivará a todos tus invitados.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    badge: 'Servicio Insignia',
    inclusions: [
      'Diseño conceptual y renders 3D del espacio antes del montaje',
      'Altar ceremonial o arco floral nupcial con follaje premium',
      'Mesa de honor para novios con iluminación de realce y candelabros',
      'Senderos de entrada con velas aromáticas y pétalos preservados',
      'Coordinación técnica de montaje y desmontaje sin límites de horario'
    ],
    idealFor: 'Bodas civiles, eclesiásticas, simbólicas y renovaciones de votos de alta gama.'
  },
  {
    id: 'quinceaneros',
    icon: 'Crown',
    title: 'Fiestas de XV Años & Galas Temáticas',
    shortDesc: 'Palacios reales, jardines encantados y escenografías mágicas para una noche inolvidable.',
    fullDesc: 'Hacemos que la quinceañera brille como la verdadera protagonista. Creamos universos temáticos inmersivos con pistas de baile lumínicas, photo opportunities de revista, escenografías volumétricas y efectos visuales de ensueño que harán vibrar a cada invitado.',
    image: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?auto=format&fit=crop&w=1200&q=80',
    badge: 'Favorito Juvenil',
    inclusions: [
      'Escenografía temática personalizada (Palacio Real, Bosque Encantado, Glam Rose Gold)',
      'Pista de baile iluminada con monograma o iniciales de la homenajeada',
      'Zona de bienvenida y Backing fotográfico VIP con iluminación profesional',
      'Efecto vals en las nubes (niebla baja con hielo seco) y chisperos fríos',
      'Mesa de dulces y pastel con candelería y cristales suspendidos'
    ],
    idealFor: 'Fiestas de 15 años, Sweet 16, galas de graduación y celebraciones juveniles VIP.'
  },
  {
    id: 'corporativos',
    icon: 'Briefcase',
    title: 'Eventos Corporativos & Galas de Marca',
    shortDesc: 'Galas empresariales, premiaciones y lanzamientos con presencia de marca sobria y distinguida.',
    fullDesc: 'Elevamos la reputación y estatus de tu empresa a través de una puesta en escena impecable. Diseñamos ambientes corporativos que combinan elegancia formal con vanguardia arquitectónica, adaptándonos al manual de identidad de tu marca para conferencias, convenciones y aniversarios de prestigio.',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    badge: 'Corporativo VIP',
    inclusions: [
      'Escenario principal, backdrop de marca y podium con diseño a medida',
      'Iluminación arquitectónica perimetral ajustada a los colores corporativos',
      'Mobiliario ejecutivo lounge para áreas VIP y networking de alto nivel',
      'Señalética de lujo y acreditaciones integradas al concepto visual',
      'Gestión integral de logística escénica y coordinación con audiovisuales'
    ],
    idealFor: 'Lanzamientos de producto, cenas de fin de año, convenciones y entrega de premios.'
  },
  {
    id: 'mobiliario',
    icon: 'LayoutTemplate',
    title: 'Mobiliario & Estructuras Exclusivas',
    shortDesc: 'Piezas de autor: mesas imperiales en espejo, sillas importadas y carpas transparentes.',
    fullDesc: 'Disponemos de una selecta colección de mobiliario de alta costura para eventos. Desde mesas espejadas en tonos oro y bronce hasta sillas de diseñador (Dior, Phoenix, Tiffany) y estructuras transparentes que permiten contemplar las estrellas mientras disfrutas de máxima comodidad y distinción.',
    image: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80',
    badge: 'Alta Costura',
    inclusions: [
      'Mesas imperiales rectangulares en vidrio templado y acabados en espejo',
      'Sillas ergonómicas de gala (Dior, Napoleón, Tiffany, Crossback) en acabados oro y velvet',
      'Vajilla de porcelana fina con bordes dorados y cubertería de acero pulido',
      'Carpas panorámicas transparentes con drapeado en gasas importadas',
      'Salas lounge modulares en terciopelo con mesas de centro doradas'
    ],
    idealFor: 'Banquetes multitudinarios, recepciones íntimas y zonas lounge de descanso.'
  },
  {
    id: 'floral',
    icon: 'Sparkles',
    title: 'Diseño Floral de Autor & Candelabros',
    shortDesc: 'Composiciones orgánicas con flores premium importadas, follaje preservado y cristal.',
    fullDesc: 'El aroma y la vitalidad de la naturaleza en su máxima expresión estética. Nuestros floristas maestros elaboran centros de mesa monumentales, guirnaldas suspendidas y senderos botánicos utilizando orquídeas, rosas inglesas, lisianthus y eucalipto seleccionado, combinados con candelabros de cristal de Bohemia tallados.',
    image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1200&q=80',
    badge: 'Artesanía Floral',
    inclusions: [
      'Centros de mesa altos tipo candelabro que permiten visibilidad fluida entre comensales',
      'Camino de flores continuo (Flower runner) para mesas imperiales',
      'Selección de flores naturales frescas de primera cosecha garantizada',
      'Candelabros de cristal, candeleros de latón y velas cónicas de combustión limpia',
      'Arreglos para barra de coctelería y recepción de invitados'
    ],
    idealFor: 'Cenas de gala, aniversarios de bodas, banquetes de lujo y eventos de etiqueta.'
  },
  {
    id: 'iluminacion',
    icon: 'Lightbulb',
    title: 'Iluminación Sensorial & Efectos Especiales',
    shortDesc: 'Cascadas de micro-leds, cielo de estrellas, niebla para vals y chisperos pirotécnicos fríos.',
    fullDesc: 'La iluminación es el alma que transforma cualquier espacio ordinario en una atmósfera mágica y envolvente. Instalamos bóvedas de cielo estrellado, cortinas de micro-leds de luz cálida, baños de luz perimetral inteligentes y efectos especiales seguros para interiores que marcan los momentos culminantes del evento.',
    image: 'https://images.unsplash.com/photo-1478147427282-58a87a120781?auto=format&fit=crop&w=1200&q=80',
    badge: 'Efectos Mágicos',
    inclusions: [
      'Techos con miles de micro-leds suspendidos (Efecto cielo estrellado)',
      'Iluminación arquitectónica robótica y uplighting perimetral regulable',
      'Niebla baja densa (Vals en las nubes) sin olor ni residuos',
      'Chisperos fríos de pirotecnia indoor 100% seguros y sin humo tóxico',
      'Letreros neón de diseño con frases personalizadas y fuentes elegantes'
    ],
    idealFor: 'Bodas nocturnas, fiestas de 15 años, conciertos privados y recepciones al aire libre.'
  }
];

interface ServiceModalProps {
  service: ServiceDetail | null;
  onClose: () => void;
  onContact: (service: ServiceDetail) => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({ service, onClose, onContact }) => {
  // Manejo de tecla ESC para cerrar el modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (service) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [service, onClose]);

  if (!service) return null;

  const IconComponent = (Icons[service.icon] as any) || Icons.Sparkles;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 lg:p-8 overflow-y-auto">
      {/* Fondo con desenfoque profundo (Deep Blur Backdrop) */}
      <div 
        className="liquid-modal-backdrop fixed inset-0 transition-opacity duration-500"
        onClick={onClose}
      />

      {/* Tarjeta del Modal en Toda la Pantalla / Gran Lienzo */}
      <div 
        className="relative w-full h-full sm:h-auto sm:max-h-[94vh] sm:max-w-4xl lg:max-w-5xl bg-[#070c18]/95 backdrop-blur-3xl border border-gold/30 sm:rounded-3xl shadow-2xl shadow-black/80 overflow-hidden z-10 animate-smooth-scale flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior con Imagen de Portada de Lujo */}
        <div className="relative h-60 sm:h-72 md:h-80 w-full overflow-hidden flex-shrink-0">
          <img 
            src={service.image} 
            alt={service.title} 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070c18] via-[#070c18]/60 to-transparent" />
          
          {/* Botón Cerrar Flotante */}
          <button 
            onClick={onClose}
            aria-label="Cerrar modal"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-black/60 hover:bg-gold text-slate-300 hover:text-black border border-gold/30 flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-110 active:scale-95 group"
          >
            <Icons.X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>

          {/* Badge superior */}
          <div className="absolute top-5 left-5">
            <span className="px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-gold text-black shadow-lg shadow-gold/30 flex items-center gap-2">
              <IconComponent size={14} />
              <span>{service.badge}</span>
            </span>
          </div>

          {/* Título sobre la imagen */}
          <div className="absolute bottom-5 left-6 right-6 sm:left-8 sm:right-8">
            <span className="text-xs uppercase tracking-widest text-gold font-semibold block mb-1">
              Experiencia Exclusiva 3B
            </span>
            <h3 className="luxury-font text-2xl sm:text-4xl font-bold text-white drop-shadow-lg">
              {service.title}
            </h3>
          </div>
        </div>

        {/* Contenido scrolleable espacioso y prolijo */}
        <div className="p-6 sm:p-8 md:p-10 overflow-y-auto space-y-8 flex-1 text-slate-300 text-sm sm:text-base leading-relaxed no-scrollbar">
          {/* Concepto & Experiencia */}
          <div className="max-w-3xl">
            <h4 className="text-xs uppercase tracking-widest text-gold font-semibold mb-2.5 flex items-center gap-2">
              <Icons.Sparkles size={14} className="text-gold" />
              <span>Concepto & Filosofía de Diseño</span>
            </h4>
            <p className="font-light text-slate-200 text-base sm:text-lg leading-relaxed">
              {service.fullDesc}
            </p>
          </div>

          <div className="glass-divider" />

          {/* Grid de Qué incluye e Ideal para */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Qué incluye (2 columnas) */}
            <div className="lg:col-span-2 p-6 rounded-2xl bg-white/[0.02] border border-gold/15 space-y-4">
              <h4 className="text-xs uppercase tracking-widest text-gold font-semibold flex items-center gap-2">
                <Icons.CheckCircle2 size={16} className="text-gold" />
                <span>¿Qué Incluye Esta Experiencia?</span>
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                {service.inclusions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-300 text-xs sm:text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold mt-2 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recomendado para (1 columna) */}
            <div className="p-6 rounded-2xl bg-gold/5 border border-gold/25 flex flex-col justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-gold font-semibold block mb-2 flex items-center gap-1.5">
                  <Icons.Star size={14} className="text-gold" />
                  <span>Recomendado Para</span>
                </span>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light">
                  {service.idealFor}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gold/15 text-[11px] text-slate-400">
                Personalización total según locación y presupuesto.
              </div>
            </div>
          </div>
        </div>

        {/* Footer con Botón Contactar y Botón Cerrar */}
        <div className="p-6 bg-[#05080F]/95 border-t border-gold/20 flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0">
          <div className="text-xs text-slate-400 text-center sm:text-left font-light">
            <span>¿Deseas una propuesta a medida? Contáctanos sin compromiso para asesorarte.</span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-white/5 transition-colors border border-gold/20 w-1/3 sm:w-auto"
            >
              Cerrar
            </button>
            <GoldButton 
              onClick={() => onContact(service)}
              className="w-2/3 sm:w-auto flex items-center justify-center gap-2 text-xs sm:text-sm py-3.5 px-8 shadow-xl shadow-gold/20"
            >
              <Icons.MessageCircle size={16} />
              <span>Contactar Asesor</span>
            </GoldButton>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
