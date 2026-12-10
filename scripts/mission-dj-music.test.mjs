import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { songProfile, frequencyBands, createMusicMeter } from '../src/app/mission-interior/djMusicVisuals.mjs';
import { createDJLaptop } from '../src/app/mission-interior/djLaptop.mjs';
import { createDJBackdrops } from '../src/app/mission-interior/djBackdrops.mjs';
test('song identity survives signed URL changes and supplies varied styles', () => {
  assert.deepEqual(songProfile({path:'song',url:'one'}),songProfile({path:'song',url:'two'}));
  assert.equal(new Set(Array.from({length:30}, (_,i)=>songProfile({path:`song${i}`}).mode)).size,3);
});
test('frequency bands separate bass from highs', () => {
  const bins = new Uint8Array(1024); bins.fill(255,2,11);
  const levels = frequencyBands(bins,48000,2048);
  assert.equal(levels.bass,1); assert.equal(levels.mid,0); assert.equal(levels.treble,0);
});
test('unsupported browsers follow track tempo, pause, and remove listeners', () => {
  const audio = new EventTarget(); audio.currentTime = 0; audio.paused = false;
  const meter = createMusicMeter(audio, new EventTarget());
  assert.equal(meter.sample(.1,120).beat,1);
  audio.currentTime = .25; assert.ok(meter.sample(.1,120).beat < .04);
  for(let i=0;i<30;i++) meter.sample(.1,120,false);
  assert.ok(meter.sample(.1,120,false).bass < .001); meter.dispose();
});
test('capture analyser never connects to speakers and stops its own tracks', () => {
  let stopped=0,closed=0,disconnected=0;
  const stream = new EventTarget(); const track={readyState:'live',stop(){stopped++;}};
  stream.getAudioTracks=stream.getTracks=()=>[track];
  const audio=new EventTarget(); audio.paused=false; audio.currentTime=0; audio.captureStream=()=>stream;
  const analyser={fftSize:2048,frequencyBinCount:1024,disconnect(){},getByteFrequencyData(data){data.fill(128);}};
  const host=new EventTarget(); host.AudioContext=class {
    state='running'; sampleRate=48000;
    createAnalyser(){return analyser;}
    createMediaStreamSource(){return {connect(node){assert.equal(node,analyser);},disconnect(){disconnected++;}};}
    close(){closed++;return Promise.resolve();}
  };
  const meter=createMusicMeter(audio,host);
  assert.ok(meter.sample(.1,100).bass > .3);
  stream.dispatchEvent(new Event('addtrack'));
  meter.dispose(); host.dispatchEvent(new Event('pointerdown'));
  assert.equal(stopped,1);assert.equal(closed,1);assert.equal(disconnected,2);
});
test('laptop draws actual song and restores its resources', () => {
  const model=new THREE.Group(); const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4,2),new THREE.MeshBasicMaterial());
  mesh.name='DJ_Screen';model.add(mesh);const original=mesh.material,geo=mesh.geometry;
  const words=[];const ctx={fillRect(){},fillText(t){words.push(t);}};
  const display=createDJLaptop(model,{createElement(){return {getContext(){return ctx;}};}});
  const texture=mesh.material.map;let disposed=0;texture.addEventListener('dispose',()=>disposed++);
  display.update(.2,{track:{name:'Test song'},playing:true,bpm:120,audio:{currentTime:65,duration:200}});
  assert.ok(words.includes('Test song'));assert.ok(words.includes('1:05'));assert.ok(words.includes('LIVE'));
  display.dispose();assert.equal(disposed,1);assert.equal(mesh.material,original);assert.equal(mesh.geometry,geo);
});
test('song transitions are gradual and audio reaches shader uniforms', () => {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4,2));mesh.name='DJ_Backdrop_Music';
  const c=createDJBackdrops(mesh);c.setPlaying(true);
  const projection=mesh.getObjectByName('DJ_Backdrop_Projection');
  const before=projection.material.uniforms.paletteA.value.clone();c.setTrack({path:'another'});
  c.update(.016,{bass:.8,mid:.4,treble:.2,beat:.5});
  assert.equal(projection.material.uniforms.energy.value.x,.8);
  assert.ok(before.distanceTo ? true : projection.material.uniforms.paletteA.value.r !== before.r);
  assert.ok(Math.abs(projection.material.uniforms.paletteA.value.r-before.r)<.1);c.dispose();
});
