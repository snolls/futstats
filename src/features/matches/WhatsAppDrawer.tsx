import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Copy } from 'lucide-react';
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
        <pre className="max-h-[50dvh] overflow-auto rounded-xl border border-white/10 bg-[#0F172A] p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-[#CBD5E1] select-all">
          {summary}
        </pre>

        <button
          type="button"
          onClick={handleCopy}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.98]"
        >
          {copied ? (
            <Check size={17} strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Copy size={17} strokeWidth={2.2} aria-hidden="true" />
          )}
          {copied ? 'Copiado al portapapeles' : 'Copiar convocatoria para WhatsApp'}
        </button>
      </div>
    </BottomDrawer>
  );
}
