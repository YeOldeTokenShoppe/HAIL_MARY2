'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMusic } from '@/components/MusicContext';
import { createDJBackdrops } from './djBackdrops.mjs';
import { createMusicMeter } from './djMusicVisuals.mjs';
import { loadStainedGlassTextures } from './djStainedGlass.mjs';
import { createDJLaptop } from './djLaptop.mjs';

export default function DJBackdrops({ model, musicPlaying, backdrop = 'glass', onBackdropStatus }) {
  const controller = useRef(null);
  const laptop = useRef(null);
  const meter = useRef(null);
  const { scene, gl, camera } = useThree();
  const visibility = useMemo(() => ({ frustum: new THREE.Frustum(), matrix: new THREE.Matrix4(), camera, pageVisible: true }), [camera]);
  const { audioElement, currentTrack, currentTrackBPM, allTracks } = useMusic();
  const playback = useRef(musicPlaying);
  playback.current = musicPlaying;
  useEffect(() => {
    const backdrops = createDJBackdrops(model, gl);
    const display = createDJLaptop(model);
    controller.current = backdrops; laptop.current = display;
    backdrops.setPlaying(playback.current);
    return () => { controller.current = null; laptop.current = null; backdrops.dispose(); display.dispose(); };
  }, [model, gl]);
  useEffect(() => {
    const backdrops = controller.current;
    if (!backdrops) return;
    backdrops.setBackdrop('tunnel');
    if (backdrop !== 'glass') { onBackdropStatus?.(''); return; }
    let cancelled = false;
    let textures;
    onBackdropStatus?.('Loading stained glass…');
    loadStainedGlassTextures().then(loaded => {
      if (cancelled) { loaded.dispose(); return; }
      textures = loaded;
      backdrops.setBackdrop('glass', textures);
      onBackdropStatus?.('');
    }).catch(() => {
      if (!cancelled) onBackdropStatus?.('Stained glass could not load. Showing the tunnel.');
    });
    return () => { cancelled = true; backdrops.setBackdrop('tunnel'); textures?.dispose(); };
  }, [model, gl, backdrop, onBackdropStatus]);
  useEffect(() => {
    const analyser = createMusicMeter(audioElement);
    meter.current = analyser;
    return () => { meter.current = null; analyser.dispose(); };
  }, [audioElement]);
  useEffect(() => { controller.current?.setTrack(currentTrack); }, [currentTrack, model]);
  useEffect(() => {
    controller.current?.setPlaying(musicPlaying);
    scene.traverse(object => {
      if (object.isLight && object.castShadow && object.shadow) object.shadow.needsUpdate = true;
    });
  }, [musicPlaying, scene, model]);
  useFrame((_, delta) => {
    camera.updateMatrixWorld();
    visibility.frustum.setFromProjectionMatrix(visibility.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    visibility.pageVisible = document.visibilityState !== 'hidden';
    const backdropVisible = visibility.pageVisible && controller.current?.isInView(visibility.frustum, camera);
    const laptopVisible = visibility.pageVisible && laptop.current?.isInView(visibility.frustum, camera);
    const levels = backdropVisible || laptopVisible ? meter.current?.sample(delta, currentTrackBPM, musicPlaying) : undefined;
    controller.current?.update(delta, levels, visibility);
    laptop.current?.update(delta, { track: currentTrack, tracks: allTracks || [], bpm: currentTrackBPM,
      audio: audioElement, playing: musicPlaying, levels, visible: laptopVisible });
  });
  return null;
}
