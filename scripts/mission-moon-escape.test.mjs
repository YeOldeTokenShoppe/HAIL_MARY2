import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoonEscape, chooseMoonEscape, updateMoonEscape } from '../src/app/mission-interior/moonEscape.mjs';
test('stalled moon rises out of a narrow desk gap', () => {
 const pos={x:0,y:0,z:0}, state=createMoonEscape(pos);let queries=0;
 const find=()=>{queries++;return chooseMoonEscape(pos,p=>Math.abs(p.x)>.15||Math.abs(p.z)>.15||p.y<0);};
 for(let i=0;i<245;i++)updateMoonEscape(state,pos,{x:0,y:0,z:0},1/60,find);
 const v=updateMoonEscape(state,pos,{x:0,y:0,z:0},1/60,find);
 assert.equal(queries,1);assert.deepEqual(v,{x:0,y:.24,z:0});
});
test('blocked overhead route chooses sideways clearance',()=>{
 const v=chooseMoonEscape({x:0,y:0,z:0},p=>p.y>.05||p.y<-.05||p.x<-.05||Math.abs(p.z)>.05);
 assert.deepEqual(v,{x:1,y:0,z:0});
 assert.equal(chooseMoonEscape({x:0,y:0,z:0},()=>true),null);
});
test('free drift never queries and projectile kicks cancel escape',()=>{
 const state=createMoonEscape({x:0,y:0,z:0});const find=()=>{throw Error('unexpected query');};
 for(let i=0;i<1200;i++)assert.equal(updateMoonEscape(state,{x:i*.24/60,y:0,z:0},{x:.24,y:0,z:0},1/60,find),null);
 state.remaining=3;state.direction={x:0,y:1,z:0};
 assert.equal(updateMoonEscape(state,{x:5,y:0,z:0},{x:2,y:0,z:0},1/60,find),null);assert.equal(state.remaining,0);
});
