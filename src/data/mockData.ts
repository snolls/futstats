import { splitPitchCost } from '@/domain/costSplitter';
import { balanceTeams } from '@/domain/teamBalancer';
import { FORMAT_PRESETS, type Match, type MatchPlayer, type Profile } from '@/types/futstats';

export const ORGANIZER_USER_ID = 'p-01'; // Alejandro Morales
export const DEMO_PLAYER_USER_ID = 'p-02'; // Diego Navas

const NOW_ISO = '2026-12-30T10:00:00.000Z';

function makeProfile(
  id: string,
  fullName: string,
  nickname: string,
  phoneBizum: string,
  primaryPosition: Profile['primaryPosition'],
  secondaryPosition: Profile['secondaryPosition'],
  skillLevel: Profile['skillLevel'],
  role: Profile['role'],
  attendedCount: number,
  noshowCount: number,
): Profile {
  return {
    id,
    fullName,
    nickname,
    phoneBizum,
    primaryPosition,
    secondaryPosition,
    skillLevel,
    role,
    attendedCount,
    noshowCount,
    createdAt: '2026-09-01T10:00:00.000Z',
    updatedAt: NOW_ISO,
  };
}

export const INITIAL_PROFILES: Profile[] = [
  makeProfile('p-01', 'Alejandro Morales', 'Ale', '612 345 678', 'MED', 'DEF', 4, 'organizer', 26, 0),
  makeProfile('p-02', 'Diego Navas', 'Dieguito', '622 418 903', 'DEL', 'MED', 4, 'player', 21, 1),
  makeProfile('p-03', 'Sergio Herrero', 'Sergi', '634 112 789', 'POR', null, 4, 'player', 24, 0),
  makeProfile('p-04', 'Iván Castaño', 'Ivi', '645 908 231', 'POR', null, 3, 'player', 17, 2),
  makeProfile('p-05', 'Pablo Domínguez', 'Pablito', '651 334 120', 'DEF', 'MED', 4, 'player', 19, 1),
  makeProfile('p-06', 'Carlos Benítez', 'Charly', '663 771 540', 'DEF', null, 3, 'player', 15, 0),
  makeProfile('p-07', 'Javier Ortega', 'Javi', '677 204 812', 'DEF', 'POR', 3, 'player', 14, 3),
  makeProfile('p-08', 'Rubén Salgado', 'Rubi', '689 551 094', 'DEF', 'MED', 5, 'player', 22, 0),
  makeProfile('p-09', 'Álvaro Mendoza', 'Alva', '611 892 433', 'MED', 'DEL', 5, 'player', 20, 1),
  makeProfile('p-10', 'Adrián Peñalver', 'Adri', '628 403 119', 'MED', 'DEF', 3, 'player', 18, 2),
  makeProfile('p-11', 'Marcos Valiente', 'Marquitos', '639 667 281', 'MED', null, 2, 'player', 11, 2),
  makeProfile('p-12', 'Hugo Serrano', 'Hugo', '644 128 776', 'MED', 'DEL', 4, 'player', 16, 0),
  makeProfile('p-13', 'Nicolás Cabrera', 'Nico', '656 783 412', 'DEL', 'MED', 5, 'player', 23, 1),
  makeProfile('p-14', 'Daniel Vázquez', 'Dani', '669 310 584', 'DEL', null, 3, 'player', 13, 3),
  makeProfile('p-15', 'Mateo Lozano', 'Teo', '674 995 203', 'DEL', 'MED', 2, 'player', 9, 1),
  makeProfile('p-16', 'Raúl Carrasco', 'Raulito', '682 440 618', 'DEF', null, 4, 'player', 18, 0),
  makeProfile('p-17', 'Fernando Aguilera', 'Fer', '695 217 840', 'MED', 'DEF', 3, 'player', 12, 1),
  makeProfile('p-18', 'Óscar Roldán', 'Óscar', '607 539 144', 'DEL', null, 4, 'player', 15, 2),
  makeProfile('p-19', 'Lucas Gallardo', 'Luqui', '618 672 309', 'POR', 'DEF', 2, 'player', 8, 1),
  makeProfile('p-20', 'Gonzalo Pardo', 'Gonza', '629 884 751', 'DEF', 'MED', 2, 'player', 10, 4),
];

export const INITIAL_MATCHES: Match[] = [
  {
    id: 'm-f7-next',
    organizerId: ORGANIZER_USER_ID,
    title: 'Jueves 20:30 — Campo 3',
    format: 'F7',
    status: 'open',
    scheduledAt: '2026-12-31T20:30:00.000Z',
    location: 'Polideportivo Dehesa Vieja',
    pitchName: 'Campo 3 (Césped artificial)',
    totalPitchCost: 98,
    bizumPhone: '612 345 678',
    maxGkSlots: FORMAT_PRESETS.F7.maxGkSlots,
    maxFieldSlots: FORMAT_PRESETS.F7.maxFieldSlots,
    notes: 'Traer camiseta clara y oscura por si acaso. Llegar 15 min antes.',
    createdAt: '2026-12-26T09:00:00.000Z',
    updatedAt: NOW_ISO,
  },
  {
    id: 'm-f5-sala',
    organizerId: ORGANIZER_USER_ID,
    title: 'Pachanga Sala — Pabellón Norte',
    format: 'F5',
    status: 'open',
    scheduledAt: '2027-01-03T19:00:00.000Z',
    location: 'Pabellón Norte',
    pitchName: 'Pista Central Parquet',
    totalPitchCost: 55,
    bizumPhone: '612 345 678',
    maxGkSlots: FORMAT_PRESETS.F5.maxGkSlots,
    maxFieldSlots: FORMAT_PRESETS.F5.maxFieldSlots,
    notes: 'Solo zapatilla lisa de fútbol sala. Balón lo lleva Alejandro.',
    createdAt: '2026-12-27T11:30:00.000Z',
    updatedAt: NOW_ISO,
  },
  {
    id: 'm-f11-sun',
    organizerId: ORGANIZER_USER_ID,
    title: 'Domingo 10:00 — Anexo Municipal',
    format: 'F11',
    status: 'open',
    scheduledAt: '2027-01-04T10:00:00.000Z',
    location: 'Complejo Anexo Municipal',
    pitchName: 'Campo 1 (Fútbol 11)',
    totalPitchCost: 160,
    bizumPhone: '612 345 678',
    maxGkSlots: FORMAT_PRESETS.F11.maxGkSlots,
    maxFieldSlots: FORMAT_PRESETS.F11.maxFieldSlots,
    notes: 'Partido largo 2x45. Necesitamos 4 jugadores más para cerrar convocatoria.',
    createdAt: '2026-12-28T08:15:00.000Z',
    updatedAt: NOW_ISO,
  },
  {
    id: 'm-f7-prev',
    organizerId: ORGANIZER_USER_ID,
    title: 'Jueves pasado — Campo 3',
    format: 'F7',
    status: 'completed',
    scheduledAt: '2026-12-24T20:30:00.000Z',
    location: 'Polideportivo Dehesa Vieja',
    pitchName: 'Campo 3 (Césped artificial)',
    totalPitchCost: 98,
    bizumPhone: '612 345 678',
    maxGkSlots: FORMAT_PRESETS.F7.maxGkSlots,
    maxFieldSlots: FORMAT_PRESETS.F7.maxFieldSlots,
    notes: 'Partidazo intenso (6-5 para el Equipo A).',
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-24T23:00:00.000Z',
  },
];

function profilesMap(profiles: readonly Profile[]): Record<string, Profile> {
  return Object.fromEntries(profiles.map((p) => [p.id, p]));
}

function hydrateMatchEntries(
  match: Match,
  rawEntries: MatchPlayer[],
  byId: Record<string, Profile>,
  assignTeams: boolean,
): MatchPlayer[] {
  const split = splitPitchCost(match.totalPitchCost, rawEntries);
  const balanced = assignTeams ? balanceTeams(rawEntries, byId) : null;

  return rawEntries.map((entry) => ({
    ...entry,
    amountDue: split.amounts[entry.id] ?? 0,
    teamSide: balanced && entry.enrollmentStatus === 'confirmed'
      ? balanced.assignments[entry.id] ?? null
      : entry.teamSide,
  }));
}

function buildInitialMatchPlayers(): MatchPlayer[] {
  const byId = profilesMap(INITIAL_PROFILES);

  // 1) F7 Next: 14 confirmed (2 GK + 12 FIELD, incl. 1 manual guest), 2 waitlist, mixed payments
  const m1Raw: MatchPlayer[] = [
    { id: 'mp-101', matchId: 'm-f7-next', playerId: 'p-03', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:10:00.000Z', paidAt: '2026-12-27T12:00:00.000Z' },
    { id: 'mp-102', matchId: 'm-f7-next', playerId: 'p-04', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'notified', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:14:00.000Z', notifiedAt: '2026-12-29T18:20:00.000Z' },
    { id: 'mp-103', matchId: 'm-f7-next', playerId: 'p-01', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:05:00.000Z', paidAt: '2026-12-26T09:05:00.000Z' },
    { id: 'mp-104', matchId: 'm-f7-next', playerId: 'p-02', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:20:00.000Z' },
    { id: 'mp-105', matchId: 'm-f7-next', playerId: 'p-05', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:25:00.000Z', paidAt: '2026-12-28T10:15:00.000Z' },
    { id: 'mp-106', matchId: 'm-f7-next', playerId: 'p-06', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T09:42:00.000Z', paidAt: '2026-12-28T14:40:00.000Z' },
    { id: 'mp-107', matchId: 'm-f7-next', playerId: 'p-08', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T10:02:00.000Z', paidAt: '2026-12-27T19:00:00.000Z' },
    { id: 'mp-108', matchId: 'm-f7-next', playerId: 'p-09', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'notified', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T10:15:00.000Z', notifiedAt: '2026-12-29T20:10:00.000Z' },
    { id: 'mp-109', matchId: 'm-f7-next', playerId: 'p-10', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T10:33:00.000Z' },
    { id: 'mp-110', matchId: 'm-f7-next', playerId: 'p-11', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T11:05:00.000Z', paidAt: '2026-12-29T09:05:00.000Z' },
    { id: 'mp-111', matchId: 'm-f7-next', playerId: 'p-12', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T11:48:00.000Z', paidAt: '2026-12-29T13:30:00.000Z' },
    { id: 'mp-112', matchId: 'm-f7-next', playerId: 'p-13', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'notified', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T12:12:00.000Z', notifiedAt: '2026-12-29T21:00:00.000Z' },
    { id: 'mp-113', matchId: 'm-f7-next', playerId: 'p-14', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T12:40:00.000Z' },
    // Manual guest without account
    { id: 'mp-114', matchId: 'm-f7-next', playerId: null, isGuest: true, guestName: 'Miki (Amigo de Pablo)', guestSkillLevel: 3, guestPosition: 'DEL', roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-26T13:10:00.000Z' },
    // 2 Waitlist
    { id: 'mp-115', matchId: 'm-f7-next', playerId: 'p-16', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'waitlist', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T08:30:00.000Z' },
    { id: 'mp-116', matchId: 'm-f7-next', playerId: 'p-17', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'waitlist', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T11:45:00.000Z' },
  ];

  // 2) F5 Sala: 10 slots (2 GK + 8 FIELD), 8 confirmed (1 GK + 7 FIELD -> 1 POR & 1 FIELD open)
  const m2Raw: MatchPlayer[] = [
    { id: 'mp-201', matchId: 'm-f5-sala', playerId: 'p-03', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T12:00:00.000Z', paidAt: '2026-12-28T10:00:00.000Z' },
    { id: 'mp-202', matchId: 'm-f5-sala', playerId: 'p-01', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T11:40:00.000Z', paidAt: '2026-12-27T11:40:00.000Z' },
    { id: 'mp-203', matchId: 'm-f5-sala', playerId: 'p-08', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'notified', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T12:15:00.000Z', notifiedAt: '2026-12-29T16:00:00.000Z' },
    { id: 'mp-204', matchId: 'm-f5-sala', playerId: 'p-09', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T12:30:00.000Z' },
    { id: 'mp-205', matchId: 'm-f5-sala', playerId: 'p-12', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T13:05:00.000Z' },
    { id: 'mp-206', matchId: 'm-f5-sala', playerId: 'p-13', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T13:40:00.000Z', paidAt: '2026-12-28T18:20:00.000Z' },
    { id: 'mp-207', matchId: 'm-f5-sala', playerId: 'p-15', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T14:10:00.000Z' },
    { id: 'mp-208', matchId: 'm-f5-sala', playerId: 'p-18', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-27T15:00:00.000Z' },
  ];

  // 3) F11 Sun: 22 slots (2 GK + 20 FIELD), 18 confirmed (2 GK + 16 FIELD)
  const f11FieldIds = [
    'p-01', 'p-02', 'p-05', 'p-06', 'p-07', 'p-08', 'p-09', 'p-10',
    'p-11', 'p-12', 'p-13', 'p-14', 'p-15', 'p-16', 'p-17', 'p-18',
  ];
  const m3Raw: MatchPlayer[] = [
    { id: 'mp-301', matchId: 'm-f11-sun', playerId: 'p-03', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-28T08:30:00.000Z', paidAt: '2026-12-29T10:00:00.000Z' },
    { id: 'mp-302', matchId: 'm-f11-sun', playerId: 'p-19', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'pending', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-28T08:45:00.000Z' },
    ...f11FieldIds.map((pid, idx): MatchPlayer => ({
      id: `mp-${303 + idx}`,
      matchId: 'm-f11-sun',
      playerId: pid,
      isGuest: false,
      guestName: null,
      guestSkillLevel: null,
      roleSlot: 'FIELD',
      enrollmentStatus: 'confirmed',
      attendanceStatus: 'pending',
      paymentStatus: idx < 8 ? 'paid' : idx < 11 ? 'notified' : 'pending',
      teamSide: null,
      amountDue: 0,
      joinedAt: `2026-12-28T${String(9 + Math.floor(idx / 4)).padStart(2, '0')}:${String((idx % 4) * 12).padStart(2, '0')}:00.000Z`,
      paidAt: idx < 8 ? '2026-12-29T11:00:00.000Z' : null,
      notifiedAt: idx >= 8 && idx < 11 ? '2026-12-29T19:00:00.000Z' : null,
    })),
  ];

  // 4) F7 Completed: 14 confirmed, 1 no_show keeping pending fee, 1 pending + 1 notified
  const m4Raw: MatchPlayer[] = [
    { id: 'mp-401', matchId: 'm-f7-prev', playerId: 'p-03', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:05:00.000Z', paidAt: '2026-12-24T22:00:00.000Z' },
    { id: 'mp-402', matchId: 'm-f7-prev', playerId: 'p-04', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'GK', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:12:00.000Z', paidAt: '2026-12-24T22:05:00.000Z' },
    { id: 'mp-403', matchId: 'm-f7-prev', playerId: 'p-01', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:00:00.000Z', paidAt: '2026-12-24T21:50:00.000Z' },
    { id: 'mp-404', matchId: 'm-f7-prev', playerId: 'p-02', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:20:00.000Z', paidAt: '2026-12-24T22:15:00.000Z' },
    { id: 'mp-405', matchId: 'm-f7-prev', playerId: 'p-05', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:25:00.000Z', paidAt: '2026-12-24T22:20:00.000Z' },
    { id: 'mp-406', matchId: 'm-f7-prev', playerId: 'p-06', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:35:00.000Z', paidAt: '2026-12-25T09:10:00.000Z' },
    // no_show retaining fee!
    { id: 'mp-407', matchId: 'm-f7-prev', playerId: 'p-07', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'no_show', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:42:00.000Z' },
    { id: 'mp-408', matchId: 'm-f7-prev', playerId: 'p-08', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T10:50:00.000Z', paidAt: '2026-12-24T22:30:00.000Z' },
    { id: 'mp-409', matchId: 'm-f7-prev', playerId: 'p-09', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T11:02:00.000Z', paidAt: '2026-12-25T11:00:00.000Z' },
    { id: 'mp-410', matchId: 'm-f7-prev', playerId: 'p-12', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T11:18:00.000Z', paidAt: '2026-12-24T23:10:00.000Z' },
    { id: 'mp-411', matchId: 'm-f7-prev', playerId: 'p-13', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T11:30:00.000Z', paidAt: '2026-12-25T08:40:00.000Z' },
    // pending debt
    { id: 'mp-412', matchId: 'm-f7-prev', playerId: 'p-14', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'pending', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T11:45:00.000Z' },
    // notified debt
    { id: 'mp-413', matchId: 'm-f7-prev', playerId: 'p-20', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'notified', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T12:00:00.000Z', notifiedAt: '2026-12-26T16:20:00.000Z' },
    { id: 'mp-414', matchId: 'm-f7-prev', playerId: 'p-16', isGuest: false, guestName: null, guestSkillLevel: null, roleSlot: 'FIELD', enrollmentStatus: 'confirmed', attendanceStatus: 'attended', paymentStatus: 'paid', teamSide: null, amountDue: 0, joinedAt: '2026-12-18T12:15:00.000Z', paidAt: '2026-12-25T14:00:00.000Z' },
  ];

  return [
    ...hydrateMatchEntries(INITIAL_MATCHES[0], m1Raw, byId, true),
    ...hydrateMatchEntries(INITIAL_MATCHES[1], m2Raw, byId, false),
    ...hydrateMatchEntries(INITIAL_MATCHES[2], m3Raw, byId, false),
    ...hydrateMatchEntries(INITIAL_MATCHES[3], m4Raw, byId, true),
  ];
}

export const INITIAL_MATCH_PLAYERS: MatchPlayer[] = buildInitialMatchPlayers();
