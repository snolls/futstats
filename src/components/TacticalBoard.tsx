import { motion } from 'framer-motion';
import { ArrowLeftRight, Scale } from 'lucide-react';
import { PitchSvg } from '@/components/PitchSvg';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PositionBadge } from '@/components/PositionBadge';
import { SkillStars } from '@/components/SkillStars';
import { cn } from '@/lib/cn';
import { getEntryName, getEntryPosition, getEntryShortName, getEntrySkill } from '@/lib/format';
import type { MatchPlayer, Position, Profile, TeamSide } from '@/types/futstats';

const LINE_ORDER: Position[] = ['POR', 'DEF', 'MED', 'DEL'];

// Horizontal layout matching PitchSvg (left = Team A attacking right, right = Team B attacking left)
const TEAM_A_X: Record<Position, number> = {
  POR: 10,
  DEF: 22,
  MED: 34,
  DEL: 45,
};

const TEAM_B_X: Record<Position, number> = {
  POR: 90,
  DEF: 78,
  MED: 66,
  DEL: 55,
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
  const xMap = side === 'A' ? TEAM_A_X : TEAM_B_X;
  const result: PositionedToken[] = [];

  for (const pos of LINE_ORDER) {
    const group = players
      .filter((p) => getEntryPosition(p, profilesById) === pos)
      .sort((a, b) => a.id.localeCompare(b.id));

    const count = group.length;
    if (count === 0) continue;

    group.forEach((entry, idx) => {
      const span = count === 1 ? 0 : Math.min(64, (count - 1) * 24);
      const startY = 52 - span / 2;
      const rawY = count === 1 ? 52 : startY + (span / (count - 1)) * idx;
      const y = Math.max(20, Math.min(84, rawY));
      const x = Math.max(10, Math.min(90, xMap[pos]));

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
    <div className="space-y-4">
      {/* Comparative scoreboard header */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#1E293B] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4 sm:justify-start sm:gap-6">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 shrink-0 rounded-full bg-[#10B981]" aria-hidden="true" />
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                Equipo A · <span className="font-display-num text-[13px]">{teamA.length}</span>
              </div>
              <div className="font-display-num text-[28px] leading-none font-bold text-[#34D399]">
                {avgA.toFixed(2).replace('.', ',')}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center px-2">
            <span className="text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              VS
            </span>
            {hasTeams && (
              <span className="font-display-num text-[13px] font-semibold text-[#94A3B8]">
                Δ {diff.toFixed(2).replace('.', ',')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right sm:text-left">
              <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                Equipo B · <span className="font-display-num text-[13px]">{teamB.length}</span>
              </div>
              <div className="font-display-num text-[28px] leading-none font-bold text-[#38BDF8]">
                {avgB.toFixed(2).replace('.', ',')}
              </div>
            </div>
            <span
              className="h-3 w-3 shrink-0 rounded-full bg-[#38BDF8] sm:order-first"
              aria-hidden="true"
            />
          </div>
        </div>

        {isOrganizer && (
          <button
            type="button"
            onClick={onBalance}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97] sm:w-auto"
          >
            <Scale size={16} strokeWidth={2.2} aria-hidden="true" />
            Equilibrar equipos
          </button>
        )}
      </div>

      {isOrganizer && hasTeams && (
        <p className="flex items-center gap-1.5 text-[12px] text-[#94A3B8]">
          <ArrowLeftRight size={13} aria-hidden="true" className="text-[#34D399]" />
          Toca cualquier ficha en el campo o en la lista para cambiarla de equipo.
        </p>
      )}

      {/* Tactical SVG pitch */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0F241C]">
        <div className="relative aspect-[5/3] w-full min-h-[270px]">
          <PitchSvg variant="tactical" className="absolute inset-0 h-full w-full" />

          {/* Team labels on pitch */}
          <span className="pointer-events-none absolute top-2.5 left-3 rounded-md bg-[#0B1120]/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
            Equipo A
          </span>
          <span className="pointer-events-none absolute top-2.5 right-3 rounded-md bg-[#0B1120]/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#38BDF8] uppercase">
            Equipo B
          </span>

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
                title={`${token.name} · ${token.pos} · Nivel ${token.skill}/5${isOrganizer ? ' (toca para cambiar equipo)' : ''}`}
                aria-label={`${token.name}, ${token.pos}, Equipo ${token.side}, nivel ${token.skill} de 5${isOrganizer ? '. Toca para cambiar de equipo' : ''}`}
                className={cn(
                  'absolute flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl outline-none select-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F241C]',
                  isOrganizer ? 'cursor-pointer active:scale-[0.94]' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'font-display-num flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold shadow-md sm:h-8 sm:w-8 sm:text-xs',
                    isTeamA
                      ? 'border-[#34D399] bg-[#10B981] text-[#022C22]'
                      : 'border-[#7DD3FC] bg-[#0F172A] text-[#38BDF8]',
                  )}
                >
                  {token.pos}
                </span>
                <span className="mt-0.5 max-w-[58px] truncate rounded bg-[#0B1120]/85 px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[#F8FAFC] sm:max-w-[78px]">
                  {token.name}
                </span>
              </motion.button>
            );
          })}

          {!hasTeams && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/55 px-6 text-center backdrop-blur-[1px]">
              <p className="text-[18px] font-bold text-[#F8FAFC]">Equipos sin sortear</p>
              <p className="mt-1 max-w-xs text-[13px] text-[#94A3B8]">
                {isOrganizer
                  ? 'Pulsa «Equilibrar equipos» para repartir porteros y líneas según nivel.'
                  : 'El organizador aún no ha equilibrado las alineaciones.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Team lists in 2 columns */}
      {hasTeams && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(['A', 'B'] as const).map((side) => {
            const list = (side === 'A' ? teamA : teamB).slice().sort((a, b) => {
              const ia = LINE_ORDER.indexOf(getEntryPosition(a, profilesById));
              const ib = LINE_ORDER.indexOf(getEntryPosition(b, profilesById));
              return ia - ib || getEntrySkill(b, profilesById) - getEntrySkill(a, profilesById);
            });
            const isTeamA = side === 'A';
            return (
              <div
                key={side}
                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E293B]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
                  <span className="flex items-center gap-2 text-[13px] font-bold text-[#F8FAFC]">
                    <span
                      className={cn(
                        'h-2.5 w-2.5 rounded-full',
                        isTeamA ? 'bg-[#10B981]' : 'bg-[#38BDF8]',
                      )}
                    />
                    Equipo {side}
                  </span>
                  <span className="font-display-num text-[14px] font-semibold text-[#94A3B8]">
                    {list.length} jug.
                  </span>
                </div>
                <ul className="divide-y divide-white/[0.06]">
                  {list.map((entry) => {
                    const pos = getEntryPosition(entry, profilesById);
                    const skill = getEntrySkill(entry, profilesById);
                    const fullName = getEntryName(entry, profilesById);
                    return (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PlayerAvatar
                            id={entry.playerId ?? entry.id}
                            name={fullName}
                            size="sm"
                            isGuest={entry.isGuest}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[13px] font-semibold text-[#F8FAFC]">
                                {fullName}
                              </span>
                              {entry.isGuest && (
                                <span className="shrink-0 rounded border border-white/15 bg-white/5 px-1 py-0.5 text-[9px] leading-none font-bold text-[#94A3B8] uppercase">
                                  INV
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <PositionBadge position={pos} size="sm" />
                              <SkillStars level={skill} size="sm" />
                            </div>
                          </div>
                        </div>
                        {isOrganizer && (
                          <button
                            type="button"
                            onClick={() => onSwapTeam(entry.id, isTeamA ? 'B' : 'A')}
                            aria-label={`Mover a Equipo ${isTeamA ? 'B' : 'A'}`}
                            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-lg border border-white/10 bg-[#0F172A] px-2.5 text-[12px] font-semibold text-[#94A3B8] transition-colors hover:border-white/25 hover:text-[#F8FAFC] active:scale-[0.96]"
                          >
                            <ArrowLeftRight size={13} aria-hidden="true" />
                            <span className="font-display-num text-[14px]">
                              {isTeamA ? 'B' : 'A'}
                            </span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Unassigned players */}
      {unassigned.length > 0 && hasTeams && (
        <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
          <div className="mb-2.5 text-[12px] font-semibold text-[#94A3B8]">
            Sin asignar · <span className="font-display-num text-[14px]">{unassigned.length}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unassigned.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0F172A] px-3 py-1.5 text-[13px] font-medium text-[#F8FAFC]"
              >
                <span>{getEntryShortName(entry, profilesById)}</span>
                {isOrganizer && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSwapTeam(entry.id, 'A')}
                      className="font-display-num inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#10B981]/40 bg-[#10B981]/15 px-2 text-[14px] font-bold text-[#34D399] active:scale-[0.96]"
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwapTeam(entry.id, 'B')}
                      className="font-display-num inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2 text-[14px] font-bold text-[#38BDF8] active:scale-[0.96]"
                    >
                      B
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
