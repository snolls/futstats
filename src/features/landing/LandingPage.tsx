import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { PaymentPill } from '@/components/PaymentPill';
import { PitchSvg } from '@/components/PitchSvg';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PositionBadge } from '@/components/PositionBadge';
import { SkillStars } from '@/components/SkillStars';
import type { PaymentStatus, Position } from '@/types/futstats';

export interface LandingPageProps {
  onStartCreate: () => void;
  onGoLogin: () => void;
  onEnterDemo: () => void;
}

interface PreviewPlayer {
  id: string;
  name: string;
  position: Position;
  level: number;
  payment: PaymentStatus;
}

const PREVIEW_PLAYERS: PreviewPlayer[] = [
  { id: 'p-1', name: 'Carlos Ruiz', position: 'MED', level: 4, payment: 'paid' },
  { id: 'p-2', name: 'Diego Navarro', position: 'DEL', level: 5, payment: 'notified' },
  { id: 'p-3', name: 'Mateo Serrano', position: 'POR', level: 4, payment: 'pending' },
];

const PITCH_MARKERS: { x: string; y: string; label: string; team: 'A' | 'B' }[] = [
  { x: '16%', y: '50%', label: 'POR', team: 'A' },
  { x: '34%', y: '28%', label: 'DEF', team: 'A' },
  { x: '40%', y: '68%', label: 'MED', team: 'A' },
  { x: '84%', y: '50%', label: 'POR', team: 'B' },
  { x: '66%', y: '32%', label: 'DEL', team: 'B' },
  { x: '60%', y: '70%', label: 'MED', team: 'B' },
];

function BrandLogo() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <BrandMark size={34} />
      <span className="text-[19px] font-bold tracking-tight text-[#F8FAFC]">
        Fut<span className="text-[#10B981]">Stats</span>
      </span>
    </div>
  );
}

export function LandingPage({ onStartCreate, onGoLogin, onEnterDemo }: LandingPageProps) {
  return (
    <div className="min-h-[100dvh] bg-[#0B1120] text-[#F8FAFC]">
      {/* Header + Hero with atmospheric stadium backdrop */}
      <div className="relative isolate overflow-hidden">
        <img
          src="/hero-stadium.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full scale-[1.12] object-cover object-[center_20%] opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0B1120] via-[#0B1120]/90 to-[#0B1120]/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#0B1120] via-transparent to-[#0B1120]/70"
        />

        {/* Navbar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0F172A]/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <BrandLogo />
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onGoLogin}
                className="min-h-[40px] cursor-pointer rounded-xl px-3 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-white/[0.06] hover:text-[#F8FAFC] active:scale-[0.98]"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={onStartCreate}
                className="min-h-[40px] cursor-pointer rounded-xl bg-[#10B981] px-4 text-sm font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
              >
                Empezar gratis
              </button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="lg:col-span-6">
            <h1 className="text-balance text-[36px] leading-[1.06] font-bold tracking-[-0.025em] text-[#F8FAFC] sm:text-[48px] lg:text-[54px]">
              Organiza tus pachangas sin el caos de WhatsApp
            </h1>

            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#94A3B8]">
              Gestiona partidos de F5, F7 y F11 con cupos automáticos, equipos equilibrados por
              posición y nivel, y control claro de Bizum en un solo lugar.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStartCreate}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 text-[15px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
              >
                <span>Crear mi primer partido</span>
                <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onEnterDemo}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.16] bg-[#0B1120]/50 px-6 text-[15px] font-medium text-[#F8FAFC] backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/[0.08] active:scale-[0.98]"
              >
                Ver demo interactiva
              </button>
            </div>

            <p className="mt-4 text-xs font-medium text-[#8E9EB5]">
              100% gratis · Sin comisiones ni pasarela de pagos
            </p>
          </div>

          {/* Match Card Mockup */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1E293B] shadow-[0_24px_60px_-16px_rgba(2,6,23,0.85)]"
            >
              {/* Top summary */}
              <div className="border-b border-white/[0.08] bg-[#0F172A]/70 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[#10B981]/35 bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
                        F7
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
                        <Check size={11} className="text-[#34D399]" aria-hidden="true" />
                        Convocatoria cerrada
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-xl">
                      Jueves <span className="tabular-nums">20:30</span> — Campo 3
                    </h2>
                    <p className="text-xs text-[#94A3B8]">Polideportivo Norte · Césped artificial</p>
                  </div>

                  <div className="text-right">
                    <span className="block text-[11px] font-medium tracking-wider text-[#94A3B8] uppercase">
                      Cuota
                    </span>
                    <span className="font-display-num text-[32px] leading-none font-bold text-[#F8FAFC]">
                      7,00 €
                    </span>
                  </div>
                </div>

                {/* Quota bar */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#94A3B8]">Cupo confirmado</span>
                    <span className="font-display-num tabular-nums text-sm font-bold text-[#34D399]">14/14</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1120]">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-[#10B981] to-[#22C55E]" />
                  </div>
                </div>
              </div>

              {/* Mini pitch tactical preview */}
              <div className="relative h-36 w-full overflow-hidden border-b border-white/[0.08] sm:h-40">
                <PitchSvg variant="tactical" className="h-full w-full" />
                <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2 text-[11px] font-semibold">
                  <span className="tabular-nums rounded bg-[#0B1120]/80 px-2 py-0.5 text-[#34D399] ring-1 ring-[#10B981]/35">
                    Equipo A · 3,9
                  </span>
                  <span className="text-white/40">vs</span>
                  <span className="tabular-nums rounded bg-[#0B1120]/80 px-2 py-0.5 text-[#38BDF8] ring-1 ring-[#38BDF8]/35">
                    Equipo B · 3,9
                  </span>
                </div>
                {PITCH_MARKERS.map((marker) => (
                  <span
                    key={`${marker.team}-${marker.label}-${marker.x}`}
                    style={{ left: marker.x, top: marker.y }}
                    className={`font-display-num absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[11px] font-bold ${
                      marker.team === 'A'
                        ? 'border-[#34D399] bg-[#0B1120]/90 text-[#34D399]'
                        : 'border-[#38BDF8] bg-[#0B1120]/90 text-[#38BDF8]'
                    }`}
                  >
                    {marker.label}
                  </span>
                ))}
              </div>

              {/* Players preview */}
              <div className="divide-y divide-white/[0.06] px-4 py-1 sm:px-5">
                {PREVIEW_PLAYERS.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <PlayerAvatar id={player.id} name={player.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                            {player.name}
                          </span>
                          <PositionBadge position={player.position} size="sm" />
                        </div>
                        <div className="mt-0.5">
                          <SkillStars level={player.level} size="sm" />
                        </div>
                      </div>
                    </div>
                    <PaymentPill status={player.payment} size="sm" />
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>
      </div>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Asymmetric editorial value strip */}
        <section className="py-12 lg:py-16">
          <div className="grid grid-cols-1 divide-y divide-white/[0.08] border-y border-white/[0.08] md:grid-cols-12 md:divide-x md:divide-y-0">
            <article className="py-7 md:col-span-4 md:pr-8">
              <div className="font-display-num text-[42px] leading-none font-bold text-[#34D399]">
                14/14
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-tight text-[#F8FAFC]">
                Convocatoria en 1 clic
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Titulares, porteros dedicados y lista de espera automática sin contar mensajes.
              </p>
            </article>

            <article className="py-7 md:col-span-4 md:px-8">
              <div className="font-display-num text-[42px] leading-none font-bold text-[#38BDF8]">
                3,9 <span className="text-[24px] font-semibold text-[#8E9EB5]">vs</span> 3,9
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-tight text-[#F8FAFC]">
                Equipos equilibrados
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Reparto automático por posición y nivel para partidos reñidos de verdad.
              </p>
            </article>

            <article className="py-7 md:col-span-4 md:pl-8">
              <div className="font-display-num text-[42px] leading-none font-bold text-[#FBBF24]">
                0,00 €
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-tight text-[#F8FAFC]">
                Pagos y bajas bajo control
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Cuota exacta por jugador, avisos de Bizum y texto listo para WhatsApp sin comisiones.
              </p>
            </article>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#1E293B] p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC]">
                ¿Listo para tu próximo partido?
              </h2>
              <p className="mt-1.5 text-sm text-[#94A3B8]">
                Crea la convocatoria en menos de un minuto y comparte el enlace por tu grupo.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartCreate}
              className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 text-[15px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
            >
              <span>Crear mi primer partido</span>
              <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
