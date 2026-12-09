import { Suspense } from 'react';
import { ClientOnly } from '@/components/shell/ClientOnly';
import { SessionsScreen } from '@/features/sessions/SessionsScreen';

export default function Page() {
  return (
    <Suspense>
      <ClientOnly>
        <SessionsScreen />
      </ClientOnly>
    </Suspense>
  );
}
