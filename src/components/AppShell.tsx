import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, LogOut, Plus, User, Wallet } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useAuth } from '@/context/AuthContext';
import { DEMO_PLAYER_USER_ID, ORGANIZER_USER_ID } from '@/data/mockData';
import { CreateMatchDrawer } from '@/features/matches/CreateMatchDrawer';
import { MatchDetail } from '@/features/matches/MatchDetail';
import { MatchList } from '@/features/matches/MatchList';
import { BalancesView } from '@/features/payments/BalancesView';
import { ProfileView } from '@/features/profile/ProfileView';
import { cn } from '@/lib/cn';
import { useFutstatsStore } from '@/store/useFutstatsStore';

type NavSection = 'matches' | 'balances' | 'profile';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Calendar }[] = [
  { id: 'matches', label: 'Partidos', icon: Calendar },
  { id: 'balances', label: 'Saldos', icon: Wallet },
  { id: 'profile', label: 'Perfil', icon: User },
];

export interface AppShellProps {
  onLogout?: () => void;
  initialOpenCreate?: boolean;
  onConsumedCreate?: () => void;
}

export function AppShell({
  onLogout,
  initialOpenCreate = false,
  onConsumedCreate,
}: AppShellProps) {
  const { user, isDemoMode, dbStatus } = useAuth();
  const { matches, activeUser, isOrganizer, switchActiveUser, getPlayerBalances } =
    useFutstatsStore();

  const [section, setSection] = useState<NavSection>('matches');
  const [mobileMatchId, setMobileMatchId] = useState<string | null>(null);
  const [desktopMatchId, setDesktopMatchId] = useState<string | null>(matches[0]?.id ?? null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (initialOpenCreate) {
      setCreateOpen(true);
      onConsumedCreate?.();
    }
  }, [initialOpenCreate, onConsumedCreate]);

  const openDebtsTotal = useMemo(
    () => getPlayerBalances().filter((b) => b.totalOwed > 0).length,
    [getPlayerBalances],
  );

  const activeDesktopMatch = useMemo(() => {
    if (desktopMatchId) {
      const found = matches.find((m) => m.id === desktopMatchId);
      if (found) return found;
    }
    return matches[0] ?? null;
  }, [desktopMatchId, matches]);

  const activeMobileMatch = useMemo(
    () => (mobileMatchId ? matches.find((m) => m.id === mobileMatchId) ?? null : null),
    [mobileMatchId, matches],
  );

  const handleSelectMatch = (matchId: string) => {
    setSection('matches');
    setDesktopMatchId(matchId);
    setMobileMatchId(matchId);
  };

  const handleToggleRole = () => {
    const nextId = isOrganizer ? DEMO_PLAYER_USER_ID : ORGANIZER_USER_ID;
    switchActiveUser(nextId);
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B1120] text-[#F8FAFC]">
      {/* Top header */}
      <header
        className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0F172A]/95 px-4 backdrop-blur-md lg:px-6"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSection('matches');
              setMobileMatchId(null);
            }}
            className="flex min-h-[44px] items-center gap-2.5 text-left active:scale-[0.98]"
          >
            <BrandMark size={32} className="shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-[18px] font-bold tracking-[-0.02em] text-[#F8FAFC]">
                FutStats
              </span>
              <span className="mt-0.5 hidden text-[10px] font-semibold tracking-wider text-[#34D399] uppercase sm:block">
                Matchday
              </span>
            </div>
          </button>

          {/* Compact Supabase / Demo status indicator */}
          {dbStatus === 'connected' && user ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-1 text-[11px] font-semibold text-[#34D399] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              Supabase
            </span>
          ) : isDemoMode && !user ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" aria-hidden="true" />
              Demo
            </span>
          ) : dbStatus === 'connected' ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-1 text-[11px] font-semibold text-[#34D399] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              Supabase
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {/* Compact demo role switcher (mobile + desktop) */}
          <button
            type="button"
            onClick={handleToggleRole}
            title="Cambiar rol demo (Organizador / Jugador)"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 bg-[#1E293B] py-1 pr-2.5 pl-1.5 text-[12px] font-medium text-[#F8FAFC] transition-colors hover:border-white/20 hover:bg-[#263349] active:scale-[0.97] sm:min-h-[40px] sm:gap-2 sm:pr-3"
          >
            <PlayerAvatar
              id={activeUser.id}
              name={activeUser.fullName}
              size="sm"
              className="h-7 w-7 text-[12px]"
            />
            <span className="flex items-center gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isOrganizer ? 'bg-[#10B981]' : 'bg-[#38BDF8]',
                )}
              />
              <span className="font-semibold text-[#F8FAFC] sm:hidden">
                {isOrganizer ? 'ORG' : 'JUG'}
              </span>
              <span className="hidden text-[#F8FAFC] sm:inline">
                {isOrganizer ? 'Organizador' : 'Jugador'}
              </span>
              <span className="hidden text-[#94A3B8] sm:inline">
                · {activeUser.fullName.split(' ')[0]}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 text-[13px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            <span className="hidden sm:inline">Nuevo partido</span>
            <span className="sm:hidden">Nuevo</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Salir"
              title="Salir"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-[13px] font-medium text-[#94A3B8] transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-[#F8FAFC] active:scale-[0.97]"
            >
              <LogOut size={16} aria-hidden="true" />
              <span className="hidden md:inline">Salir</span>
            </button>
          )}
        </div>
      </header>

      {/* Main layout */}
      <div className="lg:grid lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Desktop left sidebar */}
        <aside className="hidden border-r border-white/[0.08] bg-[#0F172A] lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col">
          {/* Desktop nav tabs */}
          <nav
            aria-label="Navegación principal"
            className="grid grid-cols-3 gap-1 border-b border-white/[0.08] p-2.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={cn(
                    'relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-[12px] font-semibold transition-colors active:scale-[0.97]',
                    active
                      ? 'text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:bg-white/[0.04] hover:text-[#F8FAFC]',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-sidebar-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-white/10 bg-[#1E293B]"
                    />
                  )}
                  <Icon
                    size={15}
                    aria-hidden="true"
                    className={cn('relative z-10', active && 'text-[#34D399]')}
                  />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'balances' && openDebtsTotal > 0 && (
                    <span className="font-display-num relative z-10 ml-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#F87171]/20 px-1 text-[11px] font-bold text-[#F87171]">
                      {openDebtsTotal}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Scrollable match list inside sidebar */}
          <div className="flex-1 overflow-y-auto">
            <MatchList
              selectedMatchId={section === 'matches' ? activeDesktopMatch?.id ?? null : null}
              onSelectMatch={handleSelectMatch}
              compact
            />
          </div>
        </aside>

        {/* Main content column */}
        <main className="min-w-0 bg-[#0B1120] lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto">
          {section === 'matches' && (
            <>
              <div className="hidden lg:block">
                {activeDesktopMatch ? (
                  <MatchDetail key={activeDesktopMatch.id} match={activeDesktopMatch} />
                ) : (
                  <EmptyMatchesState onCreate={() => setCreateOpen(true)} />
                )}
              </div>

              <div className="pb-24 lg:hidden">
                {activeMobileMatch ? (
                  <MatchDetail
                    match={activeMobileMatch}
                    onBack={() => setMobileMatchId(null)}
                  />
                ) : (
                  <MatchList
                    selectedMatchId={mobileMatchId}
                    onSelectMatch={handleSelectMatch}
                  />
                )}
              </div>
            </>
          )}

          {section === 'balances' && (
            <BalancesView onOpenMatch={handleSelectMatch} />
          )}

          {section === 'profile' && <ProfileView onLogout={onLogout} />}
        </main>
      </div>

      {/* Mobile fixed bottom navigation */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/[0.08] bg-[#0F172A]/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                if (item.id === 'matches') setMobileMatchId(null);
              }}
              className={cn(
                'relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 transition-colors active:bg-white/[0.04]',
                active ? 'text-[#34D399]' : 'text-[#94A3B8]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-nav-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-7 top-0 h-[2px] rounded-full bg-[#10B981]"
                />
              )}
              <span className="relative">
                <Icon size={20} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
                {item.id === 'balances' && openDebtsTotal > 0 && (
                  <span className="font-display-num absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F87171] px-1 text-[10px] font-bold text-[#022C22]">
                    {openDebtsTotal}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Create match drawer */}
      <CreateMatchDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(match) => handleSelectMatch(match.id)}
      />
    </div>
  );
}

function EmptyMatchesState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#1E293B] text-[#34D399]">
        <Calendar size={26} aria-hidden="true" />
      </div>
      <p className="text-[22px] font-bold tracking-[-0.02em] text-[#F8FAFC]">
        Sin partidos publicados
      </p>
      <p className="mt-1.5 max-w-sm text-[14px] text-[#94A3B8]">
        Crea tu primera convocatoria F5, F7 o F11 para abrir plazas y repartir costes.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-5 text-[14px] font-semibold text-[#022C22] transition-colors hover:bg-[#22C55E] active:scale-[0.97]"
      >
        <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
        Crear primer partido
      </button>
    </div>
  );
}
