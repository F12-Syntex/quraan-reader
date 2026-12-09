import { Suspense } from 'react';
import { ClientOnly } from '@/components/shell/ClientOnly';
import { MistakesScreen } from '@/features/mistakes/MistakesScreen';

export default function Page() {
  return (
    <Suspense>
      <ClientOnly>
        <MistakesScreen />
      </ClientOnly>
    </Suspense>
  );
}
