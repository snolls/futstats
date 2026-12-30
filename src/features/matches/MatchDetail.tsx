import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  LogOut,
  MapPin,
  MessageCircle,
  Shield,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { PaymentPill } from '@/components/PaymentPill';
import { PitchSvg } from '@/components/PitchSvg';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PositionBadge } from '@/components/PositionBadge';
import { SkillStars } from '@/components/SkillStars';
import { TacticalBoard } from '@/components/TacticalBoard';
import { AddGuestDrawer } from '@/features/roster/AddGuestDrawer';
import { PaymentActionDrawer } from '@/features/payments/PaymentActionDrawer';
import { WhatsAppDrawer } from '@/features/matches/WhatsAppDrawer';
import { cn } from '@/lib/cn';
import {
  ATTENDANCE_STATUS_LABEL,
  MATCH_STATUS_LABEL,
  formatEur,
  formatMatchLongDate,
  formatMatchTime,
  getEntryName,
  getEntryPosition,
  getEntrySkill,
} from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { Match, MatchPlayer, Profile, RoleSlot } from '@/types/futstats';

type DetailTab = 'roster' | 'teams' | 'payments';

const TABS: { id: DetailTab; label: string; icon: typeof Users }[] = [
  { id: 'roster', label: 'Convocatoria', icon: Users },
  { id: 'teams', label: 'Equipos', icon: Shield },
  { id: 'payments', label: 'Pagos', icon: Wallet },
];

export interface MatchDetailProps {
  match: Match;
  onBack?: () => void;
}

export function MatchDetail({ match, onBack }: MatchDetailProps) {
  const {
    profilesById,
    activeUserId,
    activeUser,
    getMatchEntries,
    joinMatch,
    leaveMatch,
    balanceMatchTeams,
    swapPlayerTeam,
  } = useFutstatsStore();

  const isMatchOrganizer = match.organizerId === activeUser.id;

  const [tab, setTab] = useState<DetailTab>('roster');
  const [guestOpen, setGuestOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [bizumCopied, setBizumCopied] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<MatchPlayer | null>(null);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const leaveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (leaveTimeoutRef.current !== null) {
        window.clearTimeout(leaveTimeoutRef.current);
      }
    };
  }, []);

  const entries = useMemo(() => getMatchEntries(match.id), [getMatchEntries, match.id]);
  const confirmed = useMemo(
    () => entries.filter((e) => e.enrollmentStatus === 'confirmed'),
    [entries],
  );
  const waitlist = useMemo(
    () => entries.filter((e) => e.enrollmentStatus === 'waitlist'),
    [entries],
  );

  const gks = confirmed.filter((e) => e.roleSlot === 'GK');
  const fieldPlayers = confirmed.filter((e) => e.roleSlot === 'FIELD');

  const myEntry = entries.find(
    (e) =>
      e.playerId === activeUserId &&
      (e.enrollmentStatus === 'confirmed' || e.enrollmentStatus === 'waitlist'),
  );

  const billable = confirmed.filter((e) => e.paymentStatus !== 'exempt');
  const collected = billable
    .filter((e) => e.paymentStatus === 'paid')
    .reduce((acc, e) => acc + e.amountDue, 0);
  const pendingAmount = billable
    .filter((e) => e.paymentStatus === 'pending' || e.paymentStatus === 'notified')
    .reduce((acc, e) => acc + e.amountDue, 0);
  const totalMax = Math.max(1, match.maxGkSlots + match.maxFieldSlots);
  const baseFee =
    billable.length > 0
      ? match.totalPitchCost / billable.length
      : match.totalPitchCost / totalMax;

  const fillPct = Math.min(100, Math.round((confirmed.length / totalMax) * 100));
  const collectedPct =
    match.totalPitchCost > 0
      ? Math.min(100, Math.round((collected / match.totalPitchCost) * 100))
      : 0;
  const isFull = confirmed.length >= totalMax;
  const isCompleted = match.status === 'completed' || match.status === 'cancelled';

  const handleJoin = (roleSlot: RoleSlot) => {
    joinMatch(match.id, roleSlot);
    const currentConfirmed = roleSlot === 'GK' ? gks.length : fieldPlayers.length;
    const maxSlots = roleSlot === 'GK' ? match.maxGkSlots : match.maxFieldSlots;
    if (currentConfirmed < maxSlots) {
      toast.success('Plaza confirmada en la convocatoria');
    } else {
      toast.info('Cupo lleno: añadido a la lista de espera');
    }
  };

  const handleLeave = () => {
    if (!confirmingLeave) {
      setConfirmingLeave(true);
      if (leaveTimeoutRef.current !== null) {
        window.clearTimeout(leaveTimeoutRef.current);
      }
      leaveTimeoutRef.current = window.setTimeout(() => {
        setConfirmingLeave(false);
        leaveTimeoutRef.current = null;
      }, 4000);
      return;
    }
    if (leaveTimeoutRef.current !== null) {
      window.clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setConfirmingLeave(false);
    const res = leaveMatch(match.id);
    if (!res) return;
    if (res.promoted) {
      toast.success(`Baja tramitada. Promocionado desde espera: ${res.promoted.name}`);
    } else {
      toast.success('Baja tramitada correctamente');
    }
  };

  const handleBalance = () => {
    balanceMatchTeams(match.id);
    toast.success('Equipos equilibrados por posición y nivel');
  };

  const handleCopyBizum = async () => {
    try {
      await navigator.clipboard.writeText(match.bizumPhone);
      setBizumCopied(true);
      toast.success('Teléfono Bizum copiado');
      window.setTimeout(() => setBizumCopied(false), 1800);
    } catch {
      toast.error('No se pudo copiar el teléfono');
    }
  };

  const liveSelectedEntry = selectedEntry
    ? entries.find((e) => e.id === selectedEntry.id) ?? selectedEntry
    : null;

  const canJoinOpen = match.status === 'open' && !myEntry;

  return (
    <div className="flex flex-col px-4 py-4 pb-24 lg:px-8 lg:py-6 lg:pb-10">
      {/* Mobile back bar */}
      {onBack && (
        <div className="mb-3 lg:hidden">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#1E293B] px-3 text-[13px] font-semibold text-[#F8FAFC] active:scale-[0.97]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Partidos
          </button>
        </div>
      )}

      {/* Compact Hero Header */}
      <header className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#1E293B] p-5 lg:p-6">
        <PitchSvg
          variant="hero"
          className="absolute inset-0 h-full w-full opacity-25"
        />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-2.5">
              {/* Format & status badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display-num rounded-md bg-[#10B981] px-2 py-0.5 text-[13px] font-bold tracking-wider text-[#022C22]">
                  {match.format}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    isCompleted
                      ? 'border-white/15 bg-white/5 text-[#94A3B8]'
                      : isFull
                        ? 'border-[#FBBF24]/30 bg-[#FBBF24]/15 text-[#FBBF24]'
                        : 'border-[#34D399]/30 bg-[#34D399]/15 text-[#34D399]',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isCompleted
                        ? 'bg-[#94A3B8]'
                        : isFull
                          ? 'bg-[#FBBF24]'
                          : 'bg-[#34D399]',
                    )}
                  />
                  {isCompleted ? MATCH_STATUS_LABEL[match.status] : isFull ? 'Lleno' : 'Abierto'}
                </span>
              </div>

              <h1 className="text-balance text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[#F8FAFC] lg:text-[32px]">
                {match.title}
              </h1>

              {/* Meta info */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} aria-hidden="true" className="text-[#34D399]" />
                  <span className="capitalize">{formatMatchLongDate(match.scheduledAt)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} aria-hidden="true" className="text-[#34D399]" />
                  <span className="font-display-num text-[16px] font-bold text-[#F8FAFC]">
                    {formatMatchTime(match.scheduledAt)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} aria-hidden="true" className="text-[#94A3B8]" />
                  <span>
                    {match.location}
                    {match.pitchName ? ` · ${match.pitchName}` : ''}
                  </span>
                </span>
              </div>
            </div>

            {/* Highlighted fee box */}
            <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0F172A]/85 px-4 py-3 sm:flex-col sm:items-end sm:gap-0.5 sm:text-right">
              <span className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                Cuota / jug.
              </span>
              <span className="font-display-num text-[32px] leading-none font-bold text-[#34D399]">
                {formatEur(baseFee)}
              </span>
              <span className="font-display-num hidden text-[12px] text-[#94A3B8] sm:block">
                Pista {formatEur(match.totalPitchCost)}
              </span>
            </div>
          </div>

          {match.notes && (
            <p className="max-w-2xl rounded-lg border border-white/[0.08] bg-[#0F172A]/60 px-3 py-2 text-[13px] text-[#CBD5E1]">
              {match.notes}
            </p>
          )}

          {/* Occupancy progress bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display-num text-[16px] font-bold text-[#F8FAFC]">
                  {confirmed.length}/{totalMax}
                  <span className="ml-1.5 font-sans text-[12px] font-medium text-[#94A3B8]">
                    confirmados
                  </span>
                </span>
                <span className="font-display-num text-[14px] font-semibold text-[#FBBF24]">
                  POR {gks.length}/{match.maxGkSlots}
                </span>
                <span className="font-display-num text-[14px] font-semibold text-[#34D399]">
                  Campo {fieldPlayers.length}/{match.maxFieldSlots}
                </span>
                {waitlist.length > 0 && (
                  <span className="font-display-num text-[14px] font-semibold text-[#94A3B8]">
                    Espera +{waitlist.length}
                  </span>
                )}
              </div>
              <span className="font-display-num text-[14px] font-semibold text-[#94A3B8]">
                {fillPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#0F172A]/90">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  isCompleted ? 'bg-[#94A3B8]' : isFull ? 'bg-[#FBBF24]' : 'bg-[#10B981]',
                )}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          {/* Action bar with clear visual hierarchy */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {canJoinOpen ? (
              <>
                <button
                  type="button"
                  onClick={() => handleJoin('FIELD')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
                >
                  <CheckCircle2 size={16} strokeWidth={2.4} aria-hidden="true" />
                  Apuntarme Campo
                </button>
                <button
                  type="button"
                  onClick={() => handleJoin('GK')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#10B981]/50 bg-[#10B981]/12 px-4 text-[13px] font-semibold text-[#34D399] transition-colors hover:bg-[#10B981]/20 active:scale-[0.97]"
                >
                  <Shield size={15} strokeWidth={2.4} aria-hidden="true" />
                  Apuntarme Portero
                  <span className="font-display-num text-[14px] font-bold opacity-85">
                    {gks.length}/{match.maxGkSlots}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setWhatsappOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[13px] font-semibold text-[#F8FAFC] transition-colors hover:bg-white/10 active:scale-[0.97]"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Copiar WhatsApp
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setWhatsappOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
              >
                <MessageCircle size={16} strokeWidth={2.3} aria-hidden="true" />
                Copiar para WhatsApp
              </button>
            )}

            {isMatchOrganizer && match.status === 'open' && (
              <button
                type="button"
                onClick={() => setGuestOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-[13px] font-semibold text-[#F8FAFC] transition-colors hover:bg-white/10 active:scale-[0.97]"
              >
                <UserPlus size={16} aria-hidden="true" />
                Añadir invitado
              </button>
            )}

            {myEntry && match.status === 'open' && (
              <button
                type="button"
                onClick={handleLeave}
                className={cn(
                  'ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors active:scale-[0.97]',
                  confirmingLeave
                    ? 'border-red-500/50 bg-red-500/15 text-[#FCA5A5] hover:bg-red-500/25'
                    : 'border-white/10 bg-transparent text-[#94A3B8] hover:border-red-500/30 hover:bg-red-500/10 hover:text-[#F87171]',
                )}
              >
                <LogOut size={15} aria-hidden="true" />
                {confirmingLeave
                  ? '¿Confirmar baja?'
                  : myEntry.enrollmentStatus === 'waitlist'
                    ? 'Salir de espera'
                    : 'Baja'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Tabs with icons, counters & animated indicator */}
      <nav
        aria-label="Secciones del partido"
        className="mt-5 flex items-center gap-1 border-b border-white/[0.08]"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'relative inline-flex min-h-[46px] items-center gap-2 px-3.5 text-[13px] font-semibold transition-colors sm:px-4',
                active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]',
              )}
            >
              <Icon size={16} aria-hidden="true" className={cn(active && 'text-[#34D399]')} />
              <span>{t.label}</span>
              {t.id === 'roster' && (
                <span className="font-display-num rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[12px] font-bold text-[#94A3B8]">
                  {confirmed.length}
                </span>
              )}
              {t.id === 'payments' && (
                <span className="font-display-num rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[12px] font-bold text-[#94A3B8]">
                  {billable.filter((b) => b.paymentStatus === 'paid').length}/{billable.length}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="match-detail-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[#10B981]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab content */}
      <div className="mt-5">
        {tab === 'roster' && (
          <div className="space-y-6">
            {/* Goalkeepers */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#F8FAFC]">
                  <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
                  Porteros
                </h2>
                <span className="font-display-num text-[15px] font-bold text-[#94A3B8]">
                  {gks.length}/{match.maxGkSlots}
                </span>
              </div>
              {gks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#1E293B]/50 px-4 py-6 text-center text-[13px] text-[#94A3B8]">
                  Sin porteros confirmados todavía.
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {gks.map((entry) => (
                    <PlayerCard
                      key={entry.id}
                      entry={entry}
                      profilesById={profilesById}
                      isSelf={entry.playerId === activeUserId}
                      onOpenActions={() => setSelectedEntry(entry)}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Field players */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#F8FAFC]">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  Jugadores de campo
                </h2>
                <span className="font-display-num text-[15px] font-bold text-[#94A3B8]">
                  {fieldPlayers.length}/{match.maxFieldSlots}
                </span>
              </div>
              {fieldPlayers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#1E293B]/50 px-4 py-6 text-center text-[13px] text-[#94A3B8]">
                  Aún no hay jugadores de campo inscritos.
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {fieldPlayers.map((entry) => (
                    <PlayerCard
                      key={entry.id}
                      entry={entry}
                      profilesById={profilesById}
                      isSelf={entry.playerId === activeUserId}
                      onOpenActions={() => setSelectedEntry(entry)}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Waitlist */}
            {waitlist.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#FBBF24]">
                    <Clock size={15} aria-hidden="true" />
                    Lista de espera
                  </h2>
                  <span className="font-display-num text-[15px] font-bold text-[#FBBF24]">
                    {waitlist.length}
                  </span>
                </div>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {waitlist.map((entry) => (
                    <PlayerCard
                      key={entry.id}
                      entry={entry}
                      profilesById={profilesById}
                      isSelf={entry.playerId === activeUserId}
                      isWaitlist
                    />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {tab === 'teams' && (
          <TacticalBoard
            confirmedPlayers={confirmed}
            profilesById={profilesById}
            isOrganizer={isMatchOrganizer}
            onBalance={handleBalance}
            onSwapTeam={swapPlayerTeam}
          />
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            {/* 3 KPIs unified summary panel */}
            <div className="grid grid-cols-1 divide-y divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E293B] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-4">
                <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                  Recaudado
                </div>
                <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#34D399]">
                  {formatEur(collected)}
                </div>
                <div className="font-display-num mt-1 text-[13px] text-[#94A3B8]">
                  de {formatEur(match.totalPitchCost)} ({collectedPct}%)
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                  Pendiente
                </div>
                <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#F87171]">
                  {formatEur(pendingAmount)}
                </div>
                <div className="mt-1 text-[12px] text-[#94A3B8]">
                  Incluye avisados sin confirmar
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                  Cuota base
                </div>
                <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#F8FAFC]">
                  {formatEur(baseFee)}
                </div>
                <div className="font-display-num mt-1 text-[13px] text-[#94A3B8]">
                  {billable.length} jugadores de pago
                </div>
              </div>
            </div>

            {/* Progress bar + copyable Bizum */}
            <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#1E293B] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#CBD5E1]">Progreso de recaudación</span>
                  <span className="font-display-num text-[15px] font-bold text-[#34D399]">
                    {collectedPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0F172A]">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                    style={{ width: `${collectedPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyBizum}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0F172A] px-3.5 text-[13px] font-semibold text-[#F8FAFC] transition-colors hover:border-white/25 active:scale-[0.97]"
              >
                <span className="text-[11px] font-medium text-[#94A3B8] uppercase">Bizum</span>
                <span className="font-display-num text-[17px] tracking-wide text-[#F8FAFC]">
                  {match.bizumPhone}
                </span>
                {bizumCopied ? (
                  <Check size={15} className="text-[#34D399]" aria-hidden="true" />
                ) : (
                  <Copy size={15} className="text-[#94A3B8]" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Payment list */}
            <ul className="space-y-2">
              {confirmed.map((entry) => {
                const name = getEntryName(entry, profilesById);
                const pos = getEntryPosition(entry, profilesById);
                const isSelf = entry.playerId === activeUserId;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className={cn(
                        'flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.99]',
                        isSelf
                          ? 'border-[#10B981]/40 bg-[#1E293B]'
                          : 'border-white/[0.08] bg-[#1E293B] hover:border-white/15 hover:bg-[#263349]',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PlayerAvatar
                          id={entry.playerId ?? entry.id}
                          name={name}
                          size="sm"
                          isSelf={isSelf}
                          isGuest={entry.isGuest}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[14px] font-semibold text-[#F8FAFC]">
                              {name}
                            </span>
                            {entry.isGuest && (
                              <span className="shrink-0 rounded border border-white/15 bg-white/5 px-1 py-0.5 text-[9px] leading-none font-bold text-[#94A3B8] uppercase">
                                INV
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <PositionBadge position={pos} size="sm" />
                            {entry.attendanceStatus === 'no_show' && (
                              <span className="text-[11px] font-semibold text-[#F87171]">
                                No-show
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                        <span className="font-display-num text-[18px] font-bold text-[#F8FAFC]">
                          {entry.paymentStatus === 'exempt' ? '—' : formatEur(entry.amountDue)}
                        </span>
                        <PaymentPill status={entry.paymentStatus} size="sm" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Drawers */}
      <AddGuestDrawer open={guestOpen} onOpenChange={setGuestOpen} matchId={match.id} />
      <WhatsAppDrawer open={whatsappOpen} onOpenChange={setWhatsappOpen} match={match} />
      <PaymentActionDrawer
        open={Boolean(liveSelectedEntry)}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
        entry={liveSelectedEntry}
        matchBizumPhone={match.bizumPhone}
        isMatchOrganizer={isMatchOrganizer}
      />
    </div>
  );
}

interface PlayerCardProps {
  entry: MatchPlayer;
  profilesById: Record<string, Profile>;
  isSelf: boolean;
  isWaitlist?: boolean;
  onOpenActions?: () => void;
}

function PlayerCard({
  entry,
  profilesById,
  isSelf,
  isWaitlist = false,
  onOpenActions,
}: PlayerCardProps) {
  const name = getEntryName(entry, profilesById);
  const pos = getEntryPosition(entry, profilesById);
  const skill = getEntrySkill(entry, profilesById);

  const isInteractive = !isWaitlist && Boolean(onOpenActions);

  const cardClass = cn(
    'flex w-full flex-col gap-3 rounded-xl border p-3.5 text-left transition-colors',
    isSelf
      ? 'border-[#10B981]/50 bg-[#1E293B]'
      : 'border-white/[0.08] bg-[#1E293B]',
    isInteractive && 'cursor-pointer hover:border-white/20 hover:bg-[#263349] active:scale-[0.98]',
  );

  const content = (
    <>
      {/* Row 1: Avatar + Name + Badges + Position */}
      <div className="flex items-center gap-2.5">
        <PlayerAvatar
          id={entry.playerId ?? entry.id}
          name={name}
          size="md"
          isSelf={isSelf}
          isGuest={entry.isGuest}
        />
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="truncate text-[14px] font-semibold text-[#F8FAFC]">
            {name}
          </span>
          {isSelf && (
            <span className="shrink-0 rounded-md bg-[#10B981]/20 px-1.5 py-0.5 text-[10px] leading-none font-bold text-[#34D399] uppercase">
              Tú
            </span>
          )}
          {entry.isGuest && (
            <span className="shrink-0 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] leading-none font-bold text-[#94A3B8] uppercase">
              INV
            </span>
          )}
        </div>
        <PositionBadge position={pos} size="sm" className="shrink-0" />
      </div>

      {/* Row 2: Skill stars + Payment pill */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
        <div className="flex items-center gap-2">
          <SkillStars level={skill} size="sm" />
          {entry.attendanceStatus !== 'pending' && (
            <span
              className={cn(
                'text-[11px] font-semibold',
                entry.attendanceStatus === 'no_show' ? 'text-[#F87171]' : 'text-[#94A3B8]',
              )}
            >
              {ATTENDANCE_STATUS_LABEL[entry.attendanceStatus]}
            </span>
          )}
        </div>

        {isWaitlist ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/15 px-2.5 py-1 text-[12px] leading-none font-semibold text-[#FBBF24]">
            <Clock size={12} aria-hidden="true" />
            Espera
          </span>
        ) : (
          <div className="flex items-center gap-1.5">
            <PaymentPill status={entry.paymentStatus} size="md" />
            {isInteractive && (
              <ChevronRight
                size={15}
                aria-hidden="true"
                className="shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5"
              />
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <li>
      {isInteractive ? (
        <button
          type="button"
          onClick={onOpenActions}
          aria-label={`Gestionar pago y estado de ${name}`}
          className={cn(cardClass, 'group')}
        >
          {content}
        </button>
      ) : (
        <div className={cardClass}>{content}</div>
      )}
    </li>
  );
}
