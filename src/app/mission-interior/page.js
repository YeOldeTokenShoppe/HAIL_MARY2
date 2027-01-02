// The fountain's mission door opens /mission-sanctuary now, and the room that was here is
// at /mission-control. This keeps old links working.
import { redirect } from 'next/navigation';

export default function MissionInteriorPage() {
  redirect('/mission-sanctuary');
}
