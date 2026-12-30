import { motion } from 'framer-motion';
import { ArrowsLeftRight, Scales } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { getEntryPosition, getEntryShortName, getEntrySkill } from '@/lib/format';
import type { MatchPlayer, Position, Profile, TeamSide } from '@/types/futstats';

const LINE_ORDER: Position[] = ['POR', 'DEF', 'MED', 'DEL'];

// Vertical percentages inside the half-field for each team.
// Team A attacks downward (top half), Team B attacks upward (bottom half).
const TEAM_A_Y: Record<Position, number> = {
  POR: 7.5,
  DEF: 20,
  MED: 33,
  DEL: 44.5,
};

const TEAM_B_Y: Record<Position, number> = {
  POR: 92.5,
  DEF: 80,
  MED: 67,
  DEL: 55.5,
};

interface PositionedToken {
  entry: MatchPlayer;
  side: TeamSide;
  pos: Position;
  skill: number;
  name: string;
  x: number;
  y: number;
}

function layoutTeamTokens(
  players: MatchPlayer[],
  side: TeamSide,
  profilesById: Record<string, Profile>,
): PositionedToken[] {
  const yMap = side === 'A' ? TEAM_A_Y : TEAM_B_Y;
  const result: PositionedToken[] = [];

  for (const pos of LINE_ORDER) {
    const group = players
      .filter((p) => getEntryPosition(p, profilesById) === pos)
      .sort((a, b) => a.id.localeCompare(b.id));

    const count = group.length;
    if (count === 0) continue;

    group.forEach((entry, idx) => {
      // Spread horizontally across 16%..84% width
      const span = count === 1 ? 0 : Math.min(68, (count - 1) * 20);
      const startX = 50 - span / 2;
      const x = count === 1 ? 50 : startX + (span / (count - 1)) * idx;
      const y = yMap[pos];

      result.push({
        entry,
        side,
        pos,
        skill: getEntrySkill(entry, profilesById),
        name: getEntryShortName(entry, profilesById),
        x,
        y,
      });
    });
  }

  return result;
}

export interface TacticalBoardProps {
  confirmedPlayers: MatchPlayer[];
  profilesById: Record<string, Profile>;
  isOrganizer: boolean;
  onBalance: () => void;
  onSwapTeam: (entryId: string, nextSide: TeamSide) => void;
}

export function TacticalBoard({
  confirmedPlayers,
  profilesById,
  isOrganizer,
  onBalance,
  onSwapTeam,
}: TacticalBoardProps) {
  const teamA = confirmedPlayers.filter((p) => p.teamSide === 'A');
  const teamB = confirmedPlayers.filter((p) => p.teamSide === 'B');
  const unassigned = confirmedPlayers.filter((p) => !p.teamSide);

  const avgA =
    teamA.length > 0
      ? teamA.reduce((acc, p) => acc + getEntrySkill(p, profilesById), 0) / teamA.length
      : 0;
  const avgB =
    teamB.length > 0
      ? teamB.reduce((acc, p) => acc + getEntrySkill(p, profilesById), 0) / teamB.length
      : 0;

  const diff = Math.abs(avgA - avgB);

  const tokens = [
    ...layoutTeamTokens(teamA, 'A', profilesById),
    ...layoutTeamTokens(teamB, 'B', profilesById),
  ];

  const hasTeams = teamA.length > 0 || teamB.length > 0;

  return (
    <div className="space-y-5">
      {/* Header metrics strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(20,20,18,0.12)] pb-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--ink-primary)]" />
              Equipo A <span className="font-mono-num">({teamA.length})</span>
            </div>
            <div className="font-mono-num mt-0.5 text-[22px] font-medium leading-none text-[var(--ink-primary)]">
              {avgA.toFixed(2).replace('.', ',')}
              <span className="ml-1 text-[11px] text-[var(--ink-secondary)]">media</span>
            </div>
          </div>

          <div className="h-8 w-px bg-[rgba(20,20,18,0.12)]" />

          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-[var(--accent-vermilion)] bg-[var(--bg-paper)]" />
              Equipo B <span className="font-mono-num">({teamB.length})</span>
            </div>
            <div className="font-mono-num mt-0.5 text-[22px] font-medium leading-none text-[var(--accent-vermilion)]">
              {avgB.toFixed(2).replace('.', ',')}
              <span className="ml-1 text-[11px] text-[var(--ink-secondary)]">media</span>
            </div>
          </div>

          {hasTeams && (
            <div className="hidden sm:block">
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                Brecha
              </div>
              <div className="font-mono-num mt-0.5 text-[15px] font-medium leading-none text-[var(--ink-primary)]">
                {diff.toFixed(2).replace('.', ',')}
              </div>
            </div>
          )}
        </div>

        {isOrganizer && (
          <button
            type="button"
            onClick={onBalance}
            className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--bg-paper)] transition-all hover:opacity-90 active:scale-[0.97]"
          >
            <Scales size={16} weight="regular" />
            Equilibrar equipos
          </button>
        )}
      </div>

      {/* Hint */}
      {isOrganizer && hasTeams && (
        <p className="flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
          <ArrowsLeftRight size={13} />
          Pulsa cualquier ficha para permutar el jugador entre Equipo A y Equipo B.
        </p>
      )}

      {/* Minimalist SVG Pitch */}
      <div className="relative mx-auto w-full max-w-[520px] overflow-hidden border border-[rgba(20,20,18,0.16)] bg-[var(--bg-surface)]">
        <div className="relative aspect-[3/4] w-full">
          <svg
            viewBox="0 0 300 400"
            className="h-full w-full"
            aria-label="Pizarra táctica"
          >
            {/* Outer pitch lines */}
            <rect
              x="12"
              y="12"
              width="276"
              height="376"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            {/* Halfway line */}
            <line
              x1="12"
              y1="200"
              x2="288"
              y2="200"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            {/* Center circle */}
            <circle
              cx="150"
              cy="200"
              r="34"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            <circle cx="150" cy="200" r="2" fill="rgba(20,20,18,0.32)" />

            {/* Top penalty area (Team A) */}
            <rect
              x="75"
              y="12"
              width="150"
              height="58"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            <rect
              x="112"
              y="12"
              width="76"
              height="24"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            <circle cx="150" cy="54" r="1.5" fill="rgba(20,20,18,0.28)" />

            {/* Bottom penalty area (Team B) */}
            <rect
              x="75"
              y="330"
              width="150"
              height="58"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            <rect
              x="112"
              y="364"
              width="76"
              height="24"
              fill="none"
              stroke="rgba(20,20,18,0.22)"
              strokeWidth="1"
            />
            <circle cx="150" cy="346" r="1.5" fill="rgba(20,20,18,0.28)" />

            {/* Subtle team labels */}
            <text
              x="22"
              y="26"
              fill="rgba(20,20,18,0.38)"
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="1.2"
            >
              EQUIPO A
            </text>
            <text
              x="22"
              y="381"
              fill="rgba(217,56,30,0.65)"
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="1.2"
            >
              EQUIPO B
            </text>
          </svg>

          {/* Animated player tokens */}
          {tokens.map((token) => {
            const isTeamA = token.side === 'A';
            return (
              <motion.button
                key={token.entry.id}
                type="button"
                disabled={!isOrganizer}
                onClick={() => {
                  if (!isOrganizer) return;
                  onSwapTeam(token.entry.id, isTeamA ? 'B' : 'A');
                }}
                initial={false}
                animate={{
                  left: `${token.x}%`,
                  top: `${token.y}%`,
                  x: '-50%',
                  y: '-50%',
                }}
                transition={{
                  type: 'spring',
                  stiffness: 360,
                  damping: 28,
                }}
                title={`${token.name} · ${token.pos} · Nivel ${token.skill}/5${isOrganizer ? ' (pulsar para cambiar equipo)' : ''}`}
                className={cn(
                  'absolute flex flex-col items-center outline-none select-none',
                  isOrganizer ? 'cursor-pointer active:scale-[0.94]' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'font-mono-num flex h-9 w-9 items-center justify-center rounded-full border text-[11px] font-medium transition-colors',
                    isTeamA
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                      : 'border-[var(--accent-vermilion)] bg-[var(--bg-paper)] text-[var(--accent-vermilion)]',
                  )}
                >
                  {token.pos}
                </span>
                <span className="mt-0.5 max-w-[74px] truncate bg-[var(--bg-surface)]/90 px-1 text-[10px] font-medium leading-tight text-[var(--ink-primary)]">
                  {token.name}
                  <span className="font-mono-num ml-0.5 text-[var(--ink-secondary)]">
                    {token.skill}
                  </span>
                </span>
              </motion.button>
            );
          })}

          {!hasTeams && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <p className="font-editorial text-[20px] text-[var(--ink-primary)]">
                Equipos sin sortear
              </p>
              <p className="mt-1 max-w-xs text-[13px] text-[var(--ink-secondary)]">
                Pulsa «Equilibrar equipos» para repartir porteros y líneas según nivel técnico.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Line-by-line comparison table */}
      {hasTeams && (
        <div className="grid grid-cols-1 gap-0 border-t border-[rgba(20,20,18,0.12)] sm:grid-cols-2">
          {(['A', 'B'] as const).map((side) => {
            const list = (side === 'A' ? teamA : teamB).slice().sort((a, b) => {
              const ia = LINE_ORDER.indexOf(getEntryPosition(a, profilesById));
              const ib = LINE_ORDER.indexOf(getEntryPosition(b, profilesById));
              return ia - ib || getEntrySkill(b, profilesById) - getEntrySkill(a, profilesById);
            });
            return (
              <div
                key={side}
                className={cn(
                  'py-3',
                  side === 'A' && 'sm:border-r sm:border-[rgba(20,20,18,0.12)] sm:pr-4',
                  side === 'B' && 'border-t border-[rgba(20,20,18,0.12)] sm:border-t-0 sm:pl-4',
                )}
              >
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        'inline-block h-2 w-2 rounded-full',
                        side === 'A'
                          ? 'bg-[var(--ink-primary)]'
                          : 'border border-[var(--accent-vermilion)] bg-[var(--bg-paper)]',
                      )}
                    />
                    Equipo {side}
                  </span>
                  <span className="font-mono-num">
                    {list.length} jug.
                  </span>
                </div>
                <ul className="divide-y divide-[rgba(20,20,18,0.08)]">
                  {list.map((entry) => {
                    const pos = getEntryPosition(entry, profilesById);
                    const skill = getEntrySkill(entry, profilesById);
                    const name = getEntryShortName(entry, profilesById);
                    return (
                      <li
                        key={entry.id}
                        className="flex min-h-[40px] items-center justify-between gap-2 py-1"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono-num w-8 shrink-0 text-[10px] font-medium text-[var(--ink-secondary)]">
                            {pos}
                          </span>
                          <span className="truncate text-[13px] text-[var(--ink-primary)]">
                            {entry.isGuest ? `${entry.guestName ?? name}` : (entry.playerId ? profilesById[entry.playerId]?.fullName ?? name : name)}
                          </span>
                          {entry.isGuest && (
                            <span className="font-mono-num shrink-0 border border-[rgba(20,20,18,0.16)] px-1 text-[9px] uppercase text-[var(--ink-secondary)]">
                              INV
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono-num text-[12px] text-[var(--ink-secondary)]">
                            {skill}/5
                          </span>
                          {isOrganizer && (
                            <button
                              type="button"
                              onClick={() => onSwapTeam(entry.id, side === 'A' ? 'B' : 'A')}
                              aria-label={`Mover a Equipo ${side === 'A' ? 'B' : 'A'}`}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[2px] border border-[rgba(20,20,18,0.16)] px-2 text-[10px] font-mono-num text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] active:scale-[0.96]"
                            >
                              <ArrowsLeftRight size={11} />
                              {side === 'A' ? 'B' : 'A'}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {unassigned.length > 0 && hasTeams && (
        <div className="border-t border-[rgba(20,20,18,0.12)] pt-3">
          <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
            Sin asignar <span className="font-mono-num">({unassigned.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unassigned.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-2 border border-[rgba(20,20,18,0.14)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12px]"
              >
                <span>{getEntryShortName(entry, profilesById)}</span>
                {isOrganizer && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSwapTeam(entry.id, 'A')}
                      className="font-mono-num inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-[var(--ink-primary)] px-2 text-[11px] active:scale-[0.96]"
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwapTeam(entry.id, 'B')}
                      className="font-mono-num inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-[var(--accent-vermilion)] px-2 text-[11px] text-[var(--accent-vermilion)] active:scale-[0.96]"
                    >
                      B
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
