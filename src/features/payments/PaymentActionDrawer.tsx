import { toast } from 'sonner';
import { Check, Send } from 'lucide-react';
import { BottomDrawer } from '@/components/BottomDrawer';
import { PaymentPill } from '@/components/PaymentPill';
import { cn } from '@/lib/cn';
import { ATTENDANCE_STATUS_LABEL, formatEur, getEntryName } from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { AttendanceStatus, MatchPlayer, PaymentStatus } from '@/types/futstats';

const PAYMENT_OPTIONS: { value: PaymentStatus; label: string; hint: string }[] = [
  { value: 'pending', label: 'Pendiente', hint: 'Cuota aún no enviada' },
  { value: 'notified', label: 'Avisado', hint: 'Jugador notificó Bizum' },
  { value: 'paid', label: 'Pagado', hint: 'Confirmado en cuenta' },
  { value: 'exempt', label: 'Exento', hint: 'Se reparte entre el resto' },
];

const ATTENDANCE_OPTIONS: { value: AttendanceStatus; label: string; hint: string }[] = [
  { value: 'pending', label: 'Sin marcar', hint: 'Aún por registrar' },
  { value: 'attended', label: 'Asistió', hint: 'Suma a fiabilidad' },
  { value: 'no_show', label: 'No-show', hint: 'Mantiene cuota y resta fiabilidad' },
  { value: 'excused', label: 'Justificado', hint: 'No penaliza fiabilidad' },
];

export interface PaymentActionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: MatchPlayer | null;
  matchBizumPhone: string;
  isMatchOrganizer: boolean;
}

export function PaymentActionDrawer({
  open,
  onOpenChange,
  entry,
  matchBizumPhone,
  isMatchOrganizer,
}: PaymentActionDrawerProps) {
  const {
    profilesById,
    activeUserId,
    organizerSetPayment,
    organizerSetAttendance,
    notifyBizum,
  } = useFutstatsStore();

  if (!entry) return null;

  const displayName = getEntryName(entry, profilesById);
  const isOwnEntry = entry.playerId === activeUserId;
  const isWaitlist = entry.enrollmentStatus === 'waitlist';

  const handleSetPayment = (status: PaymentStatus) => {
    const ok = organizerSetPayment(entry.id, status);
    if (ok) {
      toast.success(`Pago actualizado para ${displayName}`);
    }
  };

  const handleSetAttendance = (status: AttendanceStatus) => {
    const ok = organizerSetAttendance(entry.id, status);
    if (ok) {
      toast.success(`Asistencia: ${ATTENDANCE_STATUS_LABEL[status]}`);
    }
  };

  const handleNotifyBizum = () => {
    if (isWaitlist) return;
    notifyBizum(entry.matchId);
    toast.success('Bizum avisado al organizador');
    onOpenChange(false);
  };

  return (
    <BottomDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={displayName}
      description={
        entry.isGuest
          ? 'Jugador invitado sin cuenta'
          : entry.roleSlot === 'GK'
            ? 'Portero'
            : 'Jugador de campo'
      }
    >
      <div className="space-y-5">
        {/* Summary strip */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0F172A] px-4 py-3.5">
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Cuota asignada
            </div>
            <div className="font-display-num mt-0.5 text-[28px] leading-none font-bold text-[#F8FAFC]">
              {isWaitlist || entry.paymentStatus === 'exempt' ? '0,00 €' : formatEur(entry.amountDue)}
            </div>
          </div>
          <PaymentPill status={entry.paymentStatus} size="md" />
        </div>

        {isWaitlist ? (
          <p className="rounded-xl border border-white/10 bg-[#0F172A]/60 p-4 text-[13px] text-[#94A3B8]">
            Este jugador está en lista de espera. No tiene cuota asignada ni acciones de pago hasta entrar en convocatoria.
          </p>
        ) : isMatchOrganizer ? (
          <>
            {/* Payment status controls */}
            <div>
              <h4 className="mb-2 text-[12px] font-semibold text-[#94A3B8]">
                Estado del pago
              </h4>
              <div className="space-y-2">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = entry.paymentStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetPayment(opt.value)}
                      className={cn(
                        'flex min-h-[54px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left transition-colors active:scale-[0.99]',
                        active
                          ? 'border-[#10B981]/60 bg-[#10B981]/12'
                          : 'border-white/10 bg-[#0F172A] hover:border-white/20',
                      )}
                    >
                      <div>
                        <div className="text-[14px] font-semibold text-[#F8FAFC]">
                          {opt.label}
                        </div>
                        <div className="text-[12px] text-[#94A3B8]">{opt.hint}</div>
                      </div>
                      {active && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-[#022C22]">
                          <Check size={14} strokeWidth={3} aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Attendance status controls */}
            <div>
              <h4 className="mb-2 text-[12px] font-semibold text-[#94A3B8]">
                Asistencia
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {ATTENDANCE_OPTIONS.map((opt) => {
                  const active = entry.attendanceStatus === opt.value;
                  const isNoShow = opt.value === 'no_show';
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetAttendance(opt.value)}
                      className={cn(
                        'flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.97]',
                        active
                          ? isNoShow
                            ? 'border-red-500/50 bg-red-500/15 text-[#F87171]'
                            : 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                          : 'border-white/10 bg-[#0F172A] text-[#F8FAFC] hover:border-white/20',
                      )}
                    >
                      <span className="text-[13px] font-bold">{opt.label}</span>
                      <span
                        className={cn(
                          'mt-0.5 text-[11px] leading-snug',
                          active
                            ? isNoShow
                              ? 'text-[#F87171]/85'
                              : 'text-[#022C22]/80'
                            : 'text-[#94A3B8]',
                        )}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0F172A] px-4 py-3 text-[13px]">
              <span className="text-[#94A3B8]">Bizum del organizador</span>
              <span className="font-display-num text-[18px] font-bold tracking-wide text-[#F8FAFC]">
                {matchBizumPhone}
              </span>
            </div>

            {isOwnEntry && entry.paymentStatus === 'pending' ? (
              <button
                type="button"
                onClick={handleNotifyBizum}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.98]"
              >
                <Send size={16} strokeWidth={2.3} aria-hidden="true" />
                Avisar Bizum enviado
              </button>
            ) : (
              <p className="text-[13px] text-[#94A3B8]">
                {entry.paymentStatus === 'paid'
                  ? 'Tu pago ya está confirmado.'
                  : entry.paymentStatus === 'notified'
                    ? 'Aviso enviado. Pendiente de confirmación del organizador.'
                    : entry.paymentStatus === 'exempt'
                      ? 'Esta plaza está exenta de cuota.'
                      : 'Solo el organizador puede modificar el pago de otros jugadores.'}
              </p>
            )}
          </div>
        )}
      </div>
    </BottomDrawer>
  );
}
