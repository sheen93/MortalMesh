import type { Metadata } from 'next';
import './codex-carnis.css';

export const metadata: Metadata = {
  title: 'Codex Carnis — The Book of Flesh | Mortal Mesh',
  description:
    'Interactive historical anatomy 3D Vitruvian Écorché, 2:1 scapulohumeral mechanics, Brass Aether Goggles, Study Light, and 12 live articulated joint studies.',
};

export default function CodexCarnisLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="codex-carnis-root">{children}</div>;
}
