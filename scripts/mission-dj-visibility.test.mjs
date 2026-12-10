import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { displayInView } from '../src/app/mission-interior/djVisibility.mjs';
import { createDJLaptop } from '../src/app/mission-interior/djLaptop.mjs';
test('display visibility follows the camera, parent visibility, and layers', () => {
 const camera=new THREE.PerspectiveCamera(60,1,.1,100);camera.position.z=5;camera.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const root=new THREE.Group(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2));root.add(mesh);
 assert.equal(displayInView(mesh,frustum,camera),true);
 mesh.position.x=100;assert.equal(displayInView(mesh,frustum,camera),false);
 mesh.position.x=0;root.visible=false;assert.equal(displayInView(mesh,frustum,camera),false);
 root.visible=true;mesh.layers.set(1);assert.equal(displayInView(mesh,frustum,camera),false);
 mesh.geometry.dispose();mesh.material.dispose();
});
test('standby laptop uploads only on changes, skips hidden frames, and refreshes on return', () => {
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4,2),new THREE.MeshBasicMaterial());mesh.name='DJ_Screen';
 const display=createDJLaptop(mesh,{createElement(){return {getContext(){return {fillRect(){},fillText(){}};}};}});
 const texture=mesh.material.map, state={track:{path:'one',name:'One'},playing:false,audio:{currentTime:0,duration:120}};
 display.update(.2,state);const first=texture.version;
 for(let i=0;i<10;i++)display.update(.2,state);assert.equal(texture.version,first);
 display.update(.2,{...state,track:{path:'two',name:'Two'}});assert.equal(texture.version,first+1);
 display.update(.2,{...state,playing:true,visible:false});assert.equal(texture.version,first+1);
 display.update(.001,{...state,visible:true});assert.equal(texture.version,first+2);
 display.update(.2,{...state,playing:true});assert.equal(texture.version,first+3);
 display.dispose();
});
