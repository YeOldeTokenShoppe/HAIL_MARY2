import test from 'node:test';
import assert from 'node:assert/strict';
import { createWindowMotion } from '../src/app/mission-interior/djWindowMotion.mjs';
const advance = (motion, seconds) => { for (let i = 0; i < Math.round(seconds * 20); i++) motion.update(.05); return motion.state; };
test('arrival ripples for four seconds; departure ripples before fading', () => {
 const motion=createWindowMotion(()=>0);
 motion.setVisible(true);advance(motion,1);
 assert.equal(motion.state.opacity,1);assert.ok(motion.state.rippleProgress>0);
 advance(motion,3.1);assert.equal(motion.state.rippleProgress,-1);
 motion.setVisible(false);advance(motion,.5);assert.equal(motion.state.opacity,1);assert.ok(motion.state.rippleProgress>0);
 advance(motion,.5);assert.ok(motion.state.opacity>0 && motion.state.opacity<1);
 advance(motion,1.1);assert.equal(motion.state.opacity,0);
});
test('all four palettes cycle and settle; hidden playback pauses scheduling', () => {
 const motion=createWindowMotion(()=>0);motion.setVisible(true);
 advance(motion,34.1);assert.equal(motion.state.schemeFrom,0);assert.equal(motion.state.schemeTo,1);assert.equal(motion.state.schemeMix,1);
 advance(motion,30);assert.equal(motion.state.schemeTo,2);
 advance(motion,30);assert.equal(motion.state.schemeTo,3);
 advance(motion,30);assert.equal(motion.state.schemeTo,0);
 motion.setVisible(false);advance(motion,100);assert.equal(motion.state.schemeTo,0);
});
test('rapid reversals fade from the current opacity without snapping', () => {
 const motion=createWindowMotion(()=>0);motion.setVisible(true);advance(motion,.3);
 const before=motion.state.opacity;motion.setVisible(false);motion.update(0);assert.equal(motion.state.opacity,before);
 advance(motion,.8);const fading=motion.state.opacity;motion.setVisible(true);motion.update(0);assert.equal(motion.state.opacity,fading);
 advance(motion,1);assert.equal(motion.state.opacity,1);
});
