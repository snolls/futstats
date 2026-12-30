import { useState } from 'react';
import { toast } from 'sonner';
import { UserPlus } from '@phosphor-icons/react';
import { BottomDrawer } from '@/components/BottomDrawer';
import { cn } from '@/lib/cn';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { Position, RoleSlot } from '@/types/futstats';

const POSITIONS: Position[] = ['POR', 'DEF', 'MED', 'DEL'];
const LEVELS: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export interface AddGuestDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matchId: string;
}

export function AddGuestDrawer({ open, onOpenChange, matchId }: AddGuestDrawerProps) {
  const { addGuest } = useFutstatsStore();
  const [guestName, setGuestName] = useState('');
  const [roleSlot, setRoleSlot] = useState<RoleSlot>('FIELD');
  const [guestPosition, setGuestPosition] = useState<Position>('MED');
  const [skillLevel, setSkillLevel] = useState<1 | 2 | 3 | 4 | 5>(3);

  const handleRoleChange = (next: RoleSlot) => {
    setRoleSlot(next);
    if (next === 'GK') {
      setGuestPosition('POR');
    } else if (guestPosition === 'POR') {
      setGuestPosition('MED');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) {
      toast.error('Indica el nombre del invitado');
      return;
    }

    const ok = addGuest({
      matchId,
      guestName: trimmed,
      roleSlot,
      guestPosition,
      guestSkillLevel: skillLevel,
    });

    if (ok) {
      toast.success(`${trimmed} añadido a la convocatoria`);
      setGuestName('');
      setRoleSlot('FIELD');
      setGuestPosition('MED');
      setSkillLevel(3);
      onOpenChange(false);
    } else {
      toast.error('Solo el organizador puede añadir invitados');
    }
  };

  return (
    <BottomDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Añadir invitado"
      description="Plaza manual sin cuenta. Se recalcula la cuota automáticamente."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="guest-name"
            className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
          >
            Nombre
          </label>
          <input
            id="guest-name"
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Ej. Roberto (amigo de Pablo)"
            autoComplete="off"
            className="touch-target w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Cupo
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'FIELD', label: 'Jugador de campo' },
                { id: 'GK', label: 'Portero (POR)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRoleChange(opt.id)}
                className={cn(
                  'touch-target rounded-[2px] border px-3 text-[13px] font-medium transition-colors active:scale-[0.97]',
                  roleSlot === opt.id
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                    : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Posición
          </span>
          <div className="grid grid-cols-4 gap-2">
            {POSITIONS.map((pos) => {
              const disabled = roleSlot === 'GK' ? pos !== 'POR' : pos === 'POR';
              return (
                <button
                  key={pos}
                  type="button"
                  disabled={disabled}
                  onClick={() => setGuestPosition(pos)}
                  className={cn(
                    'touch-target font-mono-num rounded-[2px] border text-[12px] font-medium transition-colors active:scale-[0.97]',
                    guestPosition === pos
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                      : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                    disabled && 'cursor-not-allowed opacity-35',
                  )}
                >
                  {pos}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Nivel estimado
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

        <button
          type="submit"
          className="touch-target flex w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 text-[14px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          <UserPlus size={16} />
          Incorporar invitado
        </button>
      </form>
    </BottomDrawer>
  );
}
