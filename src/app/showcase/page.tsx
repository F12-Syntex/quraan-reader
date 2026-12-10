import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ClientOnly } from '@/components/shell/ClientOnly';
import { Showcase } from '@/features/showcase/Showcase';

export const metadata: Metadata = {
  title: 'Design system · Hifz Reader',
  robots: { index: false, follow: false },
};

/** Design-system showcase (Phase 2). Statically exported; intentionally not linked from the app. */
export default function Page() {
  return (
    <Suspense>
      <ClientOnly>
        <Showcase />
      </ClientOnly>
    </Suspense>
  );
}
