import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { LogOut, RotateCcw, Save } from 'lucide-react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PositionBadge } from '@/components/PositionBadge';
import { SkillStars } from '@/components/SkillStars';
import { DEMO_PLAYER_USER_ID, ORGANIZER_USER_ID } from '@/data/mockData';
import { calculateReliability, getReliabilityLabel } from '@/domain/reliability';
import { cn } from '@/lib/cn';
import { POSITION_LABELS } from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { Position } from '@/types/futstats';

const POSITIONS: Position[] = ['POR', 'DEF', 'MED', 'DEL'];
const LEVELS: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export interface ProfileViewProps {
  onLogout?: () => void;
}

export function ProfileView({ onLogout }: ProfileViewProps) {
  const { activeUser, updateProfile, switchActiveUser, resetDemoData } = useFutstatsStore();

  const [fullName, setFullName] = useState(activeUser.fullName);
  const [primaryPosition, setPrimaryPosition] = useState<Position>(activeUser.primaryPosition);
  const [skillLevel, setSkillLevel] = useState<1 | 2 | 3 | 4 | 5>(activeUser.skillLevel);
  const [phoneBizum, setPhoneBizum] = useState(activeUser.phoneBizum ?? '');

  useEffect(() => {
    setFullName(activeUser.fullName);
    setPrimaryPosition(activeUser.primaryPosition);
    setSkillLevel(activeUser.skillLevel);
    setPhoneBizum(activeUser.phoneBizum ?? '');
  }, [activeUser]);

  const reliability = calculateReliability(activeUser.attendedCount, activeUser.noshowCount);
  const reliabilityLabel = getReliabilityLabel(reliability);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('El nombre no puede estar vacío');
      return;
    }
    updateProfile({
      fullName: fullName.trim(),
      primaryPosition,
      skillLevel,
      phoneBizum: phoneBizum.trim() || null,
    });
    toast.success('Perfil actualizado');
  };

  const handleReset = () => {
    resetDemoData();
    toast.success('Datos de demostración restaurados');
  };

  return (
    <div className="px-4 py-5 pb-24 lg:px-8 lg:py-6 lg:pb-10">
      <div className="max-w-2xl space-y-6">
        {/* Profile Header Card */}
        <header className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#1E293B] p-5">
          <PlayerAvatar
            id={activeUser.id}
            name={activeUser.fullName}
            size="lg"
            isSelf
            className="h-14 w-14 text-[22px]"
          />
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D399]">
              {activeUser.role === 'organizer' ? 'Organizador' : 'Jugador'}
            </span>
            <h1 className="mt-1.5 truncate text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-[#F8FAFC] lg:text-[28px]">
              {activeUser.fullName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <PositionBadge position={activeUser.primaryPosition} size="sm" />
              <SkillStars level={activeUser.skillLevel} showValue size="sm" />
            </div>
          </div>
        </header>

        {/* Reliability KPIs */}
        <section className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Fiabilidad
            </div>
            <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#F8FAFC]">
              {reliability}%
            </div>
            <div className="mt-1 text-[11px] font-medium text-[#94A3B8]">{reliabilityLabel}</div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Asistencias
            </div>
            <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#34D399]">
              {activeUser.attendedCount}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              No-shows
            </div>
            <div
              className={cn(
                'font-display-num mt-1 text-[30px] leading-none font-bold',
                activeUser.noshowCount > 0 ? 'text-[#F87171]' : 'text-[#94A3B8]',
              )}
            >
              {activeUser.noshowCount}
            </div>
          </div>
        </section>

        {/* Editable profile form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#1E293B] p-5"
        >
          <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#F8FAFC]">
            Ficha técnica
          </h2>

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
            >
              Nombre completo
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
              Posición principal
            </span>
            <div className="grid grid-cols-4 gap-2">
              {POSITIONS.map((pos) => {
                const active = primaryPosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPrimaryPosition(pos)}
                    className={cn(
                      'flex min-h-[50px] flex-col items-center justify-center rounded-xl border py-1.5 transition-colors active:scale-[0.97]',
                      active
                        ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                        : 'border-white/10 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                    )}
                  >
                    <span className="font-display-num text-[15px] leading-none font-bold">
                      {pos}
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 text-[10px] font-medium',
                        active ? 'text-[#022C22]/80' : 'text-[#94A3B8]',
                      )}
                    >
                      {POSITION_LABELS[pos]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
              Nivel autoevaluado
            </span>
            <div className="grid grid-cols-5 gap-2">
              {LEVELS.map((lvl) => {
                const active = skillLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    className={cn(
                      'font-display-num min-h-[44px] rounded-xl border text-[16px] font-bold transition-colors active:scale-[0.97]',
                      active
                        ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                        : 'border-white/10 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                    )}
                  >
                    {lvl}/5
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bizum"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
            >
              Teléfono Bizum
            </label>
            <input
              id="profile-bizum"
              type="tel"
              value={phoneBizum}
              onChange={(e) => setPhoneBizum(e.target.value)}
              placeholder="612 345 678"
              className="font-display-num min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[17px] tracking-wide text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.98]"
          >
            <Save size={16} strokeWidth={2.3} aria-hidden="true" />
            Guardar cambios
          </button>
        </form>

        {/* Demo mode controls */}
        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#1E293B] p-5">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#F8FAFC]">
              Entorno de demostración
            </h2>
            <p className="mt-1 text-[13px] text-[#94A3B8]">
              Cambia el rol activo para probar la vista de organizador o la vista de jugador.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                switchActiveUser(ORGANIZER_USER_ID);
                toast.info('Rol activo: Organizador');
              }}
              className={cn(
                'flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-2.5 text-left transition-colors active:scale-[0.98]',
                activeUser.id === ORGANIZER_USER_ID
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#F8FAFC]'
                  : 'border-white/10 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
              )}
            >
              <span className="text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                Organizador
              </span>
              <span className="text-[14px] font-semibold">Alejandro Morales</span>
            </button>

            <button
              type="button"
              onClick={() => {
                switchActiveUser(DEMO_PLAYER_USER_ID);
                toast.info('Rol activo: Jugador');
              }}
              className={cn(
                'flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-2.5 text-left transition-colors active:scale-[0.98]',
                activeUser.id === DEMO_PLAYER_USER_ID
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#F8FAFC]'
                  : 'border-white/10 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
              )}
            >
              <span className="text-[10px] font-bold tracking-wider text-[#38BDF8] uppercase">
                Jugador
              </span>
              <span className="text-[14px] font-semibold">Diego Navas</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/12 bg-[#0F172A] px-4 text-[13px] font-semibold text-[#F8FAFC] transition-colors hover:border-white/25 active:scale-[0.98]"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reiniciar datos demo
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-4 text-[13px] font-semibold text-[#F87171] transition-colors hover:bg-red-500/20 active:scale-[0.98]"
              >
                <LogOut size={15} aria-hidden="true" />
                Cerrar sesión
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
