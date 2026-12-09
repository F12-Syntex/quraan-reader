import { Suspense } from 'react';
import { ClientOnly } from '@/components/shell/ClientOnly';
import { ProgressScreen } from '@/features/progress/ProgressScreen';

export default function Page() {
  return (
    <Suspense>
      <ClientOnly>
        <ProgressScreen />
      </ClientOnly>
    </Suspense>
  );
}
