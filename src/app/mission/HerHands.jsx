'use client';

// Our Lady's hands and phone, waiting at the bottom of the camera's descent
// (StarfieldStatueScene's scrollDepth ends at y = -9.3, looking slightly up).
// Placement comes from the old home page's "chamber".
import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { HandsModel } from '@/components/HandsGLTFScene';
import { setChamberFocus, clearChamberFocus } from '@/utils/chamberFocus';
import VisitorCandles from './VisitorCandles';

const POSITION = [0, -8.8, -0.24];
const SCALE = 0.45;
const TILT = 0.224; // squares Her phone to the camera's upward gaze
const RITUAL_SCALE = SCALE / 1.8; // /illumin80 stages the same hands at 1.8
const NOOP = () => {};

// Close-up of the phone: [camera, looking at]
const CLOSE = {
  wide: [[0, -9.06, 1.12], [0, -8.97, -0.24]],
  tall: [[0, -9.1, 1.7], [0, -8.95, -0.24]],
};

export default function HerHands({ offerings, justLit, stage, conversation, closeUp, tall, onPhone, onIgnite }) {
  const group = useRef();
  useEffect(() => {
    if (closeUp) setChamberFocus(...CLOSE[tall ? 'tall' : 'wide']);
    else clearChamberFocus();
  }, [closeUp, tall]);
  useEffect(() => clearChamberFocus, []);

  // The model also carries a painted figure behind Her hands; She is upstairs here
  useFrame(() => {
    group.current?.traverse((node) => { if (/^(backdrop|circle)/i.test(node.name)) node.visible = false; });
  });
  return (
    <>
      <group position={POSITION}>
        <pointLight position={[0.3, 0.7, 1.2]} intensity={0.8} color="#ffc478" distance={4} decay={2} />
        <group ref={group} scale={SCALE} rotation={[TILT, 0, 0]}>
          <Suspense fallback={null}>
            <HandsModel offerings={offerings} justLitOffering={null} onJustLitComplete={NOOP} onPhoneClick={onPhone}
              ritualStage={stage} conversation={conversation} onIgnite={onIgnite}
              stagingScale={0.65} stagingOffsetY={-0.3} ritualScale={RITUAL_SCALE} />
          </Suspense>
        </group>
      </group>
      <Suspense fallback={null}>
        <VisitorCandles offerings={offerings} justLit={justLit} tall={tall} />
      </Suspense>
    </>
  );
}
