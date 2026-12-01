import * as THREE from '../src/vendor/three.module.js';
import assert from 'node:assert/strict';
import {configureGameCamera} from '../src/canvas-renderer.js';
import {readFileSync} from 'node:fs';
import {SCHOOL_COLORS,schoolFacadeTexture,schoolFloorCount,addSchoolDetails} from '../src/school-look.js';
import {addSoccerPitch,planPitch} from '../src/sports-field.js';
function node(){
 const context={fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},createLinearGradient(){return{addColorStop(){}}}};
 return {children:[],style:{},classList:{toggle(){},add(){},remove(){}},append(v){this.children.push(v)},setAttribute(){},addEventListener(){},querySelector(){return node()},getContext(){return context}};
}
const nodes=new Map();const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,addEventListener(){}};
globalThis.document=document;
let source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/mg,'').replace(/init\(\);\s*$/,'');
const build=new Function('THREE','CanvasRenderer','SCHOOL_COLORS','schoolFacadeTexture','schoolFloorCount','addSchoolDetails','addSoccerPitch','document','matchMedia','localStorage',source+';return function(data){campus=data;scene=new THREE.Scene();environment();makeSchool();scene.updateMatrixWorld(true);return {scene,blocks,updateAttachments};};')(THREE,class{},SCHOOL_COLORS,schoolFacadeTexture,schoolFloorCount,addSchoolDetails,addSoccerPitch,document,()=>({matches:false}),{getItem(){return null}});
const data=JSON.parse(readFileSync(new URL('../src/campus.json',import.meta.url),'utf8'));
const state=build(data),{scene,blocks,updateAttachments}=state,pitch=planPitch(data.pitches[0]),ray=new THREE.Raycaster();
const firstMesh=(origin,target)=>{ray.set(origin,target.clone().sub(origin).normalize());return ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh);};
const sign=scene.getObjectByName('school-sign'),entry=scene.getObjectByName('school-entry');
assert.ok(sign,'학교 간판이 없습니다.');assert.equal(sign.userData.anchor,entry.userData.anchor);
for(const theta of [-.73,-.48,-.23])for(const phi of [.7,.96,1.2]){
 const cameraPosition=new THREE.Vector3(Math.sin(theta)*Math.sin(phi)*204,Math.cos(phi)*204,Math.cos(theta)*Math.sin(phi)*204);
 assert.equal(firstMesh(cameraPosition,sign.position).object,sign,'간판이 캐노피 또는 유리벽 뒤에 가려졌습니다.');
}
const [px,pz]=pitch.center;
const surface=firstMesh(new THREE.Vector3(px,100,pz),new THREE.Vector3(px,0,pz));assert.ok(surface.point.y>.39,'운동장 표면이 땅 아래로 가려졌습니다.');
const goals=[];scene.traverse(m=>{if(m.userData.pitchPart==='goal')goals.push(m);});assert.equal(goals.length,2);
for(const goal of goals){const p=goal.getWorldPosition(new THREE.Vector3());const hit=firstMesh(new THREE.Vector3(p.x,100,p.z),new THREE.Vector3(p.x,0,p.z));assert.ok(hit.point.y>2.9,'골대 프레임이 운동장 아래로 가려졌습니다.');}
// Ground, boundary lines and goals share exactly one rotated coordinate frame.
const ground=scene.getObjectByName('pitch-surface'),frame=scene.getObjectByName('football-field');
assert.equal(ground.parent,frame);assert.equal(ground.position.x,0);assert.equal(ground.position.z,0);
assert.ok(Math.abs(ground.geometry.parameters.width/2-pitch.halfLength-3)<1e-9,'좌우 바닥 여백이 다릅니다.');
assert.ok(Math.abs(ground.geometry.parameters.height/2-pitch.halfWidth-3)<1e-9,'상하 바닥 여백이 다릅니다.');
scene.traverse(m=>{if(m.name==='pitch-markings')assert.equal(m.parent,frame,'운동장 선과 바닥의 기준축이 다릅니다.');});
// Front post bottoms must land on the actual goal line, with no lateral offset.
for(const goal of goals){
 assert.equal(goal.parent.name,'football-field');assert.equal(goal.rotation.y,0);
 const sign=goal.userData.sign;
 for(const [name,side] of [['goal-front-post-left',-1],['goal-front-post-right',1]]){
  const post=goal.getObjectByName(name),base=post.localToWorld(new THREE.Vector3(0,-pitch.goalHeight/2,0)),expected=pitch.at(sign*pitch.halfLength,side*pitch.goalWidth/2);
  assert.ok(Math.hypot(base.x-expected[0],base.z-expected[1])<1e-9,'골대 기둥이 골라인에서 옆으로 어긋났습니다.');assert.ok(Math.abs(base.y-.46)<1e-9);
 }
}
// Destroying a different wing must not hide the entrance sign.
blocks.forEach((b,i)=>{b.alive=i===sign.userData.anchor;});updateAttachments();assert.equal(sign.visible,true);
blocks[sign.userData.anchor].alive=false;updateAttachments();assert.equal(sign.visible,false);
blocks.forEach(b=>b.alive=true);updateAttachments();assert.equal(sign.visible,true);
for(const [w,h] of [[390,844],[844,390],[1363,936]]){
 const camera=new THREE.PerspectiveCamera(40,w/h,.5,1500);configureGameCamera(camera,w,h);
 camera.position.set(Math.sin(-.48)*Math.sin(.96)*204,Math.cos(.96)*204,Math.cos(-.48)*Math.sin(.96)*204);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const targets=[sign.position,...goals.map(g=>new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()))];
 for(const point of targets){const p=point.clone().project(camera),x=(p.x+1)*w/2,y=(1-p.y)*h/2;assert.ok(x>10&&x<w-10,`주요 시설이 화면 밖입니다: ${w}x${h}`);assert.ok(y>80&&y<h-(w<=560?175:145),`주요 시설이 상단/하단 도구에 가려집니다: ${w}x${h} y=${y}`);}
}
console.log('통과: 실제 장면 간판 가림 9시점·직사각형 바닥/선 동일 축·사방 3m 여백·양쪽 골대 기둥 4개 골라인 일치·다른 동 파괴/복구·세로/가로 휴대폰 배치');
