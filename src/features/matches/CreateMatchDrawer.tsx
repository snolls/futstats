import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus } from '@phosphor-icons/react';
import { BottomDrawer } from '@/components/BottomDrawer';
import { cn } from '@/lib/cn';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import { FORMAT_PRESETS, type Match, type MatchFormat } from '@/types/futstats';

const FORMAT_LIST: MatchFormat[] = ['F5', 'F7', 'F11'];

function getDefaultDateTimeLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(20, 30, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface CreateMatchDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (match: Match) => void;
}

export function CreateMatchDrawer({ open, onOpenChange, onCreated }: CreateMatchDrawerProps) {
  const { createMatch, activeUser } = useFutstatsStore();

  const [format, setFormat] = useState<MatchFormat>('F7');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [pitchName, setPitchName] = useState('');
  const [scheduledAt, setScheduledAt] = useState(getDefaultDateTimeLocal);
  const [totalPitchCost, setTotalPitchCost] = useState('70');
  const [bizumPhone, setBizumPhone] = useState(activeUser.phoneBizum ?? '612 345 678');

  useEffect(() => {
    if (open) {
      setBizumPhone(activeUser.phoneBizum ?? '612 345 678');
    }
  }, [open, activeUser.id, activeUser.phoneBizum]);

  const preset = FORMAT_PRESETS[format];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) {
      toast.error('Completa título y ubicación');
      return;
    }

    const parsedCost = Number(totalPitchCost.replace(',', '.'));
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      toast.error('Coste de pista no válido');
      return;
    }

    const d = new Date(scheduledAt);
    if (Number.isNaN(d.getTime())) {
      toast.error('Fecha no válida');
      return;
    }

    const isoDate = d.toISOString();
    const created = createMatch({
      format,
      title: title.trim(),
      location: location.trim(),
      pitchName: pitchName.trim() || undefined,
      scheduledAt: isoDate,
      totalPitchCost: parsedCost,
      bizumPhone: bizumPhone.trim() || '—',
      maxGkSlots: preset.maxGkSlots,
      maxFieldSlots: preset.maxFieldSlots,
    });

    toast.success(`Partido creado: ${created.title}`);
    setTitle('');
    setLocation('');
    setPitchName('');
    setScheduledAt(getDefaultDateTimeLocal());
    onOpenChange(false);
    onCreated?.(created);
  };

  return (
    <BottomDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Nuevo partido"
      description="Configura el formato, horario y cuota de la pista."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Formato
          </span>
          <div className="grid grid-cols-3 gap-2">
            {FORMAT_LIST.map((fmt) => {
              const p = FORMAT_PRESETS[fmt];
              const active = format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => {
                    setFormat(fmt);
                    setTotalPitchCost(fmt === 'F5' ? '50' : fmt === 'F7' ? '70' : '110');
                  }}
                  className={cn(
                    'touch-target flex flex-col items-center justify-center rounded-[2px] border py-2 transition-colors active:scale-[0.97]',
                    active
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                      : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="font-mono-num text-[13px] font-medium">{fmt}</span>
                  <span
                    className={cn(
                      'font-mono-num text-[10px]',
                      active ? 'text-[var(--bg-paper)]/75' : 'text-[var(--ink-secondary)]',
                    )}
                  >
                    {p.maxGkSlots}P + {p.maxFieldSlots}C
                  </span>
                </button>
              );
            })}
          </div>
          <p className="font-mono-num mt-1.5 text-[11px] text-[var(--ink-secondary)]">
            Cupo automático: {preset.maxGkSlots} porteros · {preset.maxFieldSlots} campo ({preset.totalSlots} total)
          </p>
        </div>

        <div>
          <label
            htmlFor="match-title"
            className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
          >
            Título
          </label>
          <input
            id="match-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Jueves nocturno Retiro"
            className="touch-target w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="match-location"
              className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
            >
              Instalación
            </label>
            <input
              id="match-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Polideportivo Chamartín"
              className="touch-target w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="match-pitch"
              className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
            >
              Pista (opcional)
            </label>
            <input
              id="match-pitch"
              type="text"
              value={pitchName}
              onChange={(e) => setPitchName(e.target.value)}
              placeholder="Ej. Pista 2 cubierta"
              className="touch-target w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="match-date"
            className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
          >
            Fecha y hora
          </label>
          <input
            id="match-date"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="touch-target font-mono-num w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="match-cost"
              className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
            >
              Coste total (€)
            </label>
            <input
              id="match-cost"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={totalPitchCost}
              onChange={(e) => setTotalPitchCost(e.target.value)}
              className="touch-target font-mono-num w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="match-bizum"
              className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
            >
              Teléfono Bizum
            </label>
            <input
              id="match-bizum"
              type="tel"
              value={bizumPhone}
              onChange={(e) => setBizumPhone(e.target.value)}
              placeholder="612 345 678"
              className="touch-target font-mono-num w-full rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-3 text-[14px] text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="touch-target mt-2 flex w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 text-[14px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          <Plus size={16} weight="bold" />
          Publicar partido
        </button>
      </form>
    </BottomDrawer>
  );
}
