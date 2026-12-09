import { Suspense } from 'react';
import { ClientOnly } from '@/components/shell/ClientOnly';
import { ReaderScreen } from '@/components/shell/ReaderScreen';

export default function ReaderPage() {
  return (
    <Suspense>
      <ClientOnly>
        <ReaderScreen />
      </ClientOnly>
    </Suspense>
  );
}
