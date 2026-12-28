import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { GlassCard, GoldButton, SectionTitle } from '../components/UI';
import { FanCarousel } from '../components/FanCarousel';
import { ServiceModal, SERVICES_DATA, ServiceDetail } from '../components/ServiceModal';
import { PortfolioSection } from '../components/PortfolioSection';
import { ContactModal } from '../components/ContactModal';
import { ThemeToggle } from '../components/ThemeToggle';
import { getLandingConfig, DB_CHANGE_EVENT } from '../services/database';
import icon3b from '../img/icon_3b.png';
import logo2 from '../img/logo_2.png';

const LandingPage: React.FC = () => {
  const [selectedService, setSelectedService] = useState<ServiceDetail | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [activeContactService, setActiveContactService] = useState<ServiceDetail | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [landingConfig, setLandingConfig] = useState(getLandingConfig);

  useEffect(() => {
    const syncConfig = () => setLandingConfig(getLandingConfig());
    window.addEventListener(DB_CHANGE_EVENT, syncConfig);
    return () => window.removeEventListener(DB_CHANGE_EVENT, syncConfig);
  }, []);

  // Desplazamiento suave (Smooth Scroll) compensando la altura del header fijo
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>, id: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const element = document.getElementById(id);
    if (element) {
      const navHeight = 85;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navHeight;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const handleOpenContactForService = (service: ServiceDetail) => {
    setSelectedService(null);
    setActiveContactService(service);
    setIsContactOpen(true);
  };

  const handleOpenGeneralContact = () => {
    setActiveContactService(null);
    setIsContactOpen(true);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden transition-colors duration-300">
      {/* Background Decorativo con destellos etéreos */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[55%] h-[55%] bg-[#C5A059]/10 blur-[130px] rounded-full animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute top-[40%] left-[-10%] w-[45%] h-[45%] bg-[#1a365d]/20 blur-[130px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[10%] w-[50%] h-[50%] bg-[#C5A059]/8 blur-[140px] rounded-full" />
      </div>

      {/* HEADER / NAV CON FONDO DESVANECIDO CON BLUR Y DISTRIBUCIÓN EN 3 COLUMNAS */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 lg:px-10 py-4 grid grid-cols-2 md:grid-cols-[1fr_auto_1fr] items-center">
        {/* Capa de fondo con blur progresivo desvanecido hacia abajo */}
        <div
          aria-hidden="true"
          className="header-blur-fade pointer-events-none absolute top-0 left-0 right-0 h-28 -z-10"
        />

        {/* Izquierda: Logo */}
        <a 
          href="#hero" 
          onClick={(e) => scrollToSection(e, 'hero')}
          className="flex items-center gap-2 group cursor-pointer justify-self-start"
          aria-label="3B Decoraciones - Inicio"
        >
          <img
            src={icon3b}
            alt="3B Icon"
            className="h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <img
            src={logo2}
            alt="3B Decoraciones"
            className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </a>

        {/* Centro: Enlaces Desktop con Smooth Scroll */}
        <div className="hidden md:flex gap-5 lg:gap-7 text-xs font-semibold uppercase tracking-widest items-center justify-self-center">
          <a 
            href="#hero" 
            onClick={(e) => scrollToSection(e, 'hero')} 
            className="text-slate-300 hover:text-gold transition-colors py-1 relative group whitespace-nowrap"
          >
            Inicio
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gold transition-all duration-300 group-hover:w-full" />
          </a>
          <a 
            href="#carrusel" 
            onClick={(e) => scrollToSection(e, 'carrusel')} 
            className="text-slate-300 hover:text-gold transition-colors py-1 relative group whitespace-nowrap"
          >
            Memorias
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gold transition-all duration-300 group-hover:w-full" />
          </a>
          <a 
            href="#services" 
            onClick={(e) => scrollToSection(e, 'services')} 
            className="text-slate-300 hover:text-gold transition-colors py-1 relative group whitespace-nowrap"
          >
            Servicios
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gold transition-all duration-300 group-hover:w-full" />
          </a>
          <a 
            href="#gallery" 
            onClick={(e) => scrollToSection(e, 'gallery')} 
            className="text-slate-300 hover:text-gold transition-colors py-1 relative group whitespace-nowrap"
          >
            Portafolio
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gold transition-all duration-300 group-hover:w-full" />
          </a>
          <a 
            href="#contact" 
            onClick={(e) => scrollToSection(e, 'contact')} 
            className="text-slate-300 hover:text-gold transition-colors py-1 relative group whitespace-nowrap"
          >
            Contacto
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gold transition-all duration-300 group-hover:w-full" />
          </a>
        </div>

        {/* Derecha: Acciones (Tema + Portal Staff en Desktop / Menú en Móvil) */}
        <div className="flex items-center gap-2.5 justify-self-end">
          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle size="sm" className="!rounded-full !w-9 !h-9 !p-0" />
            <Link to="/dashboard">
              <GoldButton variant="outline" className="text-xs px-4 py-2 !rounded-full whitespace-nowrap">
                Portal Staff
              </GoldButton>
            </Link>
          </div>

          {/* Botón Menú Móvil */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            aria-label="Abrir menú de navegación"
            className="md:hidden w-10 h-10 rounded-full liquid-glass flex items-center justify-center text-gold hover:bg-gold/10 transition-colors"
          >
            {mobileMenuOpen ? <Icons.X size={22} /> : <Icons.Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Menú Móvil Desplegable */}
      {mobileMenuOpen && (
        <div className="fixed top-[73px] inset-x-0 bg-[#070c18]/95 backdrop-blur-2xl border-b border-gold/20 p-6 z-40 md:hidden animate-fade-in space-y-4 shadow-2xl">
          <div className="flex flex-col gap-4 text-sm font-semibold uppercase tracking-wider">
            <a 
              href="#hero" 
              onClick={(e) => scrollToSection(e, 'hero')} 
              className="px-4 py-3 rounded-xl hover:bg-white/5 hover:text-gold transition-colors flex items-center justify-between"
            >
              <span>Inicio</span>
              <Icons.ChevronRight size={16} className="text-gold" />
            </a>
            <a 
              href="#carrusel" 
              onClick={(e) => scrollToSection(e, 'carrusel')} 
              className="px-4 py-3 rounded-xl hover:bg-white/5 hover:text-gold transition-colors flex items-center justify-between"
            >
              <span>Memorias (Carrusel)</span>
              <Icons.ChevronRight size={16} className="text-gold" />
            </a>
            <a 
              href="#services" 
              onClick={(e) => scrollToSection(e, 'services')} 
              className="px-4 py-3 rounded-xl hover:bg-white/5 hover:text-gold transition-colors flex items-center justify-between"
            >
              <span>Servicios</span>
              <Icons.ChevronRight size={16} className="text-gold" />
            </a>
            <a 
              href="#gallery" 
              onClick={(e) => scrollToSection(e, 'gallery')} 
              className="px-4 py-3 rounded-xl hover:bg-white/5 hover:text-gold transition-colors flex items-center justify-between"
            >
              <span>Portafolio</span>
              <Icons.ChevronRight size={16} className="text-gold" />
            </a>
            <a 
              href="#contact" 
              onClick={(e) => scrollToSection(e, 'contact')} 
              className="px-4 py-3 rounded-xl hover:bg-white/5 hover:text-gold transition-colors flex items-center justify-between"
            >
              <span>Contacto</span>
              <Icons.ChevronRight size={16} className="text-gold" />
            </a>
            <div className="pt-2 flex items-center justify-between border-t border-gold/15 pb-2">
              <span className="text-xs text-slate-400 font-medium">Tema Visual:</span>
              <ThemeToggle showLabel={true} size="sm" />
            </div>
            <div className="pt-1">
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                <GoldButton variant="outline" className="w-full text-center py-3">Portal Staff</GoldButton>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* HERO SECTION */}
      <header id="hero" className="min-h-[85vh] flex flex-col items-center justify-center pt-28 pb-12 relative px-6 z-10 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Badge de bienvenida */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-semibold uppercase tracking-widest mb-6 animate-fade-in-up">
            <Icons.Crown size={14} />
            <span>{landingConfig.heroBadge}</span>
          </div>



          <h1 className="luxury-font text-5xl sm:text-7xl md:text-8xl font-bold mb-6 tracking-tight leading-[1.08] text-white animate-fade-in">
            {landingConfig.heroTitle}
          </h1>
        </div>

        {/* 1. CARRUSEL EN FORMA DE ABANICO CON VIDEOS, FOTOS Y EFECTO RECUERDO */}
        <section id="carrusel" className="relative z-10 w-full pt-2 pb-12 overflow-visible">
          <FanCarousel />
        </section>

        <div className="max-w-4xl mx-auto">
          <p className="text-lg sm:text-xl md:text-2xl text-slate-300 mb-10 max-w-2xl mx-auto font-light leading-relaxed">
            {landingConfig.heroSubtitle}
          </p>


          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <GoldButton 
              onClick={(e: any) => scrollToSection(e, 'contact')}
              className="text-sm sm:text-base px-8 py-3.5 shadow-xl flex items-center gap-2"
            >
              <Icons.CalendarCheck size={18} />
              <span>Solicitar Cotización</span>
            </GoldButton>
          </div>

        </div>

      </header>      

      {/* 2. TARJETAS DE SERVICIOS CON MODAL INTERACTIVO Y BOTÓN CONTACTAR */}
      <section id="services" className="py-24 px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <SectionTitle 
            subtitle={landingConfig.servicesSubtitle} 
            title={landingConfig.servicesTitle} 
          />
          <p className="text-center text-slate-400 text-sm sm:text-base max-w-2xl mx-auto -mt-6 mb-12 font-light">
            Haz click sobre cualquier servicio para conocer cada detalle, especificaciones del montaje y solicitar tu cotización directa.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {SERVICES_DATA.map((service) => {
              const IconComp = (Icons[service.icon] as any) || Icons.Sparkles;
              return (
                <GlassCard 
                  key={service.id} 
                  onClick={() => setSelectedService(service)}
                  className="hover:border-gold/50 transition-all duration-500 cursor-pointer flex flex-col justify-between relative overflow-hidden p-7 shadow-xl hover:shadow-gold/10 hover:-translate-y-1.5"
                >
                  {/* Glow decorativo al hover */}
                  <div className="absolute -top-12 -right-12 w-32 h-32 bg-gold/10 rounded-full blur-2xl group-hover:bg-gold/20 transition-all" />

                  <div>
                    {/* Header de la tarjeta */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-14 h-14 rounded-2xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold group-hover:scale-110 group-hover:bg-gold group-hover:text-black transition-all duration-300 shadow-md">
                        <IconComp size={28} />
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-gold/10 text-gold border border-gold/25 group-hover:border-gold/50 group-hover:text-gold transition-colors">
                        {service.badge}
                      </span>
                    </div>

                    {/* Título y descripción breve */}
                    <h3 className="luxury-font text-xl font-bold mb-2.5 text-white group-hover:text-gold transition-colors">
                      {service.title}
                    </h3>
                    <p className="text-slate-400 font-light text-sm leading-relaxed mb-6">
                      {service.shortDesc}
                    </p>
                  </div>

                  {/* Footer de la tarjeta con CTA para abrir modal */}
                  <div className="pt-4 border-t border-gold/15 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gold group-hover:text-white transition-colors">
                    <span className="flex items-center gap-1.5">
                      <Icons.Eye size={14} className="text-gold" />
                      <span>Ver más información</span>
                    </span>
                    <Icons.ArrowRight size={16} className="transform group-hover:translate-x-1 transition-transform text-gold" />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. PORTAFOLIO DE FOTOS CON TÍTULOS EN CADA TARJETA */}
      <PortfolioSection />

      {/* SECCIÓN DE CONTACTO */}
      <section id="contact" className="py-24 px-6 relative z-10  border-gold/15">
        <div className="max-w-6xl mx-auto">
          <SectionTitle 
            subtitle={landingConfig.contactSubtitle} 
            title={landingConfig.contactTitle} 
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
            {/* Tarjeta WhatsApp Inmediato */}
            <GlassCard className="p-8 text-center flex flex-col items-center justify-between border-gold/20 hover:border-gold/60">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4">
                <Icons.MessageSquare size={32} />
              </div>
              <h3 className="luxury-font text-xl font-bold text-white mb-2">WhatsApp Directo</h3>
              <p className="text-slate-400 text-xs sm:text-sm font-light mb-6">
                Chatea en tiempo real con nuestro equipo creativo y recibe respuesta inmediata para presupuestos.
              </p>
              <button
                onClick={() => {
                  window.open(`https://wa.me/${landingConfig.whatsappNumber}?text=${encodeURIComponent(landingConfig.whatsappDefaultMessage)}`, '_blank');
                }}
                className="w-full py-3 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg hover:scale-102"
              >
                <Icons.MessageCircle size={16} />
                <span>Escribir por WhatsApp</span>
              </button>
            </GlassCard>

            {/* Tarjeta Formulario de Reserva */}
            <GlassCard className="p-8 text-center flex flex-col items-center justify-between border-gold/30 bg-gradient-to-b from-white/[0.04] to-gold/[0.03]">
              <div className="w-16 h-16 rounded-2xl bg-gold/15 border border-gold/40 text-gold flex items-center justify-center mb-4">
                <Icons.CalendarCheck size={32} />
              </div>
              <h3 className="luxury-font text-xl font-bold text-white mb-2">Asesoría de Diseño</h3>
              <p className="text-slate-400 text-xs sm:text-sm font-light mb-6">
                Agenda una cita virtual o presencial para revisar moodboards, muestras de flores y renders 3D.
              </p>
              <GoldButton 
                onClick={handleOpenGeneralContact}
                className="w-full py-3 text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Icons.Send size={16} />
                <span>Solicitar Asesoría</span>
              </GoldButton>
            </GlassCard>

            {/* Tarjeta Teléfono & Ubicación */}
            <GlassCard className="p-8 text-center flex flex-col items-center justify-between border-gold/20 hover:border-gold/50">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center mb-4">
                <Icons.Sparkles size={32} />
              </div>
              <h3 className="luxury-font text-xl font-bold text-white mb-2">Showroom & Taller</h3>
              <p className="text-slate-400 text-xs sm:text-sm font-light mb-6">
                {landingConfig.address}
              </p>
              <button
                onClick={() => {
                  window.location.href = `tel:${landingConfig.phoneNumber}`;
                }}
                className="w-full py-3 px-4 rounded-full border border-gold/40 text-gold hover:bg-gold/10 font-medium text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
              >
                <Icons.PhoneCall size={16} />
                <span>Llamar a Showroom</span>
              </button>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-14 border-gold/15 px-6 relative z-10 bg-[#04060c]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center">
            <img
              src={logo2}
              alt="3B Decoraciones"
              className="h-9 w-auto object-contain"
            />
          </div>

          <div className="text-slate-500 text-xs text-center font-light">
            © {new Date().getFullYear()} {landingConfig.footerText}
          </div>

          <div className="flex items-center gap-5">
            <a 
              href={landingConfig.instagramUrl || 'https://instagram.com'} 
              target="_blank" 
              rel="noreferrer" 
              aria-label="Instagram"
              className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-slate-400 hover:text-gold hover:border-gold/50 transition-all hover:scale-110"
            >
              <Icons.Instagram size={18} />
            </a>
            <a 
              href={landingConfig.facebookUrl || 'https://facebook.com'} 
              target="_blank" 
              rel="noreferrer" 
              aria-label="Facebook"
              className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-slate-400 hover:text-gold hover:border-gold/50 transition-all hover:scale-110"
            >
              <Icons.Facebook size={18} />
            </a>
            <button
              onClick={(e) => scrollToSection(e, 'hero')}
              aria-label="Subir al inicio"
              className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-slate-400 hover:text-gold hover:border-gold/50 transition-all hover:scale-110"
              title="Volver arriba"
            >
              <Icons.ArrowUp size={18} />
            </button>
          </div>
        </div>
      </footer>

      {/* MODAL DE SERVICIO CON DETALLES Y BOTÓN CONTACTAR */}
      <ServiceModal 
        service={selectedService} 
        onClose={() => setSelectedService(null)} 
        onContact={handleOpenContactForService}
      />

      {/* MODAL DE CONTACTO / COTIZACIÓN */}
      <ContactModal 
        isOpen={isContactOpen} 
        onClose={() => setIsContactOpen(false)} 
        service={activeContactService}
      />
    </div>
  );
};

export default LandingPage;
