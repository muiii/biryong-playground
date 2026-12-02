import * as THREE from './vendor/three.module.js';
import { CanvasRenderer, configureGameCamera } from './canvas-renderer.js';
import { SCHOOL_COLORS, schoolFacadeTexture, schoolFloorCount, addSchoolDetails } from './school-look.js';
import { addSoccerPitch, planPitch } from './sports-field.js';
import { DiggableTerrain } from './terrain.js';

const $ = id => document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tools=[
 {name:'망치',desc:'건물도 땅도 톡! 눌러서 부수고 파보세요.',radius:7,power:22,icon:'<path d="m8 7 4-4 8 8-4 4zM12 11 4 21l-2-2 9-9M15 4l3-2 4 4-3 3"/>'},
 {name:'충격탄',desc:'넓게 퍼지는 충격파로 블록을 시원하게 날려요.',radius:15,power:36,icon:'<circle cx="11" cy="14" r="7"/><path d="m15 8 3-4 3 1M4 4l2 2M21 12h2M2 15H0M11 1v3"/>'},
 {name:'레이저',desc:'건물을 관통하고 땅을 좁고 깊게 파요.',radius:4.5,power:16,icon:'<path d="m3 21 8-8m3-3 7-7M3 3l4 4M19 17l3 3M16 2v4M2 12h4"/><circle cx="12" cy="12" r="3"/>'},
 {name:'운석',desc:'하늘에서 떨어지는 운석! 넓은 범위를 한 번에.',radius:27,power:48,icon:'<circle cx="9" cy="15" r="6"/><path d="m9 7 7-6m-2 9 8-8m-5 13 5-5"/><path d="m6 13 2 3 3-1"/>'},
 {name:'지진',desc:'교정 전체가 흔들려요. 낮은 층부터 무너뜨려요.',radius:200,power:20,icon:'<path d="M2 16h4l3-9 4 14 3-12 3 7h3M4 4h16"/>'},
 {name:'회오리',desc:'블록을 공중으로 끌어올리는 작은 소용돌이.',radius:22,power:33,icon:'<path d="M3 4c17-4 26 3 11 6S2 15 12 17s0 4-3 5M5 7h12M8 13h9"/>'}
];
let selected=0,score=0,best=0,combo=0,lastHit=0,muted=true,night=false,history=[],blocks=[],moving=[],effects=[],total=0,destroyed=0,shake=0,ready=false;
let theta=1.38,phi=.94,distance=225,targetTheta=theta,targetPhi=phi,targetDistance=distance;
let renderer,scene,camera,campus,instances,dummy=new THREE.Object3D(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),ground,hemi,sun;
let audioCtx,toastTimer,impactTimer=0,terrain;
const target=new THREE.Vector3(0,0,0),particles=[],clock=new THREE.Clock();
const box=new THREE.BoxGeometry(1,1,1),debrisGeom=new THREE.BoxGeometry(1,1,1);
const palette={wall:SCHOOL_COLORS.brick,roof:SCHOOL_COLORS.roof,glass:SCHOOL_COLORS.glass};

for(let i=0;i<tools.length;i++){
 const b=document.createElement('button');b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tools[i].icon}</svg><b>${tools[i].name}</b><small>${i+1}</small>`;b.setAttribute('aria-label',`${i+1}: ${tools[i].name}`);b.onclick=()=>select(i);$('tools').append(b);
}
function select(i){selected=i;[...$('tools').children].forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-pressed',String(n===i));});$('tool-name').textContent=tools[i].name;$('tool-desc').textContent=tools[i].desc;}
select(0);
try{best=Number(localStorage.getItem('biryong-best-v1'))||0;}catch{}$('best').textContent=best.toLocaleString();
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2600);}
function sound(type){if(muted)return;try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type===2?'sawtooth':'triangle';o.frequency.setValueAtTime(type===2?700:110,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(30,audioCtx.currentTime+.22);g.gain.setValueAtTime(.15,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.25);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.27);}catch{muted=true;$('sound').querySelector('span').textContent='소리 불가';}}
function mat(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.86,...extra});}
function mesh(geometry,material,x=0,y=0,z=0,parent=scene){let m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
function cube(w,h,d,color,x,y,z,parent=scene){return mesh(new THREE.BoxGeometry(w,h,d),mat(color),x,y,z,parent);}
function polygonShape(poly){const s=new THREE.Shape();poly.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));s.closePath();return s;}
function flat(poly,color,y){const m=mesh(new THREE.ShapeGeometry(polygonShape(poly)),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.rotation.x=-Math.PI/2;m.position.y=y;return m;}
function line(points,color,width=1){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color,linewidth:width}));scene.add(l);return l;}
function inside(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
const angle=-1.746,cos=Math.cos(angle),sin=Math.sin(angle);
const local=([x,z])=>[x*cos+z*sin,-x*sin+z*cos];
const world=([x,z])=>[x*cos-z*sin,x*sin+z*cos];
function makeSchool(){
 const side=mat(0xffffff,{map:schoolFacadeTexture()}),top=mat(palette.roof),bottom=mat(0xbca58a);
 const material=[side,side,top,bottom,side,side];
 const cell=2.5,floor=3.65;
 for(const b of campus.buildings){let poly=b.polygon.map(local),xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
  for(let x=Math.min(...xs)+cell/2;x<Math.max(...xs);x+=cell)for(let z=Math.min(...zs)+cell/2;z<Math.max(...zs);z+=cell){if(!inside(x,z,poly))continue;const [wx,wz]=world([x,z]),rows=b.levels||schoolFloorCount(x,z);for(let y=0;y<rows;y++){if(b.kind==='gym'&&y===0&&(Math.round(x/cell)%4!==0||Math.round(z/cell)%3!==0))continue;blocks.push({kind:b.kind,home:new THREE.Vector3(wx,y*floor+floor/2+.35,wz),pos:new THREE.Vector3(wx,y*floor+floor/2+.35,wz),size:new THREE.Vector3(cell*.985,floor*.985,cell*.985),alive:true,floor:y,isRoof:y===rows-1,col:`${x.toFixed(2)},${z.toFixed(2)}`,v:new THREE.Vector3(),rot:new THREE.Vector3(),spin:new THREE.Vector3(),settled:true});if(b.kind==='gym'&&y===0)blocks.at(-1).size.set(.6,floor*.985,.6);}}
 }
 total=blocks.length;instances=new THREE.InstancedMesh(box,material,total);instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);instances.castShadow=true;instances.receiveShadow=true;scene.add(instances);blocks.forEach((b,i)=>updateBlock(b,i));instances.instanceMatrix.needsUpdate=true;
 // Roof fixtures are decorative, and follow the roof blocks they belong to.
 blocks.forEach((b,i)=>{if(b.kind!=='gym' && b.isRoof && i%57===0){b.fixture=cube(1.2,.75,1,0xc1c4b5,b.pos.x,b.pos.y+2.2,b.pos.z);b.fixture.rotation.y=-angle;}});
 const sign=document.createElement('canvas');sign.width=768;sign.height=128;let cx=sign.getContext('2d');cx.fillStyle='#f4efe3';cx.fillRect(0,0,768,128);cx.fillStyle='#234d46';cx.font='bold 76px sans-serif';cx.textAlign='center';cx.fillText('비 룡 중 학 교',384,91);let tx=new THREE.CanvasTexture(sign);tx.colorSpace=THREE.SRGBColorSpace;let sm=mesh(new THREE.PlaneGeometry(6.4,1.25),new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}));const signX=-18,wall=blocks.map((b,i)=>({b,i,p:local([b.home.x,b.home.z])})).filter(({b,p})=>b.kind==='main'&&b.floor===1&&Math.abs(p[0]-signX)<=b.size.x/2).sort((a,b)=>b.p[1]-a.p[1])[0];if(!wall)throw new Error('중앙현관 위 간판을 부착할 외벽이 없습니다.');const wallFront=wall.p[1]+wall.b.size.z/2,sp=world([signX,wallFront+.13]),bp=world([signX,wallFront+.065]);const backing=cube(6.5,1.35,.12,0xddd5c5,bp[0],6.3,bp[1]);backing.rotation.y=-angle;backing.userData.anchor=wall.i;sm.position.set(sp[0],6.3,sp[1]);sm.rotation.y=-angle;sm.name='school-sign';sm.userData.sign=true;sm.userData.anchor=wall.i;addSchoolDetails({scene,blocks,world,local,angle,cube,mesh,mat});
}
function updateBlock(b,i){dummy.position.copy(b.pos);dummy.rotation.set(b.rot.x,b.rot.y-angle,b.rot.z);dummy.scale.copy(b.size);dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);if(b.fixture){b.fixture.visible=b.alive;}}
function updateAttachments(){scene.traverse(m=>{if(m.userData.anchor!==undefined)m.visible=blocks[m.userData.anchor].alive;});}
function drawMap(){let c=$('minimap'),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.save();x.translate(94,76);x.scale(.8,.8);function p(poly,color){x.beginPath();poly.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle=color;x.fill();}p(campus.boundary,'#d4e0cf');campus.pitches.forEach(q=>p(planPitch(q).surfaceCorners,'#5b9257'));campus.buildings.forEach(b=>p(b.polygon,'#e8916a'));x.restore();x.fillStyle='#557769';x.font='bold 10px sans-serif';x.fillText('N',165,24);x.beginPath();x.moveTo(168,31);x.lineTo(165,40);x.lineTo(171,40);x.fill();}
function tree(x,z,s=1){const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(s);cube(.7,4,.7,0x8e7650,0,2,0,g);for(let i=0;i<3;i++){const m=mesh(new THREE.IcosahedronGeometry(3.3-i*.5,0),mat([0x6f9564,0x80a273,0x90af7d][i]),0,4.5+i*1.2,0,g);m.castShadow=true;}terrain?.bindProp(g,[[x,z]]);}
function addCampusDetails(){
 // Terracotta running apron and southern basketball pad share the soil lattice.
 const apron=flat(campus.track,0xb76d57,.24);apron.name='running-apron';terrain.bindSurface(apron,campus.track,0xb76d57,.24);apron.userData.surfaceLayer=1.5;
 const court=flat(campus.basketball,0xb4bca6,.30);court.name='basketball-court';terrain.bindSurface(court,campus.basketball,0xb4bca6,.30);court.userData.surfaceLayer=1.7;
 const frame=planPitch(campus.pitches[0]);
 const strip=(a,b,color=0xe7c1a4,width=.12)=>{
  const vertices=[],idx=[],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.ceil(len),nx=-dz/len*width,nz=dx/len*width;
  for(let i=0;i<n;i++){const s=i/n,t=(i+1)/n,k=i*4;for(const [v,side] of [[s,1],[s,-1],[t,1],[t,-1]])vertices.push(a[0]+dx*v+nx*side,.34,a[1]+dz*v+nz*side);idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(idx);const m=mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));terrain.bindPaint(m);m.userData.surfaceLayer=1.8;
 };
 // The lanes follow the long sides only; the actual yard is not a stadium oval.
 for(const sign of [-1,1])for(let lane=0;lane<3;lane++)strip(frame.at(-frame.halfLength-3,sign*(frame.halfWidth+3.6+lane*.85)),frame.at(frame.halfLength+3,sign*(frame.halfWidth+3.6+lane*.85)));
 const ps=campus.basketball;for(let i=0;i<4;i++)strip(ps[i],ps[(i+1)%4],0xeff1de,.10);
 const mid=ps[0].map((v,i)=>(v+ps[3][i])/2),end=ps[1].map((v,i)=>(v+ps[2][i])/2);strip(mid,end,0xeff1de,.10);
 for(const p of [mid,end]){const g=new THREE.Group();g.position.set(p[0],0,p[1]);scene.add(g);cube(.20,3.4,.20,0xe4e8df,0,1.9,0,g);cube(.14,1,1.7,0xf4f3de,0,3.3,0,g);const hoop=mesh(new THREE.TorusGeometry(.35,.04,6,20),mat(0xc37a46),p===mid?.55:-.55,2.85,0,g);hoop.rotation.x=Math.PI/2;terrain.bindProp(g,[p]);}
 // School motto stone: its size and silhouette are interpreted from photos.
 const stone=new THREE.Group(),p=campus.monument;stone.position.set(p[0],.1,p[1]);stone.rotation.y=-angle;stone.name='school-motto-stone';scene.add(stone);
 cube(4.2,.55,1.7,0x8b918a,0,.3,0,stone);const rock=mesh(new THREE.SphereGeometry(1,20,12),mat(0xa4aaa4),0,1.65,0,stone);rock.scale.set(2.25,1.3,.65);
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#a4aaa4';x.fillRect(0,0,512,256);x.textAlign='center';x.fillStyle='#263731';x.font='24px serif';x.fillText('교  훈',256,40);x.font='bold 100px serif';x.fillText('誠 實',256,151);x.font='bold 28px sans-serif';x.fillText('비 룡 중 학 교',256,220);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const sign=mesh(new THREE.PlaneGeometry(3.4,1.7),new THREE.MeshBasicMaterial({map:tx}),0,1.65,.66,stone);sign.userData.sign=true;terrain.bindProp(stone,[p]);
 // Green school-side protective fence, open at the entrance approach.
 const fence=(a,b)=>{const g=new THREE.Group();scene.add(g);const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);g.position.set((a[0]+b[0])/2,0,(a[1]+b[1])/2);g.rotation.y=-Math.atan2(dz,dx);for(let d=-len/2;d<=len/2;d+=4)cube(.12,4,.12,0x478e7b,d,2.3,0,g);for(let y=.5;y<4.4;y+=.55)cube(len,.035,.035,0x79a795,0,y,0,g);for(let d=-len/2;d<len/2;d+=.6)cube(.022,3.9,.022,0x79a795,d,2.4,0,g);terrain.bindProp(g,[a,b]);};
 fence(frame.at(-frame.halfLength-4,-frame.halfWidth-6),frame.at(frame.halfLength+4,-frame.halfWidth-6));
 terrain.refresh();
}

function environment(){
 scene.background=new THREE.Color(0xdcece8);scene.fog=new THREE.Fog(0xdcece8,320,650);
 hemi=new THREE.HemisphereLight(0xf5fbff,0x8f9f7c,2.3);scene.add(hemi);sun=new THREE.DirectionalLight(0xfff1d8,3.4);sun.position.set(-80,130,70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-130,right:130,top:130,bottom:-130,near:1,far:400});sun.shadow.bias=-.0007;sun.shadow.normalBias=.15;scene.add(sun);
 ground=cube(1250,1,1250,0xdce6d7,0,-18,0);
 terrain=new DiggableTerrain(campus.boundary);
 const base=mesh(terrain.skirtGeometry(),mat(0x9c8060,{side:THREE.DoubleSide}));base.name='campus-soil-sides';base.userData.surfaceLayer=0;
 const yard=flat(campus.boundary,0xc1d0aa,.12);yard.name='diggable-yard';terrain.bindSurface(yard,campus.boundary,0xc1d0aa,.12);
 addCampusDetails();campus.pitches.forEach(p=>addSoccerPitch({scene,polygon:p,mesh,cube,mat,line,terrain,turf:0x477e4c}));
 // Planting locations are interpreted from the aerial photo and facade views.
 for(const p of campus.trees)tree(...p,.7);
 for(const b of campus.buildings){let p=b.polygon;line(p.map(v=>[v[0],.24,v[1]]),0xf2e9d7);}
 // The neighbouring elementary school is intentionally outside this campus.
 const road=cube(12,.1,170,0xabb9af,-60,-1.4,0);road.rotation.y=-.17;
}
function updateUI(){ $('score').textContent=Math.round(score).toLocaleString();let p=Math.round(destroyed/total*100);$('percent').textContent=p+'%';$('meter').style.width=p+'%';$('block-count').textContent=`${destroyed} / ${total} 블록`;$('undo').disabled=!history.length;$('earth-count').textContent=`파낸 흙 ${Math.round(terrain?.volume||0).toLocaleString()} m³`;if(score>best){best=score;$('best').textContent=Math.round(best).toLocaleString();try{localStorage.setItem('biryong-best-v1',String(best));}catch{}}drawMap();}
function snapshot(){return {score,destroyed,terrain:terrain.snapshot(),blocks:blocks.map(b=>({alive:b.alive,p:b.pos.toArray(),r:b.rot.toArray()}))};}
function remember(){history.push(snapshot());if(history.length>12)history.shift();}
function launchBlock(b,i,center,tool){if(!b.alive)return;b.alive=false;b.settled=false;destroyed++;let dir=b.home.clone().sub(center);dir.y=Math.max(3,Math.abs(dir.y));dir.normalize();b.v.copy(dir).multiplyScalar(tool.power*(.65+Math.random()*.7));b.v.y+=tool===tools[5]?25:10;if(tool===tools[5]){b.v.x=-dir.z*tool.power;b.v.z=dir.x*tool.power;}b.spin.set((Math.random()-.5)*6,(Math.random()-.5)*6,(Math.random()-.5)*6);if(!moving.includes(i))moving.push(i);}
function impact(p,toolIndex=selected){
 const t=performance.now();if(t-impactTimer<200)return;impactTimer=t;const tool=tools[toolIndex];
 const hit=[];blocks.forEach((b,i)=>{if(!b.alive)return;let d=toolIndex===2?Math.hypot(b.home.x-p.x,b.home.z-p.z):b.home.distanceTo(p);if(toolIndex===4){if(b.floor<2&&Math.random()<.44)hit.push(i);}else if(d<tool.radius)hit.push(i);});
 const canDig=terrain.contains(p.x,p.z);
 if(!hit.length&&!canDig){toast('학교나 운동장 안을 눌러 보세요.');return;}
 remember();const earth=terrain.dig(p,toolIndex);
 // Previously settled rubble falls into a newly excavated hole as well.
 if(earth>0)blocks.forEach((b,i)=>{if(!b.alive&&b.settled&&b.pos.y>terrain.height(b.pos.x,b.pos.z)+1.8){b.settled=false;b.v.set(0,0,0);if(!moving.includes(i))moving.push(i);}});
 // Undermining a foundation also releases the column standing on it.
 blocks.forEach((b,i)=>{if(b.alive&&terrain.height(b.home.x,b.home.z)<-1.5&&!hit.includes(i))hit.push(i);});
 if(!hit.length&&earth<.01){history.pop();toast('이곳은 충분히 깊게 팠어요. 다른 땅도 눌러 보세요.');updateUI();return;}
 combo=t-lastHit<2300?Math.min(combo+1,10):1;lastHit=t;hit.forEach(i=>launchBlock(blocks[i],i,p,tool));
 // Unsupported columns collapse; the same block can only score once.
 const columns=new Set(hit.filter(i=>blocks[i].floor<2).map(i=>blocks[i].col));blocks.forEach((b,i)=>{if(b.alive&&columns.has(b.col))launchBlock(b,i,p,{power:12});});
 score+=((destroyed-history[history.length-1].destroyed)*10+Math.round(earth*.3))*combo;$('combo').innerHTML=`<strong>${combo}×</strong><span>${combo>=5?'AMAZING!':combo>=3?'SO SATISFYING!':'GOOD HIT!'}</span>`;$('combo').classList.add('show');
 if(!reduced)shake=toolIndex===4?2.4:tool.radius*.035;ring(p,tool.radius,toolIndex===2?0x71f6e5:0xf5aa73);sparks(p,toolIndex===2?0x65e9e7:0xecd2a0,toolIndex===3?44:18);if(toolIndex===2)beam(p);if(toolIndex===5)vortex(p);sound(toolIndex);updateUI();if(earth>0&&hit.length===0)toast(`땅을 팠어요 · 깊이 ${Math.abs(terrain.height(p.x,p.z)).toFixed(1)}m`);else if(destroyed===total)toast('학교를 모두 부쉈어요! 운동장과 땅도 파보세요.');
}
function ring(p,r,color){let m=mesh(new THREE.RingGeometry(.9,1,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.5,p.z);effects.push({m,life:0,max:.7,r,kind:'ring'});}
function sparks(p,color,n){for(let i=0;i<n;i++){const m=mesh(debrisGeom,mat(color));m.position.copy(p);const sz=.5+Math.random()*.7;m.scale.setScalar(sz);particles.push({m,v:new THREE.Vector3((Math.random()-.5)*25,Math.random()*22+8,(Math.random()-.5)*25),life:0,max:2.3});}while(particles.length>160){let a=particles.shift();scene.remove(a.m);a.m.material.dispose();}}
function beam(p){const m=mesh(new THREE.CylinderGeometry(.45,.45,110,12),new THREE.MeshBasicMaterial({color:0x7bfff1,transparent:true,opacity:.9}),p.x,55,p.z);effects.push({m,life:0,max:.5,kind:'beam'});}
function vortex(p){for(let i=0;i<6;i++){let m=mesh(new THREE.TorusGeometry(3+i*1.6,.16,5,40),new THREE.MeshBasicMaterial({color:0xc9f2d9,transparent:true,opacity:.7}));m.rotation.x=Math.PI/2;m.position.set(p.x,3+i*4,p.z);effects.push({m,life:0,max:1.1,kind:'vortex'});}}
function meteor(p,idx){if(effects.some(e=>e.kind==='meteor'))return;const m=mesh(new THREE.IcosahedronGeometry(4,1),mat(0x614a3e,{emissive:0xff4e13,emissiveIntensity:1.3}));m.position.copy(p).add(new THREE.Vector3(-35,100,-20));effects.push({m,life:0,max:.85,kind:'meteor',p:p.clone(),idx});sound(3);}
function restore(s){effects.forEach(e=>{scene.remove(e.m);e.m.geometry.dispose();e.m.material.dispose();});effects=[];particles.forEach(e=>{scene.remove(e.m);e.m.material.dispose();});particles.length=0;moving=[];terrain.restore(s?.terrain);blocks.forEach((b,i)=>{let v=s?.blocks[i];b.alive=v?v.alive:true;b.pos.fromArray(v?v.p:b.home.toArray());b.rot.fromArray(v?v.r:[0,0,0]);b.v.set(0,0,0);b.settled=true;updateBlock(b,i);});instances.instanceMatrix.needsUpdate=true;destroyed=s?s.destroyed:0;score=s?s.score:0;combo=0;lastHit=0;shake=0;$('combo').classList.remove('show');updateUI();}
$('undo').onclick=()=>{if(!history.length||!ready)return;restore(history.pop());toast('직전 상태로 되돌렸어요.');};
$('reset').onclick=()=>{if(!ready)return;remember();restore(null);toast('학교와 운동장, 땅을 모두 복구했어요.');};
$('home').onclick=()=>{targetTheta=1.38;targetPhi=.94;targetDistance=225;};$('rotate-left').onclick=()=>targetTheta-=.35;$('rotate-right').onclick=()=>targetTheta+=.35;$('zoom-in').onclick=()=>targetDistance=clamp(targetDistance*.85,65,340);$('zoom-out').onclick=()=>targetDistance=clamp(targetDistance*1.18,65,340);
$('sound').onclick=()=>{muted=!muted;$('sound').querySelector('span').textContent=muted?'소리 끔':'소리 켬';$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');if(!muted)sound(0);};
$('night').onclick=()=>{if(!ready)return;night=!night;document.body.classList.toggle('dark',night);const c=night?0x263d4c:0xdcece8;scene.background.set(c);scene.fog.color.set(c);hemi.intensity=night?.65:2.3;sun.intensity=night?.75:3.4;$('night').querySelector('span').textContent=night?'낮으로':'밤으로';};
$('close-info').onclick=$('start').onclick=()=>$('info').close();$('info').addEventListener('click',e=>{if(e.target===$('info')){const b=$('info').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('info').close();}});
$('capture').onclick=()=>{if(!ready)return;try{renderer.render(scene,camera);const c=document.createElement('canvas');c.width=1600;c.height=1000;let x=c.getContext('2d');x.fillStyle=night?'#263d4c':'#dcece8';x.fillRect(0,0,c.width,c.height);const aspect=renderer.domElement.width/renderer.domElement.height;let w=1600,h=w/aspect;if(h>1000){h=1000;w=h*aspect;}x.drawImage(renderer.domElement,(1600-w)/2,(1000-h)/2,w,h);x.fillStyle='#173e3be6';x.fillRect(0,0,1600,112);x.fillStyle='#fff';x.font='bold 32px sans-serif';x.fillText('비룡중 플레이그라운드',40,49);x.font='20px sans-serif';x.fillText(`점수 ${Math.round(score).toLocaleString()}   ·   블록 파괴율 ${Math.round(destroyed/total*100)}%`,40,86);x.font='15px sans-serif';x.fillStyle=night?'#fff':'#23463a';x.fillText('비룡중 플레이그라운드 · 지도 © OpenStreetMap 기여자 · 사진 참고 · 세부 치수는 추정',40,970);c.toBlob(blob=>{if(!blob){toast('사진을 저장하지 못했어요. 다시 눌러 주세요.');return;}let a=document.createElement('a'),url=URL.createObjectURL(blob);a.download='biryong-playground.png';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('현재 화면을 사진으로 저장했어요.');},'image/png');}catch{toast('사진 저장에 실패했어요. 다시 시도해 주세요.');}};
document.addEventListener('keydown',e=>{if($('info').open)return;if(e.key>='1'&&e.key<='6')select(+e.key-1);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('undo').click();}if(e.key.toLowerCase()==='r')$('reset').click();if(e.key.toLowerCase()==='n')$('night').click();});

function input(){const el=renderer.domElement, touches=new Map();let down=null,pinch=0,multitouch=false;el.addEventListener('contextmenu',e=>e.preventDefault());el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===1){down={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};multitouch=false;}else{multitouch=true;down=null;const a=[...touches.values()];pinch=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);}});el.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const a=[...touches.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pinch&&d)targetDistance=clamp(targetDistance*pinch/d,65,340);pinch=d;return;}if(!down||multitouch)return;let dx=e.clientX-down.lastX,dy=e.clientY-down.lastY;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.moved=true;if(down.moved){targetTheta-=dx*.007;targetPhi=clamp(targetPhi-dy*.006,.24,1.4);}down.lastX=e.clientX;down.lastY=e.clientY;});el.addEventListener('pointerup',e=>{touches.delete(e.pointerId);if(down&&!down.moved&&!multitouch&&e.button===0)tap(e.clientX,e.clientY);if(!touches.size){down=null;multitouch=false;pinch=0;}});el.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);down=null;multitouch=false;});el.addEventListener('wheel',e=>{e.preventDefault();targetDistance=clamp(targetDistance*Math.exp(e.deltaY*.001),65,340);},{passive:false});}
function tap(x,y){pointer.set(x/innerWidth*2-1,-y/innerHeight*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects([instances,...terrain.bindings.filter(b=>b.color).map(b=>b.object)]);let hit=hits.find(h=>h.object!==instances||blocks[h.instanceId]?.alive);let p;if(hit)p=hit.point.clone();else{const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);p=new THREE.Vector3();if(!ray.ray.intersectPlane(plane,p))return;}if(selected===3)meteor(p,selected);else impact(p);}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);theta+=(targetTheta-theta)*.12;phi+=(targetPhi-phi)*.12;distance+=(targetDistance-distance)*.12;camera.position.set(Math.sin(theta)*Math.sin(phi)*distance,Math.cos(phi)*distance,Math.cos(theta)*Math.sin(phi)*distance);if(shake>.01&&!reduced){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=.92;}camera.lookAt(target);
 let dirty=false;moving=moving.filter(i=>{let b=blocks[i];if(b.settled)return false;b.v.y-=30*dt;b.pos.addScaledVector(b.v,dt);b.rot.addScaledVector(b.spin,dt);const floorY=terrain.height(b.pos.x,b.pos.z)+1.7;if(b.pos.y<floorY){b.pos.y=floorY;if(Math.abs(b.v.y)>3){b.v.y=-b.v.y*.25;b.v.x*=.5;b.v.z*=.5;b.spin.multiplyScalar(.5);}else{b.v.set(0,0,0);b.settled=true;}}b.pos.x=clamp(b.pos.x,-160,160);b.pos.z=clamp(b.pos.z,-160,160);updateBlock(b,i);dirty=true;return !b.settled;});if(dirty)instances.instanceMatrix.needsUpdate=true;
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life+=dt;const t=clamp(e.life/e.max,0,1);if(e.kind==='ring'){e.m.scale.setScalar(.5+e.r*t);e.m.material.opacity=(1-t)*.7;}if(e.kind==='beam')e.m.material.opacity=1-t;if(e.kind==='vortex'){e.m.rotation.z+=dt*4;e.m.material.opacity=(1-t)*.7;}if(e.kind==='meteor'){e.m.position.copy(e.p).add(new THREE.Vector3(-35*(1-t),100*(1-t),-20*(1-t)));e.m.rotation.x+=dt*3;}if(t>=1){scene.remove(e.m);e.m.geometry.dispose();e.m.material.dispose();effects.splice(i,1);if(e.kind==='meteor')impact(e.p,e.idx);}}
 for(let i=particles.length-1;i>=0;i--){let e=particles[i];e.life+=dt;e.v.y-=22*dt;e.m.position.addScaledVector(e.v,dt);e.m.rotation.x+=dt*2;e.m.scale.multiplyScalar(1-dt*.4);if(e.life>e.max||e.m.position.y<terrain.height(e.m.position.x,e.m.position.z)){scene.remove(e.m);e.m.material.dispose();particles.splice(i,1);}}
 if(performance.now()-lastHit>2400)$('combo').classList.remove('show');updateAttachments();renderer.render(scene,camera);
}
async function init(){try{
 const res=await fetch('campus.json');if(!res.ok)throw Error('학교 지도 데이터를 읽지 못했습니다.');campus=await res.json();scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.5,1500);configureGameCamera(camera,innerWidth,innerHeight);try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});}catch{renderer=new CanvasRenderer();}renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('scene').append(renderer.domElement);environment();makeSchool();updateUI();input();addEventListener('resize',()=>{configureGameCamera(camera,innerWidth,innerHeight);renderer.setSize(innerWidth,innerHeight);});ready=true;animate();$('loading').classList.add('hidden');setTimeout(()=>$('loading').style.display='none',550);setTimeout(()=>toast('건물도 운동장도 톡 눌러 보세요'),500);
 }catch(e){console.error(e);$('loading').innerHTML='<h2>게임 화면을 열지 못했어요</h2><p>WebGL을 지원하는 브라우저에서 다시 열어 주세요.</p><button class="primary" style="width:auto" onclick="location.reload()">다시 시도</button>';}}
init();
