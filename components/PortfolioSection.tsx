import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import * as Icons from 'lucide-react';
import { SectionTitle } from './UI';

export interface GalleryItem {
  id: number;
  title: string;
  category: 'Bodas' | 'XV Años' | 'Corporativo' | 'Diseño Floral';
  venue: string;
  image: string;
  description: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    title: 'Jesús crucificado Semana Santa',
    category: 'Semana santa',
    venue: 'Santa Cruz de Aragua 2026💛',
    image: 'img/img6.jpg',
    description: 'Ambientación nupcial con candelabros de cristal austriaco, mesas espejadas y caminos florales continuos.'
  },
  {
    id: 2,
    title: 'Gala Quince Años Bosque Encantado',
    category: 'XV Años',
    venue: 'Quinta Esmeralda',
    image: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?auto=format&fit=crop&w=1200&q=80',
    description: 'Atmósfera onírica con árboles de cerezo iluminados, micro-leds colgantes y pista de baile dorada.'
  },
  {
    id: 3,
    title: 'Cielo de Estrellas & Banquete Real',
    category: 'Bodas',
    venue: 'Hacienda San José',
    image: 'https://images.unsplash.com/photo-1478147427282-58a87a120781?auto=format&fit=crop&w=1200&q=80',
    description: 'Techo panorámico con más de 12,000 luces cálidas suspendidas sobre mesas vestidas de gala.'
  },
  {
    id: 4,
    title: 'Mesa de Honor Cristal & Rosas',
    category: 'Diseño Floral',
    venue: 'Country Club Metropolitano',
    image: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80',
    description: 'Vajilla con filo de oro de 24k, cristalería tallada a mano y centros de mesa con rosas inglesas.'
  },
  {
    id: 5,
    title: 'Cumbre Anual de Negocios VIP',
    category: 'Corporativo',
    venue: 'Centro Internacional de Convenciones',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    description: 'Cena de premiación ejecutiva con iluminación perimetral corporativa y mobiliario lounge en terciopelo azul marino.'
  },
  {
    id: 6,
    title: 'Altar Romántico Bajo Pérgola',
    category: 'Bodas',
    venue: 'Jardines del Lago',
    image: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80',
    description: 'Arco ceremonial asimétrico con follaje noble, orquídeas blancas y pasarela nupcial en tono marfil.'
  },
  {
    id: 7,
    title: 'Centros de Mesa Escultóricos',
    category: 'Diseño Floral',
    venue: 'Terraza Magnolia',
    image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1200&q=80',
    description: 'Composiciones florales elevadas en pedestales dorados, velas cónicas flotantes y cristalería fina.'
  },
  {
    id: 8,
    title: 'Lanzamiento Exclusivo Velvet & Gold',
    category: 'Corporativo',
    venue: 'Villa Bellagio',
    image: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80',
    description: 'Backdrop de marca volumétrico con jardines verticales, mobiliario curvo y barras de coctelería iluminadas.'
  }
];

export const PortfolioSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const categories = ['Todos', 'Bodas', 'XV Años', 'Corporativo', 'Diseño Floral'];

  const filteredItems = selectedCategory === 'Todos'
    ? GALLERY_ITEMS
    : GALLERY_ITEMS.filter((item) => item.category === selectedCategory);

  return (
    <section id="gallery" className="py-24 px-6 relative">
      <div className="max-w-7xl mx-auto">
        <SectionTitle 
          subtitle="Portafolio de Excelencia" 
          title="Nuestras Decoraciones Recientes" 
        />

        {/* Filtros por Categoría */}
        <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-3 mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 tracking-wider uppercase ${
                selectedCategory === cat
                  ? 'bg-gold text-black shadow-lg shadow-gold/25 scale-105'
                  : 'liquid-glass text-slate-300 hover:text-gold hover:border-gold/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid de Tarjetas del Portafolio con TÍTULO visible */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredItems.map((item) => (
            <div 
              key={item.id} 
              onClick={() => setLightboxItem(item)}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl liquid-glass border border-gold/15 hover:border-gold/50 transition-all duration-500 cursor-pointer shadow-xl flex flex-col justify-end"
            >
              {/* Imagen de fondo */}
              <img 
                src={item.image} 
                alt={item.title} 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />

              {/* Degradado para legibilidad del título */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#05080F] via-[#05080F]/40 to-transparent opacity-90 group-hover:opacity-95 transition-opacity" />

              {/* Badge superior de categoría */}
              <div className="absolute top-4 left-4 z-10">
                <span className="px-3.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-black/60 backdrop-blur-md text-gold border border-gold/30 shadow-md">
                  {item.category}
                </span>
              </div>

              {/* Botón flotante expandir en hover */}
              <div className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-gold/90 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-75 group-hover:scale-100 shadow-lg">
                <Icons.Maximize2 size={16} />
              </div>

              {/* CONTENIDO Y TÍTULO DE LA FOTO */}
              <div className="relative p-5 z-10 transform transition-transform duration-300">
                {/* Lugar / Ubicación */}
                <div className="flex items-center gap-1.5 text-xs text-gold/90 font-medium mb-1">
                  <Icons.MapPin size={12} className="text-gold" />
                  <span>{item.venue}</span>
                </div>

                {/* Título de la tarjeta */}
                <h3 className="luxury-font text-lg md:text-xl font-bold text-white group-hover:text-gold transition-colors leading-snug drop-shadow-md">
                  {item.title}
                </h3>

                {/* Descripción breve */}
                <p className="text-xs text-slate-300 font-light mt-2 line-clamp-2 opacity-80 group-hover:opacity-100 transition-opacity">
                  {item.description}
                </p>

                {/* Línea dorada decorativa */}
                <div className="h-0.5 w-10 bg-gold mt-3 transition-all duration-300 group-hover:w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal Fullscreen al hacer click en una foto */}
      {lightboxItem && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 lg:p-8 overflow-y-auto"
          onClick={() => setLightboxItem(null)}
        >
          {/* Fondo con desenfoque profundo */}
          <div 
            className="liquid-modal-backdrop fixed inset-0 transition-opacity duration-500"
            onClick={() => setLightboxItem(null)}
          />

          <div 
            className="relative w-full h-full sm:h-auto sm:max-h-[94vh] sm:max-w-5xl bg-[#070c18]/95 backdrop-blur-3xl border border-gold/30 sm:rounded-3xl overflow-hidden shadow-2xl animate-smooth-scale z-10 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botón cerrar flotante */}
            <button 
              onClick={() => setLightboxItem(null)}
              aria-label="Cerrar vista"
              className="absolute top-5 right-5 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-gold text-slate-300 hover:text-black border border-gold/30 flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-110 active:scale-95 group"
            >
              <Icons.X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
            </button>

            <div className="relative aspect-video sm:aspect-[16/9] w-full max-h-[65vh] overflow-hidden bg-black">
              <img 
                src={lightboxItem.image} 
                alt={lightboxItem.title} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070c18] via-transparent to-transparent" />
            </div>

            <div className="p-6 sm:p-8 md:p-10 flex-1 overflow-y-auto">
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-gold text-black shadow-md">
                  {lightboxItem.category}
                </span>
                <span className="text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                  <Icons.MapPin size={13} className="text-gold" />
                  {lightboxItem.venue}
                </span>
              </div>
              <h3 className="luxury-font text-2xl sm:text-4xl font-bold text-white mb-3">
                {lightboxItem.title}
              </h3>
              <p className="text-slate-300 font-light leading-relaxed text-sm sm:text-base max-w-3xl">
                {lightboxItem.description}
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
