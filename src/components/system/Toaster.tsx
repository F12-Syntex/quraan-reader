'use client';

/*
 * Adapted from the 21st.dev "Sonner Toast" by isaiahbjork
 * (https://21st.dev/@isaiahbjork/components/primitive-sonner): Sonner kept as the engine (F026),
 * restyled through toastOptions.classNames into one surface language. Here the surface is our thick
 * glass capsule (toasts float over content, §7.1), shaped like the reader's StatusCapsule, so a toast off the reader looks like the status
 * line on it. Placement per LAYOUT_PLAN §1.4: above the bottom row on phones, bottom-centre on
 * desktop, top-centre while a sheet is open.
 */

import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { cn } from '@/lib/utils';

export function GlassToaster({ placement = 'bottom', className, ...rest }: { placement?: 'bottom' | 'top' } & ToasterProps): React.JSX.Element {
  return (
    <Sonner
      visibleToasts={1}
      position={placement === 'top' ? 'top-center' : 'bottom-center'}
      offset={placement === 'top' ? 16 : 88}
      mobileOffset={placement === 'top' ? 16 : 88}
      className={cn('glass-toaster', className)}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'glass-thick flex w-full min-h-11 items-center gap-3 rounded-[22px] py-2.5 pr-2 pl-4 text-subhead text-label [--glass-elevation:var(--elev-float)]',
          title: 'font-semibold',
          description: 'text-footnote text-label-secondary',
          actionButton: 'press focus-ring ml-auto rounded-full px-3 py-1.5 text-subhead font-semibold text-tint outline-none hover:bg-fill-quaternary',
          cancelButton: 'press focus-ring rounded-full px-3 py-1.5 text-subhead text-label-secondary outline-none',
          error: 'text-mistake-text',
          icon: 'shrink-0',
        },
      }}
      {...rest}
    />
  );
}
