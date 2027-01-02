'use client';

// PREVIEW: Our Lady as a hologram standing inside the mission. Nothing links here;
// the fountain's door still opens /mission-interior.
import dynamic from 'next/dynamic';

const HologramRoom = dynamic(() => import('./HologramRoom'), {
  ssr: false,
  loading: () => <div style={{ padding: 24, color: '#c6f7ff' }}>Opening the mission…</div>,
});

export default function MissionHologramPage() {
  return <HologramRoom />;
}
