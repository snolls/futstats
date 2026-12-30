import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  CalendarBlank,
  CheckCircle,
  ClockCountdown,
  Copy,
  MapPin,
  SignOut,
  UserPlus,
} from '@phosphor-icons/react';
import { PaymentStamp } from '@/components/PaymentStamp';
import { TacticalBoard } from '@/components/TacticalBoard';
import { calculateReliability } from '@/domain/reliability';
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
import type { Match, MatchPlayer, RoleSlot } from '@/types/futstats';

type DetailTab = 'roster' | 'teams' | 'payments';

const TABS: { id: DetailTab; label: string }[] = [
  { id: 'roster', label: 'Convocatoria' },
  { id: 'teams', label: 'Equipos' },
  { id: 'payments', label: 'Pagos' },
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
  const [selectedEntry, setSelectedEntry] = useState<MatchPlayer | null>(null);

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
  const notified = billable
    .filter((e) => e.paymentStatus === 'notified')
    .reduce((acc, e) => acc + e.amountDue, 0);
  const baseFee =
    billable.length > 0
      ? match.totalPitchCost / billable.length
      : match.totalPitchCost / Math.max(1, match.maxGkSlots + match.maxFieldSlots);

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

  const totalMax = match.maxGkSlots + match.maxFieldSlots;

  // Keep selectedEntry fresh after state changes inside PaymentActionDrawer
  const liveSelectedEntry = selectedEntry
    ? entries.find((e) => e.id === selectedEntry.id) ?? selectedEntry
    : null;

  return (
    <div className="flex flex-col pb-24 lg:pb-12">
      {/* Mobile back bar */}
      {onBack && (
        <div className="flex items-center border-b border-[rgba(20,20,18,0.12)] px-4 py-2 lg:hidden">
          <button
            type="button"
            onClick={onBack}
            className="touch-target inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-primary)] active:scale-[0.97]"
          >
            <ArrowLeft size={16} />
            Partidos
          </button>
        </div>
      )}

      {/* Editorial match header */}
      <header className="border-b border-[rgba(20,20,18,0.12)] px-4 py-6 lg:px-8 lg:py-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-num border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-[var(--bg-paper)]">
            {match.format}
          </span>
          <span
            className={cn(
              'font-mono-num text-[11px] uppercase tracking-[0.06em]',
              match.status === 'open'
                ? 'text-[var(--stamp-paid-text)]'
                : 'text-[var(--ink-secondary)]',
            )}
          >
            {MATCH_STATUS_LABEL[match.status]}
          </span>
          <span className="font-mono-num ml-auto text-[12px] text-[var(--ink-secondary)]">
            {confirmed.length}/{totalMax} titulares
          </span>
        </div>

        <h1 className="font-editorial mt-3 text-[32px] leading-[1.08] font-medium text-[var(--ink-primary)] lg:text-[40px]">
          {match.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <CalendarBlank size={15} className="text-[var(--accent-vermilion)]" />
            <span className="font-mono-num capitalize">{formatMatchLongDate(match.scheduledAt)}</span>
            <span className="font-mono-num font-medium text-[var(--ink-primary)]">
              {formatMatchTime(match.scheduledAt)}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={15} />
            {match.location}
            {match.pitchName ? ` — ${match.pitchName}` : ''}
          </span>
        </div>

        {match.notes && (
          <p className="mt-3 max-w-2xl border-l-[2px] border-[rgba(20,20,18,0.16)] pl-3 text-[13px] text-[var(--ink-secondary)]">
            {match.notes}
          </p>
        )}

        {/* Quick actions */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {match.status === 'open' && !myEntry && (
            <>
              <button
                type="button"
                onClick={() => handleJoin('FIELD')}
                className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[var(--accent-vermilion)] bg-[var(--accent-vermilion)] px-4 text-[13px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.97]"
              >
                <CheckCircle size={16} />
                Apuntarme Campo
              </button>
              <button
                type="button"
                onClick={() => handleJoin('GK')}
                className={cn(
                  'touch-target inline-flex items-center gap-2 rounded-[2px] border px-4 text-[13px] font-medium transition-colors active:scale-[0.97]',
                  gks.length < match.maxGkSlots
                    ? 'border-[var(--ink-primary)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
                    : 'border-[rgba(20,20,18,0.18)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-hover)]',
                )}
              >
                <CheckCircle size={16} />
                Apuntarme Portero
                <span className="font-mono-num text-[11px] opacity-75">
                  {gks.length}/{match.maxGkSlots}
                </span>
              </button>
            </>
          )}

          {myEntry && match.status === 'open' && (
            <button
              type="button"
              onClick={handleLeave}
              className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[rgba(20,20,18,0.22)] bg-[var(--bg-paper)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface)] active:scale-[0.97]"
            >
              <SignOut size={16} />
              {myEntry.enrollmentStatus === 'waitlist' ? 'Salir de espera' : 'Baja'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setWhatsappOpen(true)}
            className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-paper)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface)] active:scale-[0.97]"
          >
            <Copy size={16} />
            Copiar WhatsApp
          </button>

          {isMatchOrganizer && match.status === 'open' && (
            <button
              type="button"
              onClick={() => setGuestOpen(true)}
              className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[rgba(20,20,18,0.18)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] active:scale-[0.97]"
            >
              <UserPlus size={16} />
              Añadir invitado
            </button>
          )}
        </div>
      </header>

      {/* Animated tabs */}
      <nav
        aria-label="Secciones del partido"
        className="flex border-b border-[rgba(20,20,18,0.12)] px-4 lg:px-8"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'relative touch-target mr-6 inline-flex items-center text-[13px] font-medium transition-colors',
                active
                  ? 'text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              {t.label}
              {t.id === 'roster' && (
                <span className="font-mono-num ml-1.5 text-[11px] text-[var(--ink-secondary)]">
                  {confirmed.length}
                </span>
              )}
              {t.id === 'payments' && (
                <span className="font-mono-num ml-1.5 text-[11px] text-[var(--ink-secondary)]">
                  {billable.filter((b) => b.paymentStatus === 'paid').length}/{billable.length}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="match-detail-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent-vermilion)]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab content */}
      <div className="px-4 py-6 lg:px-8">
        {tab === 'roster' && (
          <div className="space-y-8">
            {/* Goalkeepers */}
            <section>
              <div className="mb-2 flex items-center justify-between border-b border-[rgba(20,20,18,0.16)] pb-2">
                <h2 className="font-editorial text-[20px] font-medium text-[var(--ink-primary)]">
                  Porteros
                </h2>
                <span className="font-mono-num text-[12px] text-[var(--ink-secondary)]">
                  {gks.length}/{match.maxGkSlots}
                </span>
              </div>
              {gks.length === 0 ? (
                <p className="py-4 text-[13px] text-[var(--ink-secondary)]">
                  Sin porteros confirmados todavía.
                </p>
              ) : (
                <ul className="divide-y divide-[rgba(20,20,18,0.10)]">
                  {gks.map((entry, idx) => (
                    <RosterRow
                      key={entry.id}
                      index={idx + 1}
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
            <section>
              <div className="mb-2 flex items-center justify-between border-b border-[rgba(20,20,18,0.16)] pb-2">
                <h2 className="font-editorial text-[20px] font-medium text-[var(--ink-primary)]">
                  Jugadores de campo
                </h2>
                <span className="font-mono-num text-[12px] text-[var(--ink-secondary)]">
                  {fieldPlayers.length}/{match.maxFieldSlots}
                </span>
              </div>
              {fieldPlayers.length === 0 ? (
                <p className="py-4 text-[13px] text-[var(--ink-secondary)]">
                  Aún no hay jugadores de campo inscritos.
                </p>
              ) : (
                <ul className="divide-y divide-[rgba(20,20,18,0.10)]">
                  {fieldPlayers.map((entry, idx) => (
                    <RosterRow
                      key={entry.id}
                      index={idx + 1}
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
              <section className="bg-[var(--bg-surface)] px-4 py-4">
                <div className="mb-2 flex items-center justify-between border-b border-[rgba(20,20,18,0.12)] pb-2">
                  <h2 className="font-editorial flex items-center gap-2 text-[20px] font-medium text-[var(--ink-primary)]">
                    <ClockCountdown size={18} className="text-[var(--stamp-notified-text)]" />
                    Lista de espera
                  </h2>
                  <span className="font-mono-num text-[12px] text-[var(--ink-secondary)]">
                    {waitlist.length}
                  </span>
                </div>
                <ul className="divide-y divide-[rgba(20,20,18,0.08)]">
                  {waitlist.map((entry, idx) => (
                    <RosterRow
                      key={entry.id}
                      index={idx + 1}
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
          <div className="space-y-6">
            {/* Summary strip */}
            <div className="grid grid-cols-2 gap-4 border-b border-[rgba(20,20,18,0.12)] pb-5 sm:grid-cols-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  Recaudado
                </div>
                <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--ink-primary)]">
                  {formatEur(collected)}
                </div>
                <div className="font-mono-num mt-1 text-[11px] text-[var(--ink-secondary)]">
                  de {formatEur(match.totalPitchCost)}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  Avisado
                </div>
                <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--stamp-notified-text)]">
                  {formatEur(notified)}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  Cuota base
                </div>
                <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--ink-primary)]">
                  {formatEur(baseFee)}
                </div>
                <div className="font-mono-num mt-1 text-[11px] text-[var(--ink-secondary)]">
                  {billable.length} de pago
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  Bizum destino
                </div>
                <div className="font-mono-num mt-1.5 text-[15px] font-medium text-[var(--ink-primary)]">
                  {match.bizumPhone}
                </div>
              </div>
            </div>

            {/* Minimal progress bar */}
            <div className="h-[3px] w-full bg-[var(--bg-surface)]">
              <div
                className="h-full bg-[var(--stamp-paid-text)] transition-all duration-300"
                style={{
                  width: `${match.totalPitchCost > 0 ? Math.min(100, (collected / match.totalPitchCost) * 100) : 0}%`,
                }}
              />
            </div>

            {/* Payment rows */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                <span>Jugador · Toca para gestionar</span>
                <span>Cuota / Estado</span>
              </div>
              <ul className="divide-y divide-[rgba(20,20,18,0.10)] border-t border-[rgba(20,20,18,0.14)]">
                {confirmed.map((entry) => {
                  const name = getEntryName(entry, profilesById);
                  const pos = getEntryPosition(entry, profilesById);
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedEntry(entry)}
                        className="touch-target flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[var(--bg-surface)]/65 active:bg-[var(--bg-surface)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num w-7 shrink-0 text-[10px] text-[var(--ink-secondary)]">
                              {pos}
                            </span>
                            <span className="truncate text-[14px] font-medium text-[var(--ink-primary)]">
                              {name}
                            </span>
                            {entry.isGuest && (
                              <span className="font-mono-num shrink-0 border border-[rgba(20,20,18,0.16)] px-1 text-[9px] uppercase text-[var(--ink-secondary)]">
                                INV
                              </span>
                            )}
                            {entry.attendanceStatus === 'no_show' && (
                              <span className="font-mono-num shrink-0 text-[10px] uppercase text-[var(--accent-vermilion)]">
                                No-show
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono-num text-[13px] font-medium text-[var(--ink-primary)]">
                            {entry.paymentStatus === 'exempt' ? '—' : formatEur(entry.amountDue)}
                          </span>
                          <PaymentStamp status={entry.paymentStatus} compact />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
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

interface RosterRowProps {
  index: number;
  entry: MatchPlayer;
  profilesById: Record<string, import('@/types/futstats').Profile>;
  isSelf: boolean;
  isWaitlist?: boolean;
  onOpenActions?: () => void;
}

function RosterRow({
  index,
  entry,
  profilesById,
  isSelf,
  isWaitlist = false,
  onOpenActions,
}: RosterRowProps) {
  const name = getEntryName(entry, profilesById);
  const pos = getEntryPosition(entry, profilesById);
  const skill = getEntrySkill(entry, profilesById);
  const profile = entry.playerId ? profilesById[entry.playerId] : null;
  const reliability = profile
    ? calculateReliability(profile.attendedCount, profile.noshowCount)
    : null;

  const isInteractive = !isWaitlist && Boolean(onOpenActions);

  const rowClassName = cn(
    'touch-target flex w-full items-center justify-between gap-3 py-3 text-left transition-colors',
    isInteractive && 'hover:bg-[var(--bg-surface)]/55 active:bg-[var(--bg-surface)]',
    isSelf && 'bg-[var(--accent-vermilion-soft)]/60 px-2 -mx-2',
  );

  const rowContent = (
    <>
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-mono-num w-5 shrink-0 text-[12px] text-[var(--ink-secondary)]">
            {index}.
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-[14px] font-medium text-[var(--ink-primary)]">
                {name}
              </span>
              {isSelf && (
                <span className="font-mono-num shrink-0 text-[10px] font-medium uppercase text-[var(--accent-vermilion)]">
                  Tú
                </span>
              )}
              {entry.isGuest && (
                <span className="font-mono-num shrink-0 border border-[rgba(20,20,18,0.18)] px-1 py-0.5 text-[9px] leading-none uppercase text-[var(--ink-secondary)]">
                  INV
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
              <span className="font-mono-num">{pos}</span>
              <span>·</span>
              <span className="font-mono-num">Nivel {skill}/5</span>
              {reliability !== null && (
                <>
                  <span>·</span>
                  <span
                    className={cn(
                      'font-mono-num',
                      reliability < 75 && 'text-[var(--accent-vermilion)]',
                    )}
                  >
                    {reliability}% fiab.
                  </span>
                </>
              )}
              {entry.attendanceStatus !== 'pending' && (
                <>
                  <span>·</span>
                  <span
                    className={cn(
                      'font-mono-num',
                      entry.attendanceStatus === 'no_show' && 'text-[var(--accent-vermilion)]',
                    )}
                  >
                    {ATTENDANCE_STATUS_LABEL[entry.attendanceStatus]}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isWaitlist ? (
            <span className="font-mono-num border border-[var(--stamp-notified-border)] bg-[var(--stamp-notified-bg)] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--stamp-notified-text)]">
              Espera
            </span>
          ) : (
            <PaymentStamp status={entry.paymentStatus} compact />
          )}
        </div>
    </>
  );

  return (
    <li>
      {isInteractive ? (
        <button type="button" onClick={onOpenActions} className={rowClassName}>
          {rowContent}
        </button>
      ) : (
        <div className={rowClassName}>{rowContent}</div>
      )}
    </li>
  );
}
