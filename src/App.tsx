import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/AppShell';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AuthPage } from '@/features/auth/AuthPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { FutstatsProvider } from '@/store/useFutstatsStore';

type Screen = 'landing' | 'auth' | 'app';

const NAV_STORAGE_KEY = 'futstats_nav_v1';
const STATE_STORAGE_KEY = 'futstats_state_v1';

const LEGACY_DATE_MAP: Record<string, string> = {
  '2026-12-31T20:30:00.000Z': '2026-12-31T20:30:00',
  '2027-01-03T19:00:00.000Z': '2027-01-02T19:00:00',
  '2027-01-04T10:00:00.000Z': '2027-01-03T10:00:00',
  '2026-12-24T20:30:00.000Z': '2026-12-24T20:30:00',
};

function sanitizeLegacyMockDates(): void {
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return;
    let updated = raw;
    for (const [legacyIso, localIso] of Object.entries(LEGACY_DATE_MAP)) {
      if (updated.includes(legacyIso)) {
        updated = updated.split(legacyIso).join(localIso);
      }
    }
    if (updated !== raw) {
      window.localStorage.setItem(STATE_STORAGE_KEY, updated);
    }
  } catch {
    // Ignore storage errors (private mode / unavailable)
  }
}

function readInitialScreen(): Screen {
  try {
    const saved = window.localStorage.getItem(NAV_STORAGE_KEY);
    if (saved === 'landing' || saved === 'auth' || saved === 'app') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'landing';
}

function persistScreen(screen: Screen): void {
  try {
    window.localStorage.setItem(NAV_STORAGE_KEY, screen);
  } catch {
    // Ignore storage errors
  }
}

sanitizeLegacyMockDates();

function AppContent() {
  const { user, loading, isDemoMode, enterDemoMode, signOut } = useAuth();
  const [screen, setScreen] = useState<Screen>(() => readInitialScreen());
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [pendingCreateMatch, setPendingCreateMatch] = useState(false);

  const navigate = (next: Screen) => {
    setScreen(next);
    persistScreen(next);
  };

  useEffect(() => {
    if (loading) return;

    if (user && (screen === 'landing' || screen === 'auth')) {
      setScreen('app');
      persistScreen('app');
      return;
    }

    if (isDemoMode && screen === 'auth') {
      setScreen('app');
      persistScreen('app');
      return;
    }

    if (!user && !isDemoMode && screen === 'app') {
      setScreen('landing');
      persistScreen('landing');
    }
  }, [loading, user, isDemoMode, screen]);

  const handleStartCreate = () => {
    setPendingCreateMatch(true);
    setAuthMode('register');
    navigate('auth');
  };

  const handleGoLogin = () => {
    setPendingCreateMatch(false);
    setAuthMode('login');
    navigate('auth');
  };

  const handleEnterDemo = () => {
    setPendingCreateMatch(false);
    enterDemoMode();
    navigate('app');
  };

  const handleAuthenticated = () => {
    navigate('app');
  };

  const handleBackToLanding = () => {
    setPendingCreateMatch(false);
    navigate('landing');
  };

  const handleLogout = async () => {
    setPendingCreateMatch(false);
    await signOut();
    navigate('landing');
  };

  return (
    <>
      {screen === 'landing' && (
        <LandingPage
          onStartCreate={handleStartCreate}
          onGoLogin={handleGoLogin}
          onEnterDemo={handleEnterDemo}
        />
      )}
      {screen === 'auth' && (
        <AuthPage
          initialMode={authMode}
          onAuthenticated={handleAuthenticated}
          onBackToLanding={handleBackToLanding}
        />
      )}
      {screen === 'app' && (
        <AppShell
          onLogout={() => {
            void handleLogout();
          }}
          initialOpenCreate={pendingCreateMatch}
          onConsumedCreate={() => setPendingCreateMatch(false)}
        />
      )}
      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{
          style: {
            background: '#1E293B',
            color: '#F8FAFC',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '12px',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSize: '13px',
          },
        }}
      />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <FutstatsProvider>
        <AppContent />
      </FutstatsProvider>
    </AuthProvider>
  );
}
