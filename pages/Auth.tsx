import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GlassCard, GoldButton, LuxuryHeading } from '../components/UI';
import { ThemeToggle } from '../components/ThemeToggle';
import { MaterialIcon } from '../components/MaterialIcon';
import { getSystemUsers, saveSystemUser, authenticateUser, syncFromServer, addActivityLog } from '../services/database';
import logoImg from '../img/LOGO.png';

const FADE_SCENES = [
  {
    url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=85',
    title: 'Boda Imperial Oro & Blanco',
    subtitle: 'Escenarios inolvidables diseñados a medida'
  },
  {
    url: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1800&q=85',
    title: 'Salón Real & Iluminación',
    subtitle: 'Elegancia arquitectónica para galas exclusivas'
  },
  {
    url: 'https://images.unsplash.com/photo-1478147427282-58a87a120781?auto=format&fit=crop&w=1800&q=85',
    title: 'Cielo de Micro-Leds Estrellado',
    subtitle: 'Atmósferas mágicas bajo miles de luces cálidas'
  },
  {
    url: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1800&q=85',
    title: 'Banquete Imperial de Cristal',
    subtitle: 'Cristalería fina y arreglos botánicos de autor'
  },
  {
    url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1800&q=85',
    title: 'Altar Nupcial al Atardecer',
    subtitle: 'Detalles florales que perduran en la memoria'
  }
];

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeScene, setActiveScene] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || '/dashboard';

  // Sincroniza usuarios con MySQL al abrir login y redirige si ya hay sesión activa
  useEffect(() => {
    void syncFromServer();
    if (localStorage.getItem('3b_session_active') === 'true' && localStorage.getItem('3b_user')) {
      navigate(from, { replace: true });
    }
  }, [from, navigate]);

  // Cambio automático de imágenes en fade cada 5 segundos
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveScene((prev) => (prev + 1) % FADE_SCENES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await syncFromServer();

      if (isLogin) {
        const result = authenticateUser(email, password);
        if (!result.ok) {
          setErrorMsg(result.error);
          addActivityLog(
            'Autenticación',
            'Intento Fallido',
            `Intento fallido para ${email.trim()}: ${result.error}`,
            'warning'
          );
          setLoading(false);
          return;
        }

        const matchedUser = result.user;
        const userPayload = {
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: matchedUser.role === 'SuperAdmin' || matchedUser.role === 'Admin' ? 'Admin' : 'Staff',
          systemRole: matchedUser.role,
          privileges: matchedUser.privileges,
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
        };

        localStorage.setItem('3b_session_active', 'true');
        localStorage.setItem('3b_user', JSON.stringify(userPayload));
        addActivityLog(
          'Autenticación',
          'Inicio de Sesión',
          `${userPayload.name} (${userPayload.email}) ingresó al Portal Staff.`,
          'info'
        );
        setLoading(false);
        navigate(from, { replace: true });
      } else {
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = name.trim();
        if (!cleanName || !cleanEmail || password.length < 4) {
          setErrorMsg('Completa tu nombre, correo y una contraseña de al menos 4 caracteres.');
          setLoading(false);
          return;
        }

        const existing = getSystemUsers().find(u => u.email.trim().toLowerCase() === cleanEmail);
        if (existing) {
          setErrorMsg('Ya existe un usuario registrado con ese correo electrónico.');
          setLoading(false);
          return;
        }

        const created = saveSystemUser({
          name: cleanName,
          email: cleanEmail,
          password,
          role: 'Staff',
          privileges: ['clientes', 'cotizaciones', 'eventos'],
          status: 'Activo'
        });

        const userPayload = {
          id: created.id,
          name: created.name,
          email: created.email,
          role: 'Staff',
          systemRole: created.role,
          privileges: created.privileges,
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
        };

        localStorage.setItem('3b_session_active', 'true');
        localStorage.setItem('3b_user', JSON.stringify(userPayload));
        setLoading(false);
        navigate(from, { replace: true });
      }
    } catch {
      setErrorMsg('Error inesperado al verificar tus credenciales. Intenta nuevamente.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setLoading(true);
    setTimeout(() => {
      localStorage.setItem('3b_session_active', 'true');
      localStorage.setItem(
        '3b_user',
        JSON.stringify({
          id: 'user-google',
          name: 'Usuario Google',
          email: 'staff@3bdecoraciones.com',
          role: 'Staff',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
        })
      );
      addActivityLog(
        'Autenticación',
        'Acceso Rápido Google',
        'Usuario ingresó al Portal Staff desde el botón de acceso rápido.',
        'info'
      );
      setLoading(false);
      navigate(from, { replace: true });
    }, 700);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#05080F]">
      {/* CAPA DE IMÁGENES EN FADE DINÁMICO CON ZOOM SUTIL */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {FADE_SCENES.map((scene, idx) => {
          const isCurrent = idx === activeScene;
          return (
            <div
              key={scene.url}
              className={`absolute inset-0 transition-all duration-[1800ms] ease-in-out ${
                isCurrent ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
              }`}
            >
              <img
                src={scene.url}
                alt={scene.title}
                className="w-full h-full object-cover"
              />
            </div>
          );
        })}

        {/* Velo cinematográfico oscuro + destellos dorados para legibilidad perfecta */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#05080F]/90 via-[#05080F]/75 to-[#05080F]/92 backdrop-blur-[2px]" />
        <div className="absolute top-[-15%] left-[-10%] w-[55%] h-[55%] bg-[#C5A059]/15 blur-[140px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[55%] h-[55%] bg-[#1a365d]/30 blur-[140px] rounded-full" />
      </div>

      {/* BARRA SUPERIOR: VOLVER + TEMA */}
      <div className="fixed top-0 left-0 right-0 z-30 px-5 sm:px-8 py-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-gold/15 border border-white/10 hover:border-gold/40 text-xs font-semibold text-slate-200 hover:text-gold backdrop-blur-md transition-all"
        >
          <MaterialIcon name="arrow_back" size={16} />
          <span>Volver a la Landing</span>
        </Link>
        <ThemeToggle showLabel={true} />
      </div>

      {/* CONTENEDOR PRINCIPAL */}
      <div className="w-full max-w-5xl z-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-14 pb-8">
        {/* COLUMNA IZQUIERDA (EDITORIAL + INDICADOR DE ESCENAS FADE) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-6 text-white">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold/15 border border-gold/30 text-gold text-[11px] font-bold uppercase tracking-widest w-fit">
              <MaterialIcon name="Sparkles" size={15} />
              <span>Plataforma Interna Exclusiva</span>
            </div>
            <h2 className="luxury-font text-4xl xl:text-5xl font-bold leading-tight">
              Gestiona eventos <span className="text-gold italic font-serif">extraordinarios</span> en tiempo real.
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed max-w-md font-light">
              Accede al centro de operaciones de 3B Decoraciones: clientes, cotizaciones, calendario maestro, finanzas y coordinación de equipo.
            </p>
          </div>

          {/* Tarjeta flotante mostrando la escena activa del fade */}
          <div className="p-5 rounded-2xl bg-black/40 border border-gold/25 backdrop-blur-xl space-y-3 max-w-md transition-all duration-700">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest font-bold text-gold">
                Galería en vivo
              </span>
              <div className="flex items-center gap-1.5">
                {FADE_SCENES.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setActiveScene(idx)}
                    aria-label={`Ver escena ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      idx === activeScene ? 'w-6 bg-gold' : 'w-1.5 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div>
              <h3 className="luxury-font text-lg font-bold text-white transition-opacity duration-500">
                {FADE_SCENES[activeScene].title}
              </h3>
              <p className="text-xs text-slate-300/90 mt-0.5">
                {FADE_SCENES[activeScene].subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: TARJETA DE LOGIN */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto animate-smooth-scale">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl overflow-hidden border border-gold/40 mb-3 shadow-2xl shadow-gold/20">
              <img src={logoImg} alt="3B Decoraciones" className="w-full h-full object-cover" />
            </div>
            <LuxuryHeading className="!text-3xl mb-1 text-white">Portal Staff</LuxuryHeading>
            <p className="text-gold/90 text-xs uppercase tracking-[0.25em] font-semibold">
              3B Decoraciones
            </p>
          </div>

          <GlassCard
            className="!p-7 sm:!p-8 border-gold/30 shadow-2xl relative overflow-hidden !bg-[#070b14]/55"
            style={{
              backdropFilter: 'blur(40px) saturate(180%)',
              WebkitBackdropFilter: 'blur(40px) saturate(180%)'
            }}
          >
            {loading && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-md z-20 flex flex-col items-center justify-center gap-3">
                <MaterialIcon name="autorenew" size={38} className="text-gold animate-spin" />
                <span className="text-xs uppercase tracking-widest text-gold font-semibold">
                  Verificando acceso...
                </span>
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-2">
                  <MaterialIcon name="error" size={16} className="text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-300 uppercase font-bold tracking-widest px-1">
                    Nombre Completo
                  </label>
                  <div className="relative">
                    <MaterialIcon
                      name="User"
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/70"
                    />
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm outline-none transition-soft placeholder:text-slate-500"
                      placeholder="Tu nombre completo"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-300 uppercase font-bold tracking-widest px-1">
                  Email Corporativo
                </label>
                <div className="relative">
                  <MaterialIcon
                    name="Mail"
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/70"
                  />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full glass-input rounded-xl pl-11 pr-4 py-3 text-sm outline-none transition-soft placeholder:text-slate-500"
                    placeholder="staff@3bdecoraciones.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-300 uppercase font-bold tracking-widest px-1">
                  Contraseña
                </label>
                <div className="relative">
                  <MaterialIcon
                    name="lock"
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gold/70"
                  />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full glass-input rounded-xl pl-11 pr-11 py-3 text-sm outline-none transition-soft placeholder:text-slate-500"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Mostrar u ocultar contraseña"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-gold transition-colors"
                  >
                    <MaterialIcon
                      name={showPassword ? 'visibility_off' : 'visibility'}
                      size={18}
                    />
                  </button>
                </div>
              </div>

              <GoldButton
                type="submit"
                className="w-full py-3.5 font-bold tracking-widest mt-2 flex items-center justify-center gap-2"
              >
                <MaterialIcon name={isLogin ? 'login' : 'person_add'} size={18} />
                <span>{isLogin ? 'Iniciar Sesión' : 'Registrar Staff'}</span>
              </GoldButton>

              <div className="relative py-3 flex items-center gap-4">
                <div className="flex-1 h-px bg-gold/20" />
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                  O continuar con
                </span>
                <div className="flex-1 h-px bg-gold/20" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 py-3 bg-white/[0.04] border border-gold/25 hover:border-gold/50 hover:bg-gold/10 rounded-xl text-xs font-bold uppercase tracking-widest text-white transition-soft"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Google</span>
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-xs text-slate-300 hover:text-gold transition-soft"
              >
                {isLogin
                  ? '¿Nuevo en el equipo? Regístrate aquí'
                  : '¿Ya tienes cuenta? Inicia sesión'}
              </button>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
