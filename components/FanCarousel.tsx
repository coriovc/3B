import React, { useState, useEffect, useRef } from 'react';
import * as Icons from 'lucide-react';

export interface FanItem {
  id: number;
  type: 'video' | 'photo';
  title: string;
  subtitle: string;
  mediaUrl: string;
  posterUrl: string;
  tag: string;
}

export const FAN_ITEMS: FanItem[] = [
  {
    id: 1,
    type: 'video',
    title: 'Jesús crucificado Semana Santa',
    subtitle: 'Santa Cruz de Aragua 2026💛',
    mediaUrl: '/video/video1.mp4',
    posterUrl: '',
    tag: 'Video Exclusivo'
  },
  {
    id: 2,
    type: 'photo',
    title: 'Mural',
    subtitle: 'Arcos florales con rosas importadas y gasas de seda',
    mediaUrl: 'img/img1.jpg',
    posterUrl: 'img/img1.jpg',
    tag: 'Cafeteria'
  },
  {
    id: 3,
    type: 'video',
    title: 'Titulo',
    subtitle: 'La magia de la noche cobrando vida en cada rincón',
    mediaUrl: '/video/video2.mp4',
    posterUrl: '/video/video2.mp4',
    tag: 'Momento Mágico'
  },
  {
    id: 4,
    type: 'photo',
    title: 'Titulo',
    subtitle: 'Vajilla con filo dorado, cristalería fina y centros botánicos',
    mediaUrl: 'img/img3.jpg',
    posterUrl: 'img/img3.jpg',
    tag: 'Mesa Imperial'
  },
  {
    id: 5,
    type: 'photo',
    title: 'Titulo',
    subtitle: 'Ambiente festivo con efectos lumínicos de alto impacto',
    mediaUrl: 'img/img4.jpg',
    posterUrl: 'img/img4.jpg',
    tag: 'Celebración'
  },
  {
    id: 6,
    type: 'photo',
    title: 'Titulo',
    subtitle: 'Espacios transformados en escenarios de la realeza',
    mediaUrl: 'img/img6.jpg',
    posterUrl: 'img/img6.jpg',
    tag: 'Gran Escenario'
  },
  {
    id: 7,
    type: 'photo',
    title: 'Titulo',
    subtitle: 'Centros de mesa elevados con rosas, orquídeas y follaje noble',
    mediaUrl: 'img/img2.jpg',
    posterUrl: 'img/img2.jpg',
    tag: 'Diseño Floral'
  },
  {
    id: 8,
    type: 'photo',
    title: 'Titulo',
    subtitle: 'Más de 10,000 luces suspendidas bajo un techo de cristal',
    mediaUrl: 'img/img5.jpg',
    posterUrl: 'img/img5.jpg',
    tag: 'Techo Mágico'
  }
];

export const FanCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [videoErrors, setVideoErrors] = useState<Record<number, boolean>>({});
  const total = FAN_ITEMS.length;
  const intervalRef = useRef<any>(null);

  const nextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const prevSlide = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  useEffect(() => {
    if (isPaused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, total]);

  const handleVideoError = (id: number) => {
    setVideoErrors((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div 
      className="relative w-full max-w-7xl mx-auto  px-4 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Encabezado del Carrusel de Recuerdos 
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-semibold uppercase tracking-widest mb-3">
          <Icons.Sparkles size={14} className="animate-spin" style={{ animationDuration: '6s' }} />
          <span>Memorias en Abanico</span>
          <span className="w-1.5 h-1.5 rounded-full bg-gold animate-ping" />
        </div>
        <h2 className="luxury-font text-3xl md:text-5xl font-bold tracking-tight text-white mb-2">
          Recuerdos que Cobran <span className="text-gold italic font-serif">Vida</span>
        </h2>
        <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto font-light">
          Cada celebración es una obra de arte irrepetible. Déjate envolver por los destellos y la atmósfera de nuestras decoraciones exclusivas.
        </p>
      </div>*/}

      {/* Contenedor del Abanico 3D */}
      <div className="relative h-[510px] md:h-[590px] w-full flex items-center justify-center overflow-visible">
        {/* Glow de fondo central */}
        <div className="absolute w-[350px] md:w-[600px] h-[350px] md:h-[450px] bg-gold/15 rounded-full blur-[100px] pointer-events-none -z-10 animate-memory-pulse" />

        {FAN_ITEMS.map((item, index) => {
          // Cálculo circular de la distancia respecto al elemento activo
          let diff = (index - activeIndex) % total;
          if (diff > total / 2) diff -= total;
          if (diff < -total / 2) diff += total;

          const isCenter = diff === 0;
          const absDiff = Math.abs(diff);

          // Mostramos hasta 5 cartas en abanico visible
          const isVisible = absDiff <= 3;
          if (!isVisible) return null;

          // Parámetros de disposición en abanico (Fan Angle & Arc curve)
          // Ángulo de inclinación del abanico
          const rotateZ = diff * 9.5; 
          // Desplazamiento horizontal progresivo
          const translateX = diff * 185; 
          // Desplazamiento vertical en arco (las cartas laterales bajan simulando el abanico)
          const translateY = absDiff * 22 + Math.pow(diff, 2) * 4; 
          // Escala: el centro es más grande y las puntas se reducen
          const scale = 1 - absDiff * 0.11; 
          // Opacidad: se va desvaneciendo suavemente hacia las orillas
          const opacity = isCenter ? 1 : Math.max(0.35, 1 - absDiff * 0.28); 
          // Profundidad z-index
          const zIndex = 30 - absDiff * 5; 
          // Desenfoque suave para las cartas lejanas (efecto memoria onírica)
          const blurAmount = absDiff === 0 ? 0 : absDiff * 1.8;

          return (
            <div
              key={item.id}
              onClick={() => setActiveIndex(index)}
              style={{
                transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotateZ}deg) scale(${scale})`,
                zIndex,
                opacity,
                filter: blurAmount > 0 ? `blur(${blurAmount}px)` : 'none',
                transition: 'all 0.75s cubic-bezier(0.25, 1, 0.5, 1)'
              }}
              className={`absolute top-10 w-[270px] sm:w-[310px] md:w-[360px] h-[390px] md:h-[460px] rounded-3xl cursor-pointer group memory-fade-mask overflow-hidden ${
                isCenter ? 'memory-glow ring-2 ring-gold/40' : 'hover:opacity-90'
              }`}
            >
              {/* Media: Video o Foto */}
              <div className="relative w-full h-full bg-[#070b14] overflow-hidden">
                {item.type === 'video' && !videoErrors[item.id] ? (
                  <video
                    src={item.mediaUrl}
                    poster={item.posterUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() => handleVideoError(item.id)}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                  />
                ) : (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                  />
                )}

                {/* EFECTO RECUERDO: Viñeta y degradado de las puntas/esquinas desvaneciéndose */}
                <div 
                  className="absolute inset-0 pointer-events-none memory-vignette"
                  style={{
                    background: 'radial-gradient(ellipse at center, transparent 30%, rgba(5,8,15,0.4) 65%, rgba(5,8,15,0.95) 100%)'
                  }}
                />

                {/* Tinte dorado etéreo de nostalgia/recuerdo */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#05080F] via-transparent to-transparent opacity-80" />

                {/* Badge superior */}
                <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-black/60 backdrop-blur-md text-gold border border-gold/30 shadow-lg flex items-center gap-1.5">
                    {item.type === 'video' ? (
                      <>
                        <Icons.Film size={12} className="text-gold" />
                        <span>Video</span>
                      </>
                    ) : (
                      <>
                        <Icons.Camera size={12} className="text-gold" />
                        <span>{item.tag}</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Si es video, indicador de reproducción en vivo */}
                {item.type === 'video' && (
                  <div className="absolute top-4 right-4 z-20">
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-gold" />
                    </span>
                  </div>
                )}

                {/* Información de la memoria en la parte inferior */}
                <div className={`absolute bottom-0 inset-x-0 p-5 z-20 transition-all duration-500 ${
                  isCenter ? 'opacity-100 translate-y-0' : 'opacity-70 group-hover:opacity-100'
                }`}>
                  <p className="text-[11px] uppercase tracking-widest text-gold font-semibold mb-1">
                    {item.tag}
                  </p>
                  <h3 className="luxury-font text-lg md:text-xl font-bold text-white leading-snug drop-shadow-md">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-300 font-light line-clamp-2 mt-1">
                    {item.subtitle}
                  </p>
                </div>

                {/* Marco dorado sutil que se desvanece en las esquinas */}
                <div className="absolute inset-0 pointer-events-none border border-gold/25 rounded-3xl" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Controles de Navegación y Estado */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-2 max-w-xl mx-auto px-4">
        {/* Botón Anterior */}
        <button
          onClick={prevSlide}
          aria-label="Recuerdo anterior"
          className="w-11 h-11 rounded-full liquid-glass flex items-center justify-center text-slate-300 hover:text-gold hover:border-gold/50 transition-all hover:scale-110 active:scale-95 group shadow-lg"
        >
          <Icons.ChevronLeft size={22} className="group-hover:-translate-x-0.5 transition-transform" />
        </button>

        {/* Indicadores de diapositivas (Dots) */}
        <div className="flex items-center gap-2 py-2 px-4 rounded-full liquid-glass">
          {FAN_ITEMS.map((item, i) => (
            <button
              key={item.id}
              onClick={() => setActiveIndex(i)}
              aria-label={`Ir al recuerdo ${i + 1}`}
              className={`transition-all duration-500 rounded-full ${
                i === activeIndex 
                  ? 'w-7 h-2 bg-gold shadow-md shadow-gold/50' 
                  : 'w-2 h-2 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}

          {/* Botón Reproducir / Pausa */}
          <div className="h-3 w-px bg-white/20 mx-1" />
          <button
            onClick={() => setIsPaused(!isPaused)}
            title={isPaused ? 'Reanudar carrusel automático' : 'Pausar'}
            className="text-slate-400 hover:text-gold transition-colors p-1"
          >
            {isPaused ? <Icons.Play size={14} /> : <Icons.Pause size={14} />}
          </button>
        </div>

        {/* Botón Siguiente */}
        <button
          onClick={nextSlide}
          aria-label="Siguiente recuerdo"
          className="w-11 h-11 rounded-full liquid-glass flex items-center justify-center text-slate-300 hover:text-gold hover:border-gold/50 transition-all hover:scale-110 active:scale-95 group shadow-lg"
        >
          <Icons.ChevronRight size={22} className="group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Barra de progreso de auto-paso */}
      {!isPaused && (
        <div className="w-36 h-0.5 bg-white/10 rounded-full mx-auto mt-4 overflow-hidden">
          <div 
            key={activeIndex} 
            className="h-full bg-gold/70 rounded-full animate-[progress_4s_linear]" 
            style={{
              animation: 'smoothWidth 4s linear infinite'
            }}
          />
        </div>
      )}
    </div>
  );
};
