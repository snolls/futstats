import type {
  AttendanceStatus,
  MatchPlayer,
  MatchStatus,
  Position,
  Profile,
} from '@/types/futstats';

export function formatEur(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} €`;
}

export function formatMatchDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
    .format(date)
    .replace('.', '')
    .toUpperCase();
}

export function formatMatchLongDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatMatchTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getEntryName(
  entry: MatchPlayer,
  profilesById: Record<string, Profile>,
): string {
  if (entry.isGuest) return entry.guestName ?? 'Invitado';
  if (entry.playerId && profilesById[entry.playerId]) {
    return profilesById[entry.playerId].fullName;
  }
  return 'Jugador';
}

export function getEntryShortName(
  entry: MatchPlayer,
  profilesById: Record<string, Profile>,
): string {
  if (entry.isGuest) {
    const raw = entry.guestName ?? 'Invitado';
    return raw.split(' ')[0];
  }
  if (entry.playerId && profilesById[entry.playerId]) {
    const p = profilesById[entry.playerId];
    return p.nickname || p.fullName.split(' ')[0];
  }
  return 'Jugador';
}

export function getEntryPosition(
  entry: MatchPlayer,
  profilesById: Record<string, Profile>,
): Position {
  if (entry.roleSlot === 'GK') return 'POR';
  const raw = entry.isGuest
    ? entry.guestPosition
    : entry.playerId
      ? profilesById[entry.playerId]?.primaryPosition
      : entry.guestPosition;
  if (raw === 'POR' || raw === 'DEF' || raw === 'MED' || raw === 'DEL') {
    return raw;
  }
  return 'MED';
}

export function getEntrySkill(
  entry: MatchPlayer,
  profilesById: Record<string, Profile>,
): number {
  if (entry.isGuest) return entry.guestSkillLevel ?? 3;
  if (entry.playerId && profilesById[entry.playerId]) {
    return profilesById[entry.playerId].skillLevel;
  }
  return 3;
}

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  open: 'Abierto',
  closed: 'Cerrado',
  completed: 'Finalizado',
  cancelled: 'Cancelado',
};

export const ATTENDANCE_STATUS_LABEL: Record<AttendanceStatus, string> = {
  pending: 'Sin marcar',
  attended: 'Asistió',
  no_show: 'No-show',
  excused: 'Justificado',
};

export const POSITION_LABELS: Record<Position, string> = {
  POR: 'Portero',
  DEF: 'Defensa',
  MED: 'Medio',
  DEL: 'Delantero',
};
