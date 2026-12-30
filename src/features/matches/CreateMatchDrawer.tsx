import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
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
          <span className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]">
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
                    'flex min-h-[54px] flex-col items-center justify-center rounded-xl border py-2 transition-colors active:scale-[0.97]',
                    active
                      ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                      : 'border-white/12 bg-[#0F172A] text-[#F8FAFC] hover:border-white/25',
                  )}
                >
                  <span className="font-display-num text-[17px] leading-none font-bold">
                    {fmt}
                  </span>
                  <span
                    className={cn(
                      'font-display-num mt-0.5 text-[12px] font-semibold',
                      active ? 'text-[#022C22]/80' : 'text-[#94A3B8]',
                    )}
                  >
                    {p.maxGkSlots}P + {p.maxFieldSlots}C
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[12px] text-[#94A3B8]">
            Cupo automático:{' '}
            <span className="font-display-num text-[14px] font-semibold text-[#CBD5E1]">
              {preset.maxGkSlots}
            </span>{' '}
            porteros ·{' '}
            <span className="font-display-num text-[14px] font-semibold text-[#CBD5E1]">
              {preset.maxFieldSlots}
            </span>{' '}
            campo (
            <span className="font-display-num text-[14px] font-semibold text-[#34D399]">
              {preset.totalSlots}
            </span>{' '}
            total)
          </p>
        </div>

        <div>
          <label
            htmlFor="match-title"
            className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
          >
            Título
          </label>
          <input
            id="match-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Jueves nocturno Retiro"
            className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="match-location"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
            >
              Instalación
            </label>
            <input
              id="match-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Polideportivo Chamartín"
              className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>
          <div>
            <label
              htmlFor="match-pitch"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
            >
              Pista (opcional)
            </label>
            <input
              id="match-pitch"
              type="text"
              value={pitchName}
              onChange={(e) => setPitchName(e.target.value)}
              placeholder="Ej. Pista 2 cubierta"
              className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="match-date"
            className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
          >
            Fecha y hora
          </label>
          <input
            id="match-date"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[14px] text-[#F8FAFC] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="match-cost"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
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
              className="font-display-num min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[18px] font-bold text-[#F8FAFC] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>
          <div>
            <label
              htmlFor="match-bizum"
              className="mb-1.5 block text-[12px] font-semibold text-[#94A3B8]"
            >
              Teléfono Bizum
            </label>
            <input
              id="match-bizum"
              type="tel"
              value={bizumPhone}
              onChange={(e) => setBizumPhone(e.target.value)}
              placeholder="612 345 678"
              className="font-display-num min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0F172A] px-3.5 text-[17px] tracking-wide text-[#F8FAFC] placeholder:text-[#8E9EB5] focus:border-[#10B981] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/35"
            />
          </div>
        </div>

        <button
          type="submit"
          className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.98]"
        >
          <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          Publicar partido
        </button>
      </form>
    </BottomDrawer>
  );
}
