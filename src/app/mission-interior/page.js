'use client';

import dynamic from 'next/dynamic';

const MissionInteriorScene = dynamic(() => import('./MissionInteriorScene'), {
  ssr: false,
  loading: () => <div style={{ padding: 24, color: '#c6f7ff' }}>Opening the mission…</div>,
});

export default function MissionInteriorPage() {
  return <MissionInteriorScene />;
}
