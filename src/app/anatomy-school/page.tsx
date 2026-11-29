import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'The Living Machine — 15-Chapter Interactive 3D Anatomy Codex | Mortal Mesh',
  description:
    'Master artistic anatomy in 3D and 2D with The Living Machine Codex: 15 interactive biomechanics chapters (Ch. 1-3 free preview), 28 bony GPS pins, 2:1 shoulder coupling, 11 Studio Sheets, and the Pocket Desk Deck.',
  alternates: { canonical: '/anatomy-school' },
  openGraph: {
    title: 'The Living Machine — 15-Chapter 3D Anatomy Codex | Mortal Mesh',
    description:
      'Interactive 4-step anatomical plates, biomechanical scrubbers, Zone A->B Blind Recall scoring, 11 Studio Sheets & offline Desk Deck.',
    url: 'https://mortalmesh.app/anatomy-school',
  },
};

const PARTS_SUMMARY = [
  {
    part: 'Part I · Spatial Blueprint (Chapters 1–3 · Free Preview)',
    bullets: [
      'Ch. 01 · Look, Lock & Redraw Blind (Zone A -> Zone B Blind Recall)',
      'Ch. 02 · Turnaround Volume & Coin-Stack Foreshortening Rings (Crimson -> Amber -> Cobalt)',
      'Ch. 03 · All 28 Bony GPS Pins & Femur/Tibia Red/Blue Skeleton Armor',
    ],
  },
  {
    part: 'Part II · Axial Engine (Chapters 4–6)',
    bullets: [
      'Ch. 04 · 3-Color S-Curve Spine (Cervical Ochre / Thoracic Cobalt / Lumbar Emerald)',
      'Ch. 05 · Pelvic Bucket & Rib Twist 4-View Top-Down Turnaround',
      'Ch. 06 · Neck Cylinder & Sternocleidomastoid V-Rope Tension',
    ],
  },
  {
    part: 'Part III · Upper Limb Mechanics (Chapters 7–9)',
    bullets: [
      'Ch. 07 · 2:1 Scapulohumeral Shoulder Engine (0 deg <-> 180 deg Clavicle Crane)',
      'Ch. 08 · Red Radius Crossing Blue Ulna + Brachioradialis Spiral',
      'Ch. 09 · Hand Palm Keystone & Wrist Styloid Steps',
    ],
  },
  {
    part: 'Part IV · Lower Limb Locomotion & Synthesis (Chapters 10–15)',
    bullets: [
      'Ch. 10 · Trochanter Lever & Abductor/Sartorius Guywires',
      'Ch. 11 · Knee Stair-Step & Apricot Hoffa Fat Pad Compression',
      'Ch. 12–15 · Ankle Diagonal Tripod, Mass Wrap, Dynamic Balance & Blind Capstone',
    ],
  },
];

export default function AnatomySchoolCodexPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'The Living Machine — 15-Chapter Interactive 3D Anatomy Codex',
    description:
      'Interactive 3D biomechanics, 28 bony GPS pins, 11 Edition 2 Studio Sheets, and Pocket Desk Deck inside Mortal Mesh.',
    provider: {
      '@type': 'Organization',
      name: 'Mortal Mesh',
    },
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-blue-400">
            Mortal Mesh Codex · Edition 2
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            The Living Machine: 15-Chapter Interactive Anatomy Codex
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Study living human biomechanics directly inside the 3D Studio + 2D Study Pad. Scrub
            real 2:1 clavicle lift, inspect 28 surface bony GPS pins, solve 5 procedural Pad labs,
            and cement recall with 11 Studio Sheets & the offline Pocket Desk Deck.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/?mode=codex"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Open Living Machine Codex (Ch. 1–3 Free)
            </Link>
            <Link
              href="/?mode=school"
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Free School (Tutorial & Gesture Gym)
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-800 px-4 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Studio Home
            </Link>
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PARTS_SUMMARY.map((item) => (
            <div
              key={item.part}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2.5"
            >
              <h2 className="text-sm font-bold text-blue-400">{item.part}</h2>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {item.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">
              Included in Edition 2 Codex
            </h2>
            <p className="text-xs text-slate-300">
              15 Chapters · 11 Studio Sheets · 28 Bony GPS Pins · 36 Muscles · AAOS ROM Reference · Offline License
            </p>
          </div>
          <Link
            href="/?mode=codex&chapter=ch-01"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
          >
            Start Free Ch. 1 Blind Recall →
          </Link>
        </section>
      </div>
    </main>
  );
}
