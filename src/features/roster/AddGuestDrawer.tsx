import { useState } from 'react';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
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
            className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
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
            className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
            Cupo
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'FIELD', label: 'Jugador de campo' },
                { id: 'GK', label: 'Portero (POR)' },
              ] as const
            ).map((opt) => {
              const active = roleSlot === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRoleChange(opt.id)}
                  className={cn(
                    'min-h-[44px] rounded-xl border px-3 text-[13px] font-semibold transition-colors active:scale-[0.97]',
                    active
                      ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                      : 'border-white/12 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
            Posición
          </span>
          <div className="grid grid-cols-4 gap-2">
            {POSITIONS.map((pos) => {
              const disabled = roleSlot === 'GK' ? pos !== 'POR' : pos === 'POR';
              const active = guestPosition === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  disabled={disabled}
                  onClick={() => setGuestPosition(pos)}
                  className={cn(
                    'font-display-num min-h-[44px] rounded-xl border text-[15px] font-bold transition-colors active:scale-[0.97]',
                    active
                      ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                      : 'border-white/12 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                    disabled && 'cursor-not-allowed opacity-30',
                  )}
                >
                  {pos}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
            Nivel estimado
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
                      : 'border-white/12 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                  )}
                >
                  {lvl}/5
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.98]"
        >
          <UserPlus size={17} strokeWidth={2.3} aria-hidden="true" />
          Incorporar invitado
        </button>
      </form>
    </BottomDrawer>
  );
}
