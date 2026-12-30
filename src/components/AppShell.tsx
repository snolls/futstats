import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarBlank, Plus, Receipt, UserCircle } from '@phosphor-icons/react';
import { DEMO_PLAYER_USER_ID, ORGANIZER_USER_ID } from '@/data/mockData';
import { CreateMatchDrawer } from '@/features/matches/CreateMatchDrawer';
import { MatchDetail } from '@/features/matches/MatchDetail';
import { MatchList } from '@/features/matches/MatchList';
import { BalancesView } from '@/features/payments/BalancesView';
import { ProfileView } from '@/features/profile/ProfileView';
import { cn } from '@/lib/cn';
import { useFutstatsStore } from '@/store/useFutstatsStore';

type NavSection = 'matches' | 'balances' | 'profile';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof CalendarBlank }[] = [
  { id: 'matches', label: 'Partidos', icon: CalendarBlank },
  { id: 'balances', label: 'Saldos', icon: Receipt },
  { id: 'profile', label: 'Perfil', icon: UserCircle },
];

export function AppShell() {
  const { matches, activeUser, isOrganizer, switchActiveUser, getPlayerBalances } =
    useFutstatsStore();

  const [section, setSection] = useState<NavSection>('matches');
  // On mobile, null shows the match list; on desktop, we fall back to the first match
  const [mobileMatchId, setMobileMatchId] = useState<string | null>(null);
  const [desktopMatchId, setDesktopMatchId] = useState<string | null>(matches[0]?.id ?? null);
  const [createOpen, setCreateOpen] = useState(false);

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
    <div className="min-h-[100dvh] bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      {/* Top editorial header */}
      <header
        className="sticky top-0 z-30 flex min-h-14 items-center justify-between border-b border-[rgba(20,20,18,0.12)] bg-[var(--bg-paper)]/95 px-4 backdrop-blur-[4px] lg:px-6"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setSection('matches');
              setMobileMatchId(null);
            }}
            className="flex items-baseline gap-2 text-left"
          >
            <span className="font-editorial text-[24px] leading-none font-medium tracking-[-0.03em] text-[var(--ink-primary)]">
              FutStats
            </span>
            <span className="font-mono-num hidden text-[10px] uppercase tracking-[0.08em] text-[var(--accent-vermilion)] sm:inline">
              Matchday
            </span>
          </button>

          {/* Desktop nav tabs */}
          <nav
            aria-label="Navegación principal"
            className="ml-6 hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={cn(
                    'relative inline-flex h-14 items-center gap-1.5 px-3 text-[13px] font-medium transition-colors',
                    active
                      ? 'text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                  )}
                >
                  {item.label}
                  {item.id === 'balances' && openDebtsTotal > 0 && (
                    <span className="font-mono-num text-[10px] text-[var(--accent-vermilion)]">
                      {openDebtsTotal}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="desktop-top-nav-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-x-3 bottom-0 h-[2px] bg-[var(--ink-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Discrete demo role switcher */}
          <button
            type="button"
            onClick={handleToggleRole}
            title="Cambiar rol demo (Organizador / Jugador)"
            className="font-mono-num hidden min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[rgba(20,20,18,0.16)] bg-[var(--bg-surface)] px-2.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] active:scale-[0.97] sm:inline-flex"
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isOrganizer ? 'bg-[var(--accent-vermilion)]' : 'bg-[var(--ink-secondary)]',
              )}
            />
            {isOrganizer ? 'Organizador' : 'Jugador'}
            <span className="text-[var(--ink-secondary)]">· {activeUser.fullName.split(' ')[0]}</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-3 text-[12px] font-medium text-[var(--bg-paper)] transition-opacity hover:opacity-90 active:scale-[0.97] lg:min-h-[38px]"
          >
            <Plus size={14} weight="bold" />
            <span>Partido</span>
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="lg:grid lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* Desktop left sidebar: always shows match index */}
        <aside className="hidden border-r border-[rgba(20,20,18,0.12)] lg:block lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto">
          <div className="border-b border-[rgba(20,20,18,0.12)] px-5 py-3">
            <h2 className="font-mono-num text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              Agenda de partidos
            </h2>
          </div>
          <MatchList
            selectedMatchId={section === 'matches' ? activeDesktopMatch?.id ?? null : null}
            onSelectMatch={handleSelectMatch}
            compact
          />
        </aside>

        {/* Main content column */}
        <main className="min-w-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto">
          {section === 'matches' && (
            <>
              {/* Desktop: always show selected match detail */}
              <div className="hidden lg:block">
                {activeDesktopMatch ? (
                  <MatchDetail match={activeDesktopMatch} />
                ) : (
                  <EmptyMatchesState onCreate={() => setCreateOpen(true)} />
                )}
              </div>

              {/* Mobile: list or detail */}
              <div className="pb-20 lg:hidden">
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

          {section === 'profile' && <ProfileView />}
        </main>
      </div>

      {/* Mobile fixed bottom navigation */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[rgba(20,20,18,0.14)] bg-[var(--bg-paper)]/98 backdrop-blur-[4px] lg:hidden"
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
                'relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 transition-colors active:bg-[var(--bg-surface)]',
                active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]',
              )}
            >
              {active && (
                <span className="absolute inset-x-6 top-0 h-[2px] bg-[var(--accent-vermilion)]" />
              )}
              <Icon size={20} weight={active ? 'fill' : 'regular'} />
              <span className="text-[10px] font-medium tracking-[0.02em]">
                {item.label}
              </span>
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
      <p className="font-editorial text-[28px] text-[var(--ink-primary)]">
        Sin partidos publicados
      </p>
      <p className="mt-1 max-w-sm text-[13px] text-[var(--ink-secondary)]">
        Crea tu primera convocatoria F5, F7 o F11 para abrir plazas y repartir costes.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="touch-target mt-5 inline-flex items-center gap-2 rounded-[2px] border border-[var(--ink-primary)] bg-[var(--ink-primary)] px-5 text-[13px] font-medium text-[var(--bg-paper)]"
      >
        <Plus size={16} weight="bold" />
        Crear primer partido
      </button>
    </div>
  );
}
