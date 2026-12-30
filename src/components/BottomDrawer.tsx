import { Drawer } from 'vaul';
import { X } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface BottomDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function BottomDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: BottomDrawerProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-[#141412]/35 backdrop-blur-[1px]" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-lg flex-col border-t border-[rgba(20,20,18,0.16)] bg-[var(--bg-paper)] text-[var(--ink-primary)] outline-none',
            className,
          )}
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {/* Minimalist handle */}
          <div className="flex justify-center pt-2.5 pb-1">
            <div className="h-[3px] w-10 bg-[rgba(20,20,18,0.20)]" />
          </div>

          <div className="flex items-start justify-between gap-4 border-b border-[rgba(20,20,18,0.12)] px-5 pt-2 pb-3.5">
            <div className="min-w-0">
              <Drawer.Title className="font-editorial text-[22px] leading-tight font-medium text-[var(--ink-primary)]">
                {title}
              </Drawer.Title>
              {description && (
                <Drawer.Description className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                  {description}
                </Drawer.Description>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Cerrar"
              className="touch-target -mt-1 -mr-2 flex shrink-0 items-center justify-center rounded-[2px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] active:scale-[0.97]"
            >
              <X size={18} weight="regular" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
