import { FORMAT_PRESETS, type Match, type MatchPlayer, type PaymentStatus, type Profile } from '@/types/futstats';

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  paid: 'PAGADO',
  notified: 'AVISADO',
  pending: 'PENDIENTE',
  exempt: 'EXENTO',
};

function formatCurrency(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} €`;
}

function formatDateEs(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getDisplayName(entry: MatchPlayer, profilesById: Record<string, Profile>): string {
  if (entry.isGuest) {
    return `${entry.guestName ?? 'Invitado'} (Invitado)`;
  }
  if (entry.playerId && profilesById[entry.playerId]) {
    return profilesById[entry.playerId].fullName;
  }
  return 'Jugador';
}

function getSkill(entry: MatchPlayer, profilesById: Record<string, Profile>): number {
  if (entry.isGuest) return entry.guestSkillLevel ?? 3;
  if (entry.playerId && profilesById[entry.playerId]) return profilesById[entry.playerId].skillLevel;
  return 3;
}

function formatPlayerLine(
  index: number,
  entry: MatchPlayer,
  profilesById: Record<string, Profile>,
): string {
  const name = getDisplayName(entry, profilesById);
  const roleTag = entry.roleSlot === 'GK' ? ' [POR]' : '';
  const noShowTag = entry.attendanceStatus === 'no_show' ? ' (No asistió)' : '';
  const status = PAYMENT_BADGE[entry.paymentStatus];
  return `${index}. ${name}${roleTag}${noShowTag} — ${status}`;
}

/**
 * Generates clean, editorial plain text ready to paste into WhatsApp.
 */
export function formatWhatsAppSummary(
  match: Match,
  players: readonly MatchPlayer[],
  profilesById: Record<string, Profile>,
): string {
  const preset = FORMAT_PRESETS[match.format];
  const confirmed = players
    .filter((p) => p.enrollmentStatus === 'confirmed')
    .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt));

  const waitlist = players
    .filter((p) => p.enrollmentStatus === 'waitlist')
    .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt));

  const billable = confirmed.filter((p) => p.paymentStatus !== 'exempt');
  const avgFee = billable.length > 0 ? match.totalPitchCost / billable.length : 0;

  const collected = billable
    .filter((p) => p.paymentStatus === 'paid')
    .reduce((sum, p) => sum + p.amountDue, 0);
  const notified = billable
    .filter((p) => p.paymentStatus === 'notified')
    .reduce((sum, p) => sum + p.amountDue, 0);
  const pending = billable
    .filter((p) => p.paymentStatus === 'pending')
    .reduce((sum, p) => sum + p.amountDue, 0);

  const lines: string[] = [];
  lines.push(`FUTSTATS · ${match.title.toUpperCase()}`);
  lines.push(`${preset.label} (${preset.shortLabel}) · ${formatDateEs(match.scheduledAt)}`);
  lines.push(`Campo: ${match.location}${match.pitchName ? ` — ${match.pitchName}` : ''}`);
  lines.push(
    `Cuota aprox.: ${formatCurrency(avgFee)} / jugador · Total campo: ${formatCurrency(match.totalPitchCost)}`,
  );
  lines.push(`Bizum: ${match.bizumPhone}`);
  lines.push('');

  const hasTeams = confirmed.some((p) => p.teamSide === 'A' || p.teamSide === 'B');

  if (hasTeams) {
    const teamA = confirmed.filter((p) => p.teamSide === 'A');
    const teamB = confirmed.filter((p) => p.teamSide === 'B');
    const unassigned = confirmed.filter((p) => !p.teamSide);

    const avgA =
      teamA.length > 0
        ? teamA.reduce((acc, p) => acc + getSkill(p, profilesById), 0) / teamA.length
        : 0;
    const avgB =
      teamB.length > 0
        ? teamB.reduce((acc, p) => acc + getSkill(p, profilesById), 0) / teamB.length
        : 0;

    lines.push(`EQUIPO A (${teamA.length} · media ${avgA.toFixed(2).replace('.', ',')})`);
    teamA.forEach((p, i) => lines.push(formatPlayerLine(i + 1, p, profilesById)));
    lines.push('');

    lines.push(`EQUIPO B (${teamB.length} · media ${avgB.toFixed(2).replace('.', ',')})`);
    teamB.forEach((p, i) => lines.push(formatPlayerLine(i + 1, p, profilesById)));

    if (unassigned.length > 0) {
      lines.push('');
      lines.push(`SIN EQUIPO (${unassigned.length})`);
      unassigned.forEach((p, i) => lines.push(formatPlayerLine(i + 1, p, profilesById)));
    }
  } else {
    const gks = confirmed.filter((p) => p.roleSlot === 'GK');
    const field = confirmed.filter((p) => p.roleSlot === 'FIELD');

    lines.push(`PORTEROS (${gks.length}/${match.maxGkSlots})`);
    if (gks.length === 0) {
      lines.push('— Sin porteros inscritos');
    } else {
      gks.forEach((p, i) => lines.push(formatPlayerLine(i + 1, p, profilesById)));
    }
    lines.push('');

    lines.push(`TITULARES DE CAMPO (${field.length}/${match.maxFieldSlots})`);
    if (field.length === 0) {
      lines.push('— Sin jugadores inscritos');
    } else {
      field.forEach((p, i) => lines.push(formatPlayerLine(i + 1, p, profilesById)));
    }
  }

  if (waitlist.length > 0) {
    lines.push('');
    lines.push(`LISTA DE ESPERA (${waitlist.length})`);
    waitlist.forEach((p, i) => {
      const slot = p.roleSlot === 'GK' ? '[POR]' : '[CAMPO]';
      lines.push(`${i + 1}. ${getDisplayName(p, profilesById)} ${slot}`);
    });
  }

  lines.push('');
  lines.push(
    `Resumen caja · Recaudado: ${formatCurrency(collected)} · Avisado: ${formatCurrency(notified)} · Pendiente: ${formatCurrency(pending)}`,
  );

  return lines.join('\n');
}
