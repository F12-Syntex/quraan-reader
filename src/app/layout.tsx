import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { AmbientField } from '@/components/system/AmbientField';
import { AppHeader } from '@/components/shell/AppHeader';
import { Providers } from '@/components/shell/Providers';
import { RouteTransition } from '@/components/shell/RouteTransition';
import { StartSessionDialog } from '@/features/memorise/StartSessionDialog';
import { JumpPalette } from '@/features/jump/JumpPalette';
import { PwaRegister } from '@/features/pwa/PwaRegister';
import { SettingsSheet } from '@/features/settings/SettingsSheet';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hifz Reader',
  description: 'A calm Quran reader for memorisation.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Hifz Reader',
  icons: { apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f3ea' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0b0c' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh">
        {/* The signature ambient layer (DESIGN_SYSTEM.md §8): fixed at z -1 behind all chrome, under
            the opaque paper, so it shows only in the margins and through glass, never behind ayat. */}
        <AmbientField />
        <Providers>
          <Suspense>
            <AppHeader />
            <RouteTransition />
          </Suspense>
          {children}
          <Suspense>
            <SettingsSheet />
            <JumpPalette />
            <StartSessionDialog />
            <PwaRegister />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
