import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Copy } from '@phosphor-icons/react';
import { BottomDrawer } from '@/components/BottomDrawer';
import { formatWhatsAppSummary } from '@/domain/whatsappFormatter';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { Match } from '@/types/futstats';

export interface WhatsAppDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  match: Match;
}

export function WhatsAppDrawer({ open, onOpenChange, match }: WhatsAppDrawerProps) {
  const { getMatchEntries, profilesById } = useFutstatsStore();
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    const entries = getMatchEntries(match.id);
    return formatWhatsAppSummary(match, entries, profilesById);
  }, [getMatchEntries, match, profilesById]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast.success('Convocatoria copiada para WhatsApp');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('No se pudo copiar automáticamente');
    }
  };

  return (
    <BottomDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Parte para WhatsApp"
      description="Texto listo para pegar en el grupo del partido."
    >
      <div className="space-y-4">
        <pre className="font-mono-num max-h-[50dvh] overflow-auto whitespace-pre-wrap border border-[rgba(20,20,18,0.14)] bg-[var(--bg-surface)] p-4 text-[12px] leading-relaxed text-[var(--ink-primary)] select-all">
          {summary}
        </pre>

        <button
          type="button"
          onClick={handleCopy}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 text-[14px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
          {copied ? 'Copiado al portapapeles' : 'Copiar convocatoria para WhatsApp'}
        </button>
      </div>
    </BottomDrawer>
  );
}
