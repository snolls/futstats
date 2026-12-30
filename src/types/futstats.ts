export type Position = 'POR' | 'DEF' | 'MED' | 'DEL';
export type MatchFormat = 'F5' | 'F7' | 'F11';
export type MatchStatus = 'open' | 'closed' | 'completed' | 'cancelled';
export type RoleSlot = 'GK' | 'FIELD';
export type EnrollmentStatus = 'confirmed' | 'waitlist' | 'cancelled';
export type AttendanceStatus = 'pending' | 'attended' | 'no_show' | 'excused';
export type PaymentStatus = 'pending' | 'notified' | 'paid' | 'exempt';
export type TeamSide = 'A' | 'B';
export type UserRole = 'organizer' | 'player';

export interface Profile {
  id: string;
  fullName: string;
  nickname?: string | null;
  phoneBizum?: string | null;
  primaryPosition: Position;
  secondaryPosition?: Position | null;
  skillLevel: 1 | 2 | 3 | 4 | 5;
  role: UserRole;
  attendedCount: number;
  noshowCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Match {
  id: string;
  organizerId: string;
  title: string;
  format: MatchFormat;
  status: MatchStatus;
  scheduledAt: string;
  location: string;
  pitchName?: string | null;
  totalPitchCost: number;
  bizumPhone: string;
  maxGkSlots: number;
  maxFieldSlots: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MatchPlayer {
  id: string;
  matchId: string;
  playerId: string | null;
  isGuest: boolean;
  guestName: string | null;
  guestSkillLevel: number | null;
  guestPosition?: Position | null;
  roleSlot: RoleSlot;
  enrollmentStatus: EnrollmentStatus;
  attendanceStatus: AttendanceStatus;
  paymentStatus: PaymentStatus;
  teamSide: TeamSide | null;
  amountDue: number;
  joinedAt: string;
  cancelledAt?: string | null;
  notifiedAt?: string | null;
  paidAt?: string | null;
}

export interface PlayerBalance {
  playerId: string;
  fullName: string;
  isGuest?: boolean;
  openDebtsCount: number;
  pendingAmount: number;
  notifiedAmount: number;
  totalOwed: number;
}

export interface CreateMatchInput {
  title: string;
  format: MatchFormat;
  scheduledAt: string;
  location: string;
  pitchName?: string;
  totalPitchCost: number;
  bizumPhone: string;
  maxGkSlots?: number;
  maxFieldSlots?: number;
  notes?: string;
}

export interface AddGuestInput {
  matchId: string;
  guestName: string;
  roleSlot: RoleSlot;
  guestSkillLevel: 1 | 2 | 3 | 4 | 5;
  guestPosition?: Position;
}

export interface FormatPreset {
  format: MatchFormat;
  label: string;
  shortLabel: string;
  maxGkSlots: number;
  maxFieldSlots: number;
  totalSlots: number;
}

export const FORMAT_PRESETS: Record<MatchFormat, FormatPreset> = {
  F5: {
    format: 'F5',
    label: 'Fútbol 5',
    shortLabel: '5 vs 5',
    maxGkSlots: 2,
    maxFieldSlots: 8,
    totalSlots: 10,
  },
  F7: {
    format: 'F7',
    label: 'Fútbol 7',
    shortLabel: '7 vs 7',
    maxGkSlots: 2,
    maxFieldSlots: 12,
    totalSlots: 14,
  },
  F11: {
    format: 'F11',
    label: 'Fútbol 11',
    shortLabel: '11 vs 11',
    maxGkSlots: 2,
    maxFieldSlots: 20,
    totalSlots: 22,
  },
};
