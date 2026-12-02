import * as THREE from '../src/vendor/three.module.js';
import assert from 'node:assert/strict';
import {DiggableTerrain} from '../src/terrain.js';
import {configureGameCamera} from '../src/canvas-renderer.js';
import {readFileSync} from 'node:fs';
import {SCHOOL_COLORS,schoolFacadeTexture,schoolFloorCount,addSchoolDetails} from '../src/school-look.js';
import {addSoccerPitch,planPitch} from '../src/sports-field.js';
function node(){
 const context={clearRect(){},save(){},restore(){},translate(){},scale(){},closePath(){},fill(){},fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},createLinearGradient(){return{addColorStop(){}}}};
 return {children:[],style:{},classList:{toggle(){},add(){},remove(){}},append(v){this.children.push(v)},setAttribute(){},addEventListener(){},querySelector(){return node()},getContext(){return context}};
}
const nodes=new Map();const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,addEventListener(){}};
globalThis.document=document;
let source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/mg,'').replace(/init\(\);\s*$/,'');
const build=new Function('THREE','CanvasRenderer','SCHOOL_COLORS','schoolFacadeTexture','schoolFloorCount','addSchoolDetails','addSoccerPitch','document','matchMedia','localStorage','DiggableTerrain','planPitch',source+';return function(data){campus=data;scene=new THREE.Scene();environment();makeSchool();scene.updateMatrixWorld(true);return {scene,blocks,updateAttachments,terrain,snapshot,restore,strike(p,tool){impactTimer=-Infinity;impact(p,tool);},get score(){return score;},get history(){return history;}};};')(THREE,class{},SCHOOL_COLORS,schoolFacadeTexture,schoolFloorCount,addSchoolDetails,addSoccerPitch,document,()=>({matches:false}),{getItem(){return null}},DiggableTerrain,planPitch);
const data=JSON.parse(readFileSync(new URL('../src/campus.json',import.meta.url),'utf8'));
const state=build(data),{scene,blocks,updateAttachments}=state,pitch=planPitch(data.pitches[0]),ray=new THREE.Raycaster();
const firstMesh=(origin,target)=>{ray.set(origin,target.clone().sub(origin).normalize());return ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh);};
const sign=scene.getObjectByName('school-sign'),entry=scene.getObjectByName('school-entry');
assert.ok(sign,'학교 간판이 없습니다.');
const entryCenter=entry.getWorldPosition(new THREE.Vector3()),normal=new THREE.Vector3(0,0,1).applyQuaternion(sign.quaternion),horizontal=new THREE.Vector3(1,0,0).applyQuaternion(sign.quaternion);
assert.ok(Math.abs(sign.position.clone().sub(entryCenter).dot(horizontal))<.01,'간판이 중앙현관 중심에서 벗어났습니다.');
assert.equal(blocks[sign.userData.anchor].floor,1,'간판은 중앙현관 위 외벽 블록에 고정되어야 합니다.');
ray.set(sign.position,normal.clone().negate());const wallHit=ray.intersectObjects(scene.children,true).find(h=>h.object.isInstancedMesh);assert.ok(wallHit&&wallHit.distance<.15,'학교 간판이 본관 외벽에서 떨어져 있습니다.');
for(const theta of [.98,1.18,1.38])for(const phi of [.68,.94,1.18]){
 const cameraPosition=new THREE.Vector3(Math.sin(theta)*Math.sin(phi)*225,Math.cos(phi)*225,Math.cos(theta)*Math.sin(phi)*225);
 const first=firstMesh(cameraPosition,sign.position);assert.ok(first.object===sign,`간판 가림: ${theta},${phi}, ${first.object.name||first.object.type}`);
}
const [px,pz]=pitch.center;
const surface=firstMesh(new THREE.Vector3(px,100,pz),new THREE.Vector3(px,0,pz));assert.ok(surface.point.y>.39,'운동장 표면이 땅 아래로 가려졌습니다.');
const goals=[];scene.traverse(m=>{if(m.userData.pitchPart==='goal')goals.push(m);});assert.equal(goals.length,2);
for(const goal of goals){const p=goal.getWorldPosition(new THREE.Vector3());const hit=firstMesh(new THREE.Vector3(p.x,100,p.z),new THREE.Vector3(p.x,0,p.z));assert.ok(hit.point.y>2.9,'골대 프레임이 운동장 아래로 가려졌습니다.');}
// Ground, boundary lines and goals share exactly one rotated coordinate frame.
const ground=scene.getObjectByName('pitch-surface'),frame=scene.getObjectByName('football-field');
// Layer offsets must keep turf above the apron even with a low precision depth buffer.
const apron=scene.getObjectByName('running-apron');assert.ok(ground.material.polygonOffset&&apron.material.polygonOffset);
assert.ok(ground.material.polygonOffsetUnits<apron.material.polygonOffsetUnits);
scene.traverse(m=>{if(m.name==='pitch-markings')assert.ok(m.material.polygonOffsetUnits<ground.material.polygonOffsetUnits);});
assert.ok(source.includes('PerspectiveCamera(40,innerWidth/innerHeight,5,900)'),'축소 시 지면 깊이 정밀도가 부족합니다.');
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
 camera.position.set(Math.sin(1.38)*Math.sin(.94)*225,Math.cos(.94)*225,Math.cos(1.38)*Math.sin(.94)*225);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const targets=[sign.position,...goals.map(g=>new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()))];
 for(const point of targets){const p=point.clone().project(camera),x=(p.x+1)*w/2,y=(1-p.y)*h/2;assert.ok(x>10&&x<w-10,`주요 시설이 화면 밖입니다: ${w}x${h}`);assert.ok(y>80&&y<h-(w<=560?175:145),`주요 시설이 상단/하단 도구에 가려집니다: ${w}x${h} y=${y}`);}
 // Keep the entire school and southern court above the tool dock at startup.
 for(const [x,z] of data.boundary){const p=new THREE.Vector3(x,.12,z).project(camera),sx=(p.x+1)*w/2,sy=(1-p.y)*h/2;assert.ok(sx>5&&sx<w-5,`부지 잘림: ${w}x${h} x=${sx}`);assert.ok(sy>75&&sy<h-(w<=560?175:145),`부지와 도구 겹침: ${w}x${h} y=${sy}`);}

}
console.log('통과: 실제 장면 간판 가림 9시점·직사각형 바닥/선 동일 축·사방 3m 여백·양쪽 골대 기둥 4개 골라인 일치·다른 동 파괴/복구·세로/가로 휴대폰 배치');

const gymBlocks=blocks.filter(b=>b.kind==='gym');assert.ok(gymBlocks.length>100,'청솔관 블록이 없습니다.');assert.ok(gymBlocks.filter(b=>b.floor===0).length<gymBlocks.filter(b=>b.floor===1).length/5,'청솔관 주차장 필로티가 막혔습니다.');
assert.ok(blocks.filter(b=>b.kind==='main').every(b=>b.floor<4),'본관 층수가 사진의 4층과 다릅니다.');
assert.ok(scene.getObjectByName('school-motto-stone'),'교훈석이 없습니다.');assert.ok(scene.getObjectByName('running-apron'),'트랙이 없습니다.');assert.ok(scene.getObjectByName('basketball-court'),'남측 농구장이 없습니다.');
// Exercise the actual input action, rather than just testing a crater formula.
const initial=state.snapshot(),point=new THREE.Vector3(px,.4,pz);
assert.equal(state.terrain.volume,0);
assert.equal(scene.getObjectByName('diggable-yard').userData.surfaceLayer,1);assert.equal(ground.userData.surfaceLayer,2);scene.traverse(m=>{if(m.name==='pitch-markings')assert.equal(m.userData.surfaceLayer,3,'호환 렌더링에서 흰 선 표시 순서가 손상됐습니다.');});
for(let tool=0;tool<6;tool++){
 state.restore(initial);state.strike(point,tool);
 assert.ok(state.terrain.height(px,pz)<-1,`도구 ${tool}가 운동장을 파지 못했습니다.`);
 assert.ok(state.terrain.volume>0);assert.ok(state.score>0,'땅 파기 점수가 없습니다.');
 const hole=firstMesh(new THREE.Vector3(px,100,pz),new THREE.Vector3(px,-20,pz));
 assert.ok(hole.point.y<-.6,'구덩이가 기존 운동장 또는 토대에 가려졌습니다.');
 const saved=state.history.pop();state.restore(saved);
 assert.equal(state.terrain.volume,0,'되돌리기가 흙을 복구하지 못했습니다.');assert.equal(state.score,initial.score);
}
state.strike(point,0);const first=state.terrain.height(px,pz);state.strike(point,0);assert.ok(state.terrain.height(px,pz)<first,'반복 타격이 더 깊게 파지 못했습니다.');
const dug=state.snapshot();state.restore(null);assert.equal(state.terrain.volume,0);state.restore(dug);assert.ok(state.terrain.volume>0,'전체 복구를 되돌릴 때 구덩이가 사라졌습니다.');
for(let n=0;n<12;n++)state.strike(point,3);assert.ok(Math.min(...state.terrain.heights)>=-15,'지면이 토대 아래로 뚫렸습니다.');
state.restore(initial);state.strike(new THREE.Vector3(500,0,500),0);assert.equal(state.terrain.volume,0,'부지 밖에서 땅이 파였습니다.');
state.restore(initial);console.log('통과: 6개 도구 실제 타격·깊이/점수·바닥 가림·반복 굴착·15m 한계·땅/학교 일괄 되돌리기·복구 되돌리기·부지 밖 클릭');
