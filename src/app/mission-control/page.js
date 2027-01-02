'use client';

// The mission control room: DJ booth, moons and gallery. It was the mission's interior
// until Our Lady moved in (/mission-sanctuary); its code still lives in ../mission-interior.
import dynamic from 'next/dynamic';

const MissionInteriorScene = dynamic(() => import('../mission-interior/MissionInteriorScene'), {
  ssr: false,
  loading: () => <div style={{ padding: 24, color: '#c6f7ff' }}>Opening the mission…</div>,
});

export default function MissionControlPage() {
  return <MissionInteriorScene />;
}
