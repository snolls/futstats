import { Toaster } from 'sonner';
import { AppShell } from '@/components/AppShell';
import { FutstatsProvider } from '@/store/useFutstatsStore';

export function App() {
  return (
    <FutstatsProvider>
      <AppShell />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#141412',
            color: '#F6F4EF',
            border: '1px solid rgba(246, 244, 239, 0.16)',
            borderRadius: '2px',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSize: '13px',
            boxShadow: 'none',
          },
        }}
      />
    </FutstatsProvider>
  );
}
