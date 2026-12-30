import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import {
  INITIAL_MATCHES,
  INITIAL_MATCH_PLAYERS,
  INITIAL_PROFILES,
  ORGANIZER_USER_ID,
} from '@/data/mockData';
import { splitPitchCost } from '@/domain/costSplitter';
import { balanceTeams } from '@/domain/teamBalancer';
import {
  FORMAT_PRESETS,
  type AddGuestInput,
  type AttendanceStatus,
  type CreateMatchInput,
  type Match,
  type MatchPlayer,
  type PaymentStatus,
  type PlayerBalance,
  type Profile,
  type RoleSlot,
  type TeamSide,
} from '@/types/futstats';

const STORAGE_KEY = 'futstats_state_v1';

interface FutstatsState {
  profiles: Profile[];
  matches: Match[];
  matchPlayers: MatchPlayer[];
  activeUserId: string;
}

export interface LeaveMatchResult {
  cancelledEntryId: string;
  promoted: {
    entryId: string;
    playerId: string | null;
    name: string;
    roleSlot: RoleSlot;
  } | null;
}

type Action =
  | {
      type: 'JOIN_MATCH';
      payload: {
        matchId: string;
        playerId: string;
        roleSlot: RoleSlot;
        entryId: string;
        now: string;
      };
    }
  | {
      type: 'LEAVE_MATCH';
      payload: {
        matchId: string;
        playerId: string;
        now: string;
      };
    }
  | {
      type: 'ADD_GUEST';
      payload: {
        input: AddGuestInput;
        entryId: string;
        now: string;
      };
    }
  | {
      type: 'BALANCE_TEAMS';
      payload: {
        matchId: string;
      };
    }
  | {
      type: 'SWAP_PLAYER_TEAM';
      payload: {
        entryId: string;
        teamSide: TeamSide;
      };
    }
  | {
      type: 'NOTIFY_BIZUM';
      payload: {
        matchId: string;
        playerId: string;
        now: string;
      };
    }
  | {
      type: 'SET_PAYMENT';
      payload: {
        entryId: string;
        paymentStatus: PaymentStatus;
        now: string;
      };
    }
  | {
      type: 'SET_ATTENDANCE';
      payload: {
        entryId: string;
        attendanceStatus: AttendanceStatus;
        now: string;
      };
    }
  | {
      type: 'CREATE_MATCH';
      payload: {
        match: Match;
      };
    }
  | {
      type: 'UPDATE_PROFILE';
      payload: {
        profileId: string;
        patch: Partial<
          Pick<
            Profile,
            'fullName' | 'nickname' | 'phoneBizum' | 'primaryPosition' | 'secondaryPosition' | 'skillLevel'
          >
        >;
        now: string;
      };
    }
  | {
      type: 'SWITCH_USER';
      payload: {
        userId: string;
      };
    }
  | {
      type: 'RESET_DEMO';
    };

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function recalculateMatchFees(
  matchId: string,
  matches: readonly Match[],
  matchPlayers: MatchPlayer[],
): MatchPlayer[] {
  const match = matches.find((m) => m.id === matchId);
  if (!match) return matchPlayers;

  const entriesForMatch = matchPlayers.filter((mp) => mp.matchId === matchId);
  const split = splitPitchCost(match.totalPitchCost, entriesForMatch);

  return matchPlayers.map((mp) =>
    mp.matchId === matchId
      ? {
          ...mp,
          amountDue: split.amounts[mp.id] ?? 0,
        }
      : mp,
  );
}

function getProfilesByIdMap(profiles: readonly Profile[]): Record<string, Profile> {
  return Object.fromEntries(profiles.map((p) => [p.id, p]));
}

function getInitialState(): FutstatsState {
  const fallback: FutstatsState = {
    profiles: INITIAL_PROFILES,
    matches: INITIAL_MATCHES,
    matchPlayers: INITIAL_MATCH_PLAYERS,
    activeUserId: ORGANIZER_USER_ID,
  };

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<FutstatsState>;
    if (
      Array.isArray(parsed.profiles) &&
      parsed.profiles.length > 0 &&
      Array.isArray(parsed.matches) &&
      Array.isArray(parsed.matchPlayers) &&
      typeof parsed.activeUserId === 'string'
    ) {
      return {
        profiles: parsed.profiles,
        matches: parsed.matches,
        matchPlayers: parsed.matchPlayers,
        activeUserId: parsed.activeUserId,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function futstatsReducer(state: FutstatsState, action: Action): FutstatsState {
  switch (action.type) {
    case 'JOIN_MATCH': {
      const { matchId, playerId, roleSlot, entryId, now } = action.payload;
      const match = state.matches.find((m) => m.id === matchId);
      if (!match || match.status !== 'open') return state;

      const alreadyEnrolled = state.matchPlayers.some(
        (mp) =>
          mp.matchId === matchId &&
          mp.playerId === playerId &&
          (mp.enrollmentStatus === 'confirmed' || mp.enrollmentStatus === 'waitlist'),
      );
      if (alreadyEnrolled) return state;

      const confirmedCount = state.matchPlayers.filter(
        (mp) =>
          mp.matchId === matchId &&
          mp.roleSlot === roleSlot &&
          mp.enrollmentStatus === 'confirmed',
      ).length;

      const maxSlots = roleSlot === 'GK' ? match.maxGkSlots : match.maxFieldSlots;
      const enrollmentStatus = confirmedCount < maxSlots ? 'confirmed' : 'waitlist';

      const newEntry: MatchPlayer = {
        id: entryId,
        matchId,
        playerId,
        isGuest: false,
        guestName: null,
        guestSkillLevel: null,
        roleSlot,
        enrollmentStatus,
        attendanceStatus: 'pending',
        paymentStatus: 'pending',
        teamSide: null,
        amountDue: 0,
        joinedAt: now,
      };

      const nextEntries = recalculateMatchFees(
        matchId,
        state.matches,
        [...state.matchPlayers, newEntry],
      );

      return { ...state, matchPlayers: nextEntries };
    }

    case 'LEAVE_MATCH': {
      const { matchId, playerId, now } = action.payload;
      const match = state.matches.find((m) => m.id === matchId);
      if (!match || match.status !== 'open') return state;

      const leaving = state.matchPlayers.find(
        (mp) =>
          mp.matchId === matchId &&
          mp.playerId === playerId &&
          (mp.enrollmentStatus === 'confirmed' || mp.enrollmentStatus === 'waitlist'),
      );
      if (!leaving) return state;

      let candidateId: string | null = null;
      if (leaving.enrollmentStatus === 'confirmed') {
        const waitlistSameRole = state.matchPlayers
          .filter(
            (mp) =>
              mp.matchId === matchId &&
              mp.roleSlot === leaving.roleSlot &&
              mp.enrollmentStatus === 'waitlist',
          )
          .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt) || a.id.localeCompare(b.id));

        if (waitlistSameRole.length > 0) {
          candidateId = waitlistSameRole[0].id;
        }
      }

      const updated = state.matchPlayers.map((mp) => {
        if (mp.id === leaving.id) {
          return {
            ...mp,
            enrollmentStatus: 'cancelled' as const,
            attendanceStatus: 'excused' as const,
            teamSide: null,
            amountDue: 0,
            cancelledAt: now,
          };
        }
        if (candidateId && mp.id === candidateId) {
          return {
            ...mp,
            enrollmentStatus: 'confirmed' as const,
            teamSide: leaving.teamSide,
          };
        }
        return mp;
      });

      return {
        ...state,
        matchPlayers: recalculateMatchFees(matchId, state.matches, updated),
      };
    }

    case 'ADD_GUEST': {
      const { input, entryId, now } = action.payload;
      const match = state.matches.find((m) => m.id === input.matchId);
      if (!match || match.status !== 'open' || match.organizerId !== state.activeUserId) return state;

      const trimmedName = input.guestName.trim();
      if (!trimmedName) return state;

      const confirmedCount = state.matchPlayers.filter(
        (mp) =>
          mp.matchId === input.matchId &&
          mp.roleSlot === input.roleSlot &&
          mp.enrollmentStatus === 'confirmed',
      ).length;

      const maxSlots = input.roleSlot === 'GK' ? match.maxGkSlots : match.maxFieldSlots;
      const enrollmentStatus = confirmedCount < maxSlots ? 'confirmed' : 'waitlist';

      const guestEntry: MatchPlayer = {
        id: entryId,
        matchId: input.matchId,
        playerId: null,
        isGuest: true,
        guestName: trimmedName,
        guestSkillLevel: input.guestSkillLevel,
        guestPosition: input.guestPosition ?? (input.roleSlot === 'GK' ? 'POR' : 'MED'),
        roleSlot: input.roleSlot,
        enrollmentStatus,
        attendanceStatus: 'pending',
        paymentStatus: 'pending',
        teamSide: null,
        amountDue: 0,
        joinedAt: now,
      };

      const nextEntries = recalculateMatchFees(
        input.matchId,
        state.matches,
        [...state.matchPlayers, guestEntry],
      );

      return { ...state, matchPlayers: nextEntries };
    }

    case 'BALANCE_TEAMS': {
      const { matchId } = action.payload;
      const match = state.matches.find((m) => m.id === matchId);
      if (!match || match.organizerId !== state.activeUserId) return state;

      const byId = getProfilesByIdMap(state.profiles);
      const entriesForMatch = state.matchPlayers.filter((mp) => mp.matchId === matchId);
      const balanced = balanceTeams(entriesForMatch, byId);

      const matchPlayers = state.matchPlayers.map((mp) => {
        if (mp.matchId !== matchId) return mp;
        if (mp.enrollmentStatus !== 'confirmed') return { ...mp, teamSide: null };
        return {
          ...mp,
          teamSide: balanced.assignments[mp.id] ?? null,
        };
      });

      return { ...state, matchPlayers };
    }

    case 'SWAP_PLAYER_TEAM': {
      const { entryId, teamSide } = action.payload;
      const target = state.matchPlayers.find((mp) => mp.id === entryId);
      if (!target) return state;
      const match = state.matches.find((m) => m.id === target.matchId);
      if (!match || match.organizerId !== state.activeUserId) return state;

      const matchPlayers = state.matchPlayers.map((mp) =>
        mp.id === entryId && mp.enrollmentStatus === 'confirmed'
          ? { ...mp, teamSide }
          : mp,
      );
      return { ...state, matchPlayers };
    }

    case 'NOTIFY_BIZUM': {
      const { matchId, playerId, now } = action.payload;
      const matchPlayers = state.matchPlayers.map((mp) => {
        if (
          mp.matchId === matchId &&
          mp.playerId === playerId &&
          mp.enrollmentStatus === 'confirmed' &&
          mp.paymentStatus === 'pending'
        ) {
          return {
            ...mp,
            paymentStatus: 'notified' as const,
            notifiedAt: now,
          };
        }
        return mp;
      });
      return { ...state, matchPlayers };
    }

    case 'SET_PAYMENT': {
      const { entryId, paymentStatus, now } = action.payload;
      const target = state.matchPlayers.find((mp) => mp.id === entryId);
      if (!target) return state;

      const match = state.matches.find((m) => m.id === target.matchId);
      if (!match || match.organizerId !== state.activeUserId) return state;

      const updated = state.matchPlayers.map((mp) => {
        if (mp.id !== entryId) return mp;
        return {
          ...mp,
          paymentStatus,
          paidAt: paymentStatus === 'paid' ? now : null,
          notifiedAt: paymentStatus === 'notified' ? mp.notifiedAt ?? now : mp.notifiedAt,
        };
      });

      // Recalculate fees across the match whenever exempt status might change
      const nextEntries = recalculateMatchFees(target.matchId, state.matches, updated);
      return { ...state, matchPlayers: nextEntries };
    }

    case 'SET_ATTENDANCE': {
      const { entryId, attendanceStatus, now } = action.payload;
      const target = state.matchPlayers.find((mp) => mp.id === entryId);
      if (!target) return state;

      const match = state.matches.find((m) => m.id === target.matchId);
      if (!match || match.organizerId !== state.activeUserId) return state;

      const prevStatus = target.attendanceStatus;
      let attDelta = 0;
      let noshowDelta = 0;

      if (prevStatus === 'attended') attDelta -= 1;
      if (prevStatus === 'no_show') noshowDelta -= 1;
      if (attendanceStatus === 'attended') attDelta += 1;
      if (attendanceStatus === 'no_show') noshowDelta += 1;

      // Note: no_show intentionally keeps amountDue and paymentStatus unchanged.
      const matchPlayers = state.matchPlayers.map((mp) =>
        mp.id === entryId ? { ...mp, attendanceStatus } : mp,
      );

      const profiles =
        target.playerId && (attDelta !== 0 || noshowDelta !== 0)
          ? state.profiles.map((p) =>
              p.id === target.playerId
                ? {
                    ...p,
                    attendedCount: Math.max(0, p.attendedCount + attDelta),
                    noshowCount: Math.max(0, p.noshowCount + noshowDelta),
                    updatedAt: now,
                  }
                : p,
            )
          : state.profiles;

      return { ...state, matchPlayers, profiles };
    }

    case 'CREATE_MATCH': {
      return {
        ...state,
        matches: [action.payload.match, ...state.matches],
      };
    }

    case 'UPDATE_PROFILE': {
      const { profileId, patch, now } = action.payload;
      return {
        ...state,
        profiles: state.profiles.map((p) =>
          p.id === profileId ? { ...p, ...patch, updatedAt: now } : p,
        ),
      };
    }

    case 'SWITCH_USER': {
      const exists = state.profiles.some((p) => p.id === action.payload.userId);
      if (!exists) return state;
      return { ...state, activeUserId: action.payload.userId };
    }

    case 'RESET_DEMO': {
      return {
        profiles: INITIAL_PROFILES,
        matches: INITIAL_MATCHES,
        matchPlayers: INITIAL_MATCH_PLAYERS,
        activeUserId: ORGANIZER_USER_ID,
      };
    }

    default:
      return state;
  }
}

export interface FutstatsContextValue {
  profiles: Profile[];
  profilesById: Record<string, Profile>;
  matches: Match[];
  matchPlayers: MatchPlayer[];
  activeUser: Profile;
  activeUserId: string;
  isOrganizer: boolean;
  joinMatch: (matchId: string, roleSlot?: RoleSlot) => void;
  leaveMatch: (matchId: string) => LeaveMatchResult | null;
  addGuest: (input: AddGuestInput) => boolean;
  balanceMatchTeams: (matchId: string) => void;
  swapPlayerTeam: (entryId: string, teamSide: TeamSide) => void;
  notifyBizum: (matchId: string) => void;
  organizerSetPayment: (entryId: string, paymentStatus: PaymentStatus) => boolean;
  organizerSetAttendance: (entryId: string, attendanceStatus: AttendanceStatus) => boolean;
  createMatch: (input: CreateMatchInput) => Match;
  updateProfile: (
    patch: Partial<
      Pick<
        Profile,
        'fullName' | 'nickname' | 'phoneBizum' | 'primaryPosition' | 'secondaryPosition' | 'skillLevel'
      >
    >,
  ) => void;
  switchActiveUser: (userId: string) => void;
  resetDemoData: () => void;
  getPlayerBalances: () => PlayerBalance[];
  getMatchEntries: (matchId: string) => MatchPlayer[];
}

const FutstatsContext = createContext<FutstatsContextValue | null>(null);

export function FutstatsProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(futstatsReducer, undefined, getInitialState);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const profilesById = useMemo(() => getProfilesByIdMap(state.profiles), [state.profiles]);

  const activeUser = useMemo(
    () => profilesById[state.activeUserId] ?? state.profiles[0],
    [profilesById, state.activeUserId, state.profiles],
  );

  const isOrganizer = activeUser?.role === 'organizer';

  const joinMatch = useCallback(
    (matchId: string, roleSlot: RoleSlot = 'FIELD') => {
      dispatch({
        type: 'JOIN_MATCH',
        payload: {
          matchId,
          playerId: state.activeUserId,
          roleSlot,
          entryId: makeId('mp'),
          now: new Date().toISOString(),
        },
      });
    },
    [state.activeUserId],
  );

  const leaveMatch = useCallback(
    (matchId: string): LeaveMatchResult | null => {
      const match = state.matches.find((m) => m.id === matchId);
      if (!match || match.status !== 'open') return null;

      const leaving = state.matchPlayers.find(
        (mp) =>
          mp.matchId === matchId &&
          mp.playerId === state.activeUserId &&
          (mp.enrollmentStatus === 'confirmed' || mp.enrollmentStatus === 'waitlist'),
      );
      if (!leaving) return null;

      let promotedInfo: LeaveMatchResult['promoted'] = null;
      if (leaving.enrollmentStatus === 'confirmed') {
        const nextWaitlist = state.matchPlayers
          .filter(
            (mp) =>
              mp.matchId === matchId &&
              mp.roleSlot === leaving.roleSlot &&
              mp.enrollmentStatus === 'waitlist',
          )
          .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt) || a.id.localeCompare(b.id))[0];

        if (nextWaitlist) {
          const name = nextWaitlist.isGuest
            ? (nextWaitlist.guestName ?? 'Invitado')
            : (nextWaitlist.playerId ? profilesById[nextWaitlist.playerId]?.fullName ?? 'Jugador' : 'Jugador');

          promotedInfo = {
            entryId: nextWaitlist.id,
            playerId: nextWaitlist.playerId,
            name,
            roleSlot: nextWaitlist.roleSlot,
          };
        }
      }

      dispatch({
        type: 'LEAVE_MATCH',
        payload: {
          matchId,
          playerId: state.activeUserId,
          now: new Date().toISOString(),
        },
      });

      return {
        cancelledEntryId: leaving.id,
        promoted: promotedInfo,
      };
    },
    [profilesById, state.activeUserId, state.matchPlayers, state.matches],
  );

  const addGuest = useCallback(
    (input: AddGuestInput): boolean => {
      const match = state.matches.find((m) => m.id === input.matchId);
      if (
        !match ||
        match.status !== 'open' ||
        match.organizerId !== state.activeUserId ||
        !input.guestName.trim()
      ) {
        return false;
      }

      dispatch({
        type: 'ADD_GUEST',
        payload: {
          input,
          entryId: makeId('mp-g'),
          now: new Date().toISOString(),
        },
      });
      return true;
    },
    [state.activeUserId, state.matches],
  );

  const balanceMatchTeams = useCallback((matchId: string) => {
    dispatch({ type: 'BALANCE_TEAMS', payload: { matchId } });
  }, []);

  const swapPlayerTeam = useCallback((entryId: string, teamSide: TeamSide) => {
    dispatch({ type: 'SWAP_PLAYER_TEAM', payload: { entryId, teamSide } });
  }, []);

  const notifyBizum = useCallback(
    (matchId: string) => {
      dispatch({
        type: 'NOTIFY_BIZUM',
        payload: {
          matchId,
          playerId: state.activeUserId,
          now: new Date().toISOString(),
        },
      });
    },
    [state.activeUserId],
  );

  const organizerSetPayment = useCallback(
    (entryId: string, paymentStatus: PaymentStatus): boolean => {
      const target = state.matchPlayers.find((mp) => mp.id === entryId);
      if (!target) return false;
      const match = state.matches.find((m) => m.id === target.matchId);
      if (!match || match.organizerId !== state.activeUserId) return false;

      dispatch({
        type: 'SET_PAYMENT',
        payload: { entryId, paymentStatus, now: new Date().toISOString() },
      });
      return true;
    },
    [state.activeUserId, state.matchPlayers, state.matches],
  );

  const organizerSetAttendance = useCallback(
    (entryId: string, attendanceStatus: AttendanceStatus): boolean => {
      const target = state.matchPlayers.find((mp) => mp.id === entryId);
      if (!target) return false;
      const match = state.matches.find((m) => m.id === target.matchId);
      if (!match || match.organizerId !== state.activeUserId) return false;

      dispatch({
        type: 'SET_ATTENDANCE',
        payload: { entryId, attendanceStatus, now: new Date().toISOString() },
      });
      return true;
    },
    [state.activeUserId, state.matchPlayers, state.matches],
  );

  const createMatch = useCallback(
    (input: CreateMatchInput): Match => {
      const preset = FORMAT_PRESETS[input.format];
      const now = new Date().toISOString();
      const match: Match = {
        id: makeId('m'),
        organizerId: state.activeUserId,
        title: input.title.trim(),
        format: input.format,
        status: 'open',
        scheduledAt: input.scheduledAt,
        location: input.location.trim(),
        pitchName: input.pitchName?.trim() || null,
        totalPitchCost: Math.max(0, input.totalPitchCost),
        bizumPhone: input.bizumPhone.trim(),
        maxGkSlots: input.maxGkSlots ?? preset.maxGkSlots,
        maxFieldSlots: input.maxFieldSlots ?? preset.maxFieldSlots,
        notes: input.notes?.trim() || null,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'CREATE_MATCH', payload: { match } });
      return match;
    },
    [state.activeUserId],
  );

  const updateProfile = useCallback(
    (
      patch: Partial<
        Pick<
          Profile,
          'fullName' | 'nickname' | 'phoneBizum' | 'primaryPosition' | 'secondaryPosition' | 'skillLevel'
        >
      >,
    ) => {
      dispatch({
        type: 'UPDATE_PROFILE',
        payload: {
          profileId: state.activeUserId,
          patch,
          now: new Date().toISOString(),
        },
      });
    },
    [state.activeUserId],
  );

  const switchActiveUser = useCallback((userId: string) => {
    dispatch({ type: 'SWITCH_USER', payload: { userId } });
  }, []);

  const resetDemoData = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    dispatch({ type: 'RESET_DEMO' });
  }, []);

  const playerBalances = useMemo<PlayerBalance[]>(() => {
    const map = new Map<string, PlayerBalance>();

    for (const profile of state.profiles) {
      map.set(profile.id, {
        playerId: profile.id,
        fullName: profile.fullName,
        openDebtsCount: 0,
        pendingAmount: 0,
        notifiedAmount: 0,
        totalOwed: 0,
      });
    }

    for (const mp of state.matchPlayers) {
      if (
        mp.enrollmentStatus !== 'confirmed' ||
        (mp.paymentStatus !== 'pending' && mp.paymentStatus !== 'notified')
      ) {
        continue;
      }

      const amountCents = Math.round(mp.amountDue * 100);

      if (!mp.playerId) {
        const key = `guest:${mp.id}`;
        const guestName = mp.guestName?.trim() || 'Invitado';
        map.set(key, {
          playerId: key,
          fullName: guestName,
          isGuest: true,
          openDebtsCount: 1,
          pendingAmount: mp.paymentStatus === 'pending' ? amountCents / 100 : 0,
          notifiedAmount: mp.paymentStatus === 'notified' ? amountCents / 100 : 0,
          totalOwed: amountCents / 100,
        });
        continue;
      }

      const row = map.get(mp.playerId);
      if (!row) continue;

      row.openDebtsCount += 1;
      if (mp.paymentStatus === 'pending') {
        row.pendingAmount = (Math.round(row.pendingAmount * 100) + amountCents) / 100;
      } else {
        row.notifiedAmount = (Math.round(row.notifiedAmount * 100) + amountCents) / 100;
      }
      row.totalOwed = (Math.round(row.totalOwed * 100) + amountCents) / 100;
    }

    return Array.from(map.values()).sort((a, b) => b.totalOwed - a.totalOwed || a.fullName.localeCompare(b.fullName));
  }, [state.matchPlayers, state.profiles]);

  const getPlayerBalances = useCallback(() => playerBalances, [playerBalances]);

  const getMatchEntries = useCallback(
    (matchId: string) =>
      state.matchPlayers
        .filter((mp) => mp.matchId === matchId)
        .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt) || a.id.localeCompare(b.id)),
    [state.matchPlayers],
  );

  const value = useMemo<FutstatsContextValue>(
    () => ({
      profiles: state.profiles,
      profilesById,
      matches: state.matches,
      matchPlayers: state.matchPlayers,
      activeUser,
      activeUserId: state.activeUserId,
      isOrganizer,
      joinMatch,
      leaveMatch,
      addGuest,
      balanceMatchTeams,
      swapPlayerTeam,
      notifyBizum,
      organizerSetPayment,
      organizerSetAttendance,
      createMatch,
      updateProfile,
      switchActiveUser,
      resetDemoData,
      getPlayerBalances,
      getMatchEntries,
    }),
    [
      state.profiles,
      profilesById,
      state.matches,
      state.matchPlayers,
      activeUser,
      state.activeUserId,
      isOrganizer,
      joinMatch,
      leaveMatch,
      addGuest,
      balanceMatchTeams,
      swapPlayerTeam,
      notifyBizum,
      organizerSetPayment,
      organizerSetAttendance,
      createMatch,
      updateProfile,
      switchActiveUser,
      resetDemoData,
      getPlayerBalances,
      getMatchEntries,
    ],
  );

  return <FutstatsContext.Provider value={value}>{children}</FutstatsContext.Provider>;
}

export function useFutstatsStore(): FutstatsContextValue {
  const ctx = useContext(FutstatsContext);
  if (!ctx) {
    throw new Error('useFutstatsStore must be used inside FutstatsProvider');
  }
  return ctx;
}
