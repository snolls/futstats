import { type FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Loader2, Mail, Play } from 'lucide-react';
import { toast } from 'sonner';
import { BrandMark } from '@/components/BrandMark';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/cn';

export interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onAuthenticated: () => void;
  onBackToLanding: () => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function AuthPage({
  initialMode = 'login',
  onAuthenticated,
  onBackToLanding,
}: AuthPageProps) {
  const {
    dbStatus,
    signInWithPassword,
    signUp,
    signInWithMagicLink,
    enterDemoMode,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [magicSending, setMagicSending] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrors({});
    setFormError(null);
    setInfoNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setInfoNotice(null);

    const nextErrors: FieldErrors = {};

    if (mode === 'register' && name.trim().length < 2) {
      nextErrors.name = 'Introduce tu nombre (mínimo 2 caracteres).';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Introduce un correo electrónico válido.';
    }

    if (password.length < 6) {
      nextErrors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const { error } = await signInWithPassword(email, password);
        if (error) {
          setFormError(error);
          return;
        }
        toast.success('Sesión iniciada correctamente.');
        onAuthenticated();
      } else {
        const { error, needsEmailConfirmation } = await signUp(
          email,
          password,
          name,
        );
        if (error) {
          setFormError(error);
          return;
        }
        if (needsEmailConfirmation) {
          setInfoNotice(
            'Cuenta creada. Revisa tu correo electrónico para confirmar tu acceso antes de entrar.',
          );
          toast.success('Revisa tu correo para confirmar la cuenta.');
          return;
        }
        toast.success(`¡Bienvenido, ${name.trim() || 'jugador'}! Cuenta lista.`);
        onAuthenticated();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMagicLink = async () => {
    setFormError(null);
    setInfoNotice(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrors((prev) => ({
        ...prev,
        email: 'Introduce un correo electrónico válido para recibir el enlace.',
      }));
      return;
    }

    setErrors({});
    setMagicSending(true);
    try {
      const { error } = await signInWithMagicLink(email);
      if (error) {
        setFormError(error);
        return;
      }
      setInfoNotice(
        `Enlace mágico enviado a ${email.trim()}. Ábrelo desde tu bandeja de entrada para entrar.`,
      );
      toast.success('Enlace mágico enviado a tu correo.');
    } finally {
      setMagicSending(false);
    }
  };

  const handleEnterDemo = () => {
    enterDemoMode();
    toast.success('Entrando en modo Demo.');
    onAuthenticated();
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B1120] text-[#F8FAFC] lg:grid lg:grid-cols-2">
      {/* Left branding / social proof panel */}
      <aside className="relative hidden overflow-hidden border-r border-white/[0.08] bg-[#0F172A] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src="/hero-stadium.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.14] object-cover object-top opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1120]/75 via-[#0F172A]/82 to-[#0B1120]"
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <BrandMark size={34} />
          <span className="text-xl font-bold tracking-tight text-[#F8FAFC]">
            Fut<span className="text-[#10B981]">Stats</span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-md py-10">
          <h1 className="text-[36px] leading-[1.12] font-bold tracking-[-0.025em] text-[#F8FAFC]">
            Tu vestuario digital listo en segundos
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#94A3B8]">
            Controla convocatorias, equipos compensados y pagos por Bizum sin perder tiempo en
            hojas de cálculo ni listas infinitas en el chat.
          </p>

          {/* Social proof match strip (single band with divide-x) */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0F172A]/85 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
              <span className="tabular-nums text-xs font-semibold tracking-wider text-[#34D399] uppercase">
                Jueves 20:30 · F7
              </span>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D399]">
                <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                14/14 Completo
              </span>
            </div>

            <div className="grid grid-cols-2 divide-x divide-white/10">
              <div className="px-5 py-4">
                <span className="block text-[11px] text-[#94A3B8]">Balance</span>
                <span className="font-display-num tabular-nums mt-1 block text-[15px] font-bold text-[#F8FAFC]">
                  Eq. A 3,9 vs B 3,9
                </span>
              </div>
              <div className="px-5 py-4">
                <span className="block text-[11px] text-[#94A3B8]">Recaudación</span>
                <span className="font-display-num tabular-nums mt-1 block text-[15px] font-bold text-[#34D399]">
                  11/14 Pagados
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#94A3B8]">
          Sincronización en la nube con Supabase Auth y acceso demo instantáneo.
        </p>
      </aside>

      {/* Right auth form panel */}
      <main className="relative flex min-h-[100dvh] flex-col bg-[#0B1120] lg:justify-center">
        {/* Subtle mobile stadium top band */}
        <div className="relative h-28 overflow-hidden lg:hidden" aria-hidden="true">
          <img
            src="/hero-stadium.png"
            alt=""
            className="h-full w-full scale-[1.1] object-cover object-top opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0B1120]" />
        </div>

        <div className="mx-auto -mt-12 w-full max-w-md px-5 pb-10 sm:px-8 lg:mt-0 lg:px-14 lg:py-8">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Volver</span>
            </button>

            {/* Discreet Supabase DB status badge */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0F172A]/90 px-2.5 py-1 text-[11px] font-medium text-[#94A3B8]">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  dbStatus === 'connected' && 'bg-[#10B981]',
                  dbStatus === 'checking' && 'animate-pulse bg-[#F59E0B]',
                  dbStatus === 'offline' && 'bg-[#64748B]',
                )}
                aria-hidden="true"
              />
              <span>
                {dbStatus === 'connected'
                  ? 'Supabase conectado'
                  : dbStatus === 'checking'
                    ? 'Comprobando BD...'
                    : 'Modo sin conexión'}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5 lg:hidden">
            <BrandMark size={34} />
            <span className="text-lg font-bold tracking-tight text-[#F8FAFC]">
              Fut<span className="text-[#10B981]">Stats</span>
            </span>
          </div>

          <h2 className="mt-6 text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC] sm:text-[28px]">
            {mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta gratis'}
          </h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            {mode === 'login'
              ? 'Vuelve a tus partidos, equipos y control de pagos.'
              : 'Empieza a organizar tus pachangas en menos de un minuto.'}
          </p>

          {/* Animated Tabs */}
          <div
            role="tablist"
            aria-label="Modo de autenticación"
            className="mt-6 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#0F172A] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={cn(
                'relative min-h-[40px] cursor-pointer rounded-lg text-sm font-semibold transition-colors',
                mode === 'login'
                  ? 'text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]',
              )}
            >
              {mode === 'login' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg border border-white/[0.08] bg-[#1E293B]"
                />
              )}
              <span className="relative z-10">Entrar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={cn(
                'relative min-h-[40px] cursor-pointer rounded-lg text-sm font-semibold transition-colors',
                mode === 'register'
                  ? 'text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]',
              )}
            >
              {mode === 'register' && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg border border-white/[0.08] bg-[#1E293B]"
                />
              )}
              <span className="relative z-10">Crear cuenta</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]"
                >
                  Nombre
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) {
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'auth-name-error' : undefined}
                  placeholder="Alejandro Ruiz"
                  className={cn(
                    'min-h-[46px] w-full rounded-xl border bg-[#0F172A] px-3.5 text-sm text-[#F8FAFC] placeholder-[#8E9EB5] transition-colors outline-none focus:border-[#10B981] focus-visible:ring-2 focus-visible:ring-[#10B981]/35',
                    errors.name ? 'border-[#F87171]/70' : 'border-white/[0.12]',
                  )}
                />
                {errors.name && (
                  <p id="auth-name-error" className="mt-1.5 text-xs text-[#F87171]">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]"
              >
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
                placeholder="tu@correo.com"
                className={cn(
                  'min-h-[46px] w-full rounded-xl border bg-[#0F172A] px-3.5 text-sm text-[#F8FAFC] placeholder-[#8E9EB5] transition-colors outline-none focus:border-[#10B981] focus-visible:ring-2 focus-visible:ring-[#10B981]/35',
                  errors.email ? 'border-[#F87171]/70' : 'border-white/[0.12]',
                )}
              />
              {errors.email && (
                <p id="auth-email-error" className="mt-1.5 text-xs text-[#F87171]">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]"
              >
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'auth-password-error' : undefined}
                placeholder="••••••••"
                className={cn(
                  'min-h-[46px] w-full rounded-xl border bg-[#0F172A] px-3.5 text-sm text-[#F8FAFC] placeholder-[#8E9EB5] transition-colors outline-none focus:border-[#10B981] focus-visible:ring-2 focus-visible:ring-[#10B981]/35',
                  errors.password ? 'border-[#F87171]/70' : 'border-white/[0.12]',
                )}
              />
              {errors.password && (
                <p id="auth-password-error" className="mt-1.5 text-xs text-[#F87171]">
                  {errors.password}
                </p>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]"
              >
                {formError}
              </div>
            )}

            {infoNotice && (
              <div
                role="status"
                className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-2.5 text-xs text-[#6EE7B7]"
              >
                {infoNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || magicSending}
              className="mt-2 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[15px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              <span>
                {mode === 'login' ? 'Entrar a FutStats' : 'Crear cuenta gratis'}
              </span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#94A3B8]">acceso rápido</span>
            <span className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleMagicLink}
              disabled={submitting || magicSending}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/[0.12] bg-[#0F172A] px-4 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-white/25 hover:bg-[#1E293B] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {magicSending ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Mail size={16} className="text-[#34D399]" aria-hidden="true" />
              )}
              <span>Entrar con Magic Link</span>
            </button>

            <button
              type="button"
              onClick={handleEnterDemo}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-4 text-sm font-semibold text-[#34D399] transition-colors hover:border-[#10B981]/55 hover:bg-[#10B981]/18 active:scale-[0.98]"
            >
              <Play size={15} className="fill-current" aria-hidden="true" />
              <span>Probar ahora en modo Demo</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
