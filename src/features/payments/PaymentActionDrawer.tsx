import { toast } from 'sonner';
import { Check, PaperPlaneTilt } from '@phosphor-icons/react';
import { BottomDrawer } from '@/components/BottomDrawer';
import { PaymentStamp } from '@/components/PaymentStamp';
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
          : `${entry.roleSlot === 'GK' ? 'Portero' : 'Jugador de campo'}`
      }
    >
      <div className="space-y-6">
        {/* Summary strip */}
        <div className="flex items-center justify-between border border-[rgba(20,20,18,0.12)] bg-[var(--bg-surface)] px-4 py-3">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Cuota asignada
            </div>
            <div className="font-mono-num mt-0.5 text-[24px] font-medium leading-none text-[var(--ink-primary)]">
              {isWaitlist || entry.paymentStatus === 'exempt' ? '0,00 €' : formatEur(entry.amountDue)}
            </div>
          </div>
          <PaymentStamp status={entry.paymentStatus} />
        </div>

        {isWaitlist ? (
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Este jugador está en lista de espera. No tiene cuota asignada ni acciones de pago hasta entrar en convocatoria.
          </p>
        ) : isMatchOrganizer ? (
          <>
            {/* Payment status controls */}
            <div>
              <h4 className="mb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                Estado del pago
              </h4>
              <div className="divide-y divide-[rgba(20,20,18,0.12)] border border-[rgba(20,20,18,0.12)]">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = entry.paymentStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetPayment(opt.value)}
                      className={cn(
                        'touch-target flex w-full items-center justify-between px-4 py-3 text-left transition-colors active:scale-[0.99]',
                        active ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-paper)] hover:bg-[var(--bg-surface)]/60',
                      )}
                    >
                      <div>
                        <div className="text-[14px] font-medium text-[var(--ink-primary)]">
                          {opt.label}
                        </div>
                        <div className="text-[12px] text-[var(--ink-secondary)]">{opt.hint}</div>
                      </div>
                      {active && <Check size={18} weight="bold" className="text-[var(--ink-primary)]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Attendance status controls */}
            <div>
              <h4 className="mb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                Asistencia
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {ATTENDANCE_OPTIONS.map((opt) => {
                  const active = entry.attendanceStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetAttendance(opt.value)}
                      className={cn(
                        'touch-target flex flex-col items-start justify-center rounded-[2px] border px-3 py-2.5 text-left transition-colors active:scale-[0.97]',
                        active
                          ? opt.value === 'no_show'
                            ? 'border-[var(--accent-vermilion)] bg-[var(--accent-vermilion-soft)] text-[var(--accent-vermilion)]'
                            : 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                          : 'border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]',
                      )}
                    >
                      <span className="text-[13px] font-medium">{opt.label}</span>
                      <span
                        className={cn(
                          'mt-0.5 text-[11px]',
                          active
                            ? opt.value === 'no_show'
                              ? 'text-[var(--accent-vermilion)]/85'
                              : 'text-[var(--bg-paper)]/75'
                            : 'text-[var(--ink-secondary)]',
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
            <div className="border-t border-[rgba(20,20,18,0.12)] pt-3 text-[13px] text-[var(--ink-secondary)]">
              Bizum del organizador:{' '}
              <span className="font-mono-num font-medium text-[var(--ink-primary)]">
                {matchBizumPhone}
              </span>
            </div>

            {isOwnEntry && entry.paymentStatus === 'pending' ? (
              <button
                type="button"
                onClick={handleNotifyBizum}
                className="touch-target flex w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 text-[14px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.98]"
              >
                <PaperPlaneTilt size={16} />
                Avisar Bizum enviado
              </button>
            ) : (
              <p className="text-[13px] text-[var(--ink-secondary)]">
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
