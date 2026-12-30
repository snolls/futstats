import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowCounterClockwise, FloppyDisk } from '@phosphor-icons/react';
import { DEMO_PLAYER_USER_ID, ORGANIZER_USER_ID } from '@/data/mockData';
import { calculateReliability, getReliabilityLabel } from '@/domain/reliability';
import { cn } from '@/lib/cn';
import { POSITION_LABELS } from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { Position } from '@/types/futstats';

const POSITIONS: Position[] = ['POR', 'DEF', 'MED', 'DEL'];
const LEVELS: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export function ProfileView() {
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
    <div className="px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-12">
      <header className="border-b border-[rgba(20,20,18,0.12)] pb-5">
        <div className="font-mono-num text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
          {activeUser.role === 'organizer' ? 'Organizador' : 'Jugador'}
        </div>
        <h1 className="font-editorial mt-2 text-[32px] leading-[1.08] font-medium text-[var(--ink-primary)] lg:text-[40px]">
          {activeUser.fullName}
        </h1>
      </header>

      {/* Reliability editorial strip */}
      <section className="grid grid-cols-3 gap-4 border-b border-[rgba(20,20,18,0.12)] py-5">
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Fiabilidad
          </div>
          <div className="font-mono-num mt-1 text-[28px] font-medium leading-none text-[var(--ink-primary)]">
            {reliability}%
          </div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">{reliabilityLabel}</div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Asistencias
          </div>
          <div className="font-mono-num mt-1 text-[28px] font-medium leading-none text-[var(--stamp-paid-text)]">
            {activeUser.attendedCount}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            No-shows
          </div>
          <div
            className={cn(
              'font-mono-num mt-1 text-[28px] font-medium leading-none',
              activeUser.noshowCount > 0
                ? 'text-[var(--accent-vermilion)]'
                : 'text-[var(--ink-secondary)]',
            )}
          >
            {activeUser.noshowCount}
          </div>
        </div>
      </section>

      {/* Editable profile form */}
      <form
        onSubmit={handleSave}
        className="max-w-lg space-y-5 border-b border-[rgba(20,20,18,0.12)] py-6"
      >
        <h2 className="font-editorial text-[22px] font-medium text-[var(--ink-primary)]">
          Ficha técnica
        </h2>

        <div>
          <label
            htmlFor="profile-name"
            className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
          >
            Nombre completo
          </label>
          <input
            id="profile-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="touch-target w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Posición principal
          </span>
          <div className="grid grid-cols-4 gap-2">
            {POSITIONS.map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPrimaryPosition(pos)}
                className={cn(
                  'touch-target flex flex-col items-center justify-center rounded-[2px] border py-1.5 transition-colors active:scale-[0.97]',
                  primaryPosition === pos
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                    : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                )}
              >
                <span className="font-mono-num text-[12px] font-medium">{pos}</span>
                <span
                  className={cn(
                    'text-[10px]',
                    primaryPosition === pos
                      ? 'text-[var(--bg-paper)]/75'
                      : 'text-[var(--ink-secondary)]',
                  )}
                >
                  {POSITION_LABELS[pos]}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Nivel autoevaluado
          </span>
          <div className="grid grid-cols-5 gap-2">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSkillLevel(lvl)}
                className={cn(
                  'touch-target font-mono-num rounded-[2px] border text-[13px] font-medium transition-colors active:scale-[0.97]',
                  skillLevel === lvl
                    ? 'border-[var(--accent-vermilion)] bg-[var(--accent-vermilion)] text-[var(--bg-paper)]'
                    : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                )}
              >
                {lvl}/5
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-bizum"
            className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
          >
            Teléfono Bizum
          </label>
          <input
            id="profile-bizum"
            type="tel"
            value={phoneBizum}
            onChange={(e) => setPhoneBizum(e.target.value)}
            placeholder="612 345 678"
            className="touch-target font-mono-num w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-5 text-[13px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          <FloppyDisk size={16} />
          Guardar cambios
        </button>
      </form>

      {/* Demo mode controls */}
      <section className="max-w-lg space-y-4 py-6">
        <h2 className="font-editorial text-[22px] font-medium text-[var(--ink-primary)]">
          Entorno de demostración
        </h2>
        <p className="text-[13px] text-[var(--ink-secondary)]">
          Cambia el rol activo para probar la vista de organizador o la vista de jugador.
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              switchActiveUser(ORGANIZER_USER_ID);
              toast.info('Rol activo: Organizador');
            }}
            className={cn(
              'touch-target flex flex-col items-start justify-center rounded-[2px] border px-4 py-2.5 text-left transition-colors active:scale-[0.98]',
              activeUser.id === ORGANIZER_USER_ID
                ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
            )}
          >
            <span className="font-mono-num text-[10px] uppercase tracking-[0.06em] opacity-75">
              Organizador
            </span>
            <span className="text-[14px] font-medium">Alejandro Morales</span>
          </button>

          <button
            type="button"
            onClick={() => {
              switchActiveUser(DEMO_PLAYER_USER_ID);
              toast.info('Rol activo: Jugador');
            }}
            className={cn(
              'touch-target flex flex-col items-start justify-center rounded-[2px] border px-4 py-2.5 text-left transition-colors active:scale-[0.98]',
              activeUser.id === DEMO_PLAYER_USER_ID
                ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
            )}
          >
            <span className="font-mono-num text-[10px] uppercase tracking-[0.06em] opacity-75">
              Jugador
            </span>
            <span className="text-[14px] font-medium">Diego Navas</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[rgba(20,20,18,0.20)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] active:scale-[0.98]"
        >
          <ArrowCounterClockwise size={16} />
          Reiniciar datos demo
        </button>
      </section>
    </div>
  );
}
