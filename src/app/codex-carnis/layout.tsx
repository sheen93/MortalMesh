import type { Metadata } from 'next';
import { Cormorant_Garamond, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './codex-carnis.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Codex Carnis — The Book of Flesh | Mortal Mesh',
  description:
    'Interactive historical anatomy parchment plates, 2:1 scapulohumeral mechanics, Master Loupe, and 2-layer 3D Z-Anatomy Écorché.',
};

export default function CodexCarnisLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`codex-carnis-root ${cormorant.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      {children}
    </div>
  );
}
