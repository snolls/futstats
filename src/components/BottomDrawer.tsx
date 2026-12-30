import { Drawer } from 'vaul';
import { X } from 'lucide-react';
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
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-2xl border-t border-white/10 bg-[#1E293B] text-[#F8FAFC] outline-none',
            className,
          )}
          style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
        >
          {/* Minimalist handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 pt-2 pb-3.5">
            <div className="min-w-0">
              <Drawer.Title className="text-[19px] leading-tight font-bold tracking-tight text-[#F8FAFC]">
                {title}
              </Drawer.Title>
              {description && (
                <Drawer.Description className="mt-1 text-[13px] text-[#94A3B8]">
                  {description}
                </Drawer.Description>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Cerrar"
              className="touch-target -mt-1 -mr-2 flex shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-[#F8FAFC] active:scale-[0.97]"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
