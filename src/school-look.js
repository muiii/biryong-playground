import * as THREE from './vendor/three.module.js';

// Observed in the official facade photograph and Grid-A's FIRST as-built photo.
// Neither the architect's colour-edited second photo nor a generic school is used.
export const SCHOOL_COLORS={brick:0xc49973,frame:0x3c535e,glass:0x66858b,roof:0x568676,cream:0xddc69b,gymBlue:0x477e99,gymYellow:0xe6bb47};
export function schoolFacadeTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=320;const x=c.getContext('2d');
 x.fillStyle='#c49772';x.fillRect(0,0,256,320);
 x.strokeStyle='#af8766';x.lineWidth=1;
 for(let y=0;y<320;y+=9){x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();for(let a=(y/9%2)*20;a<256;a+=40){x.beginPath();x.moveTo(a,y);x.lineTo(a,y+9);x.stroke();}}
 // Buff horizontal floor bands, dark blue-green four-pane window groups.
 x.fillStyle='#dec9a1';x.fillRect(0,0,256,13);x.fillRect(0,306,256,14);
 x.fillStyle='#314650';x.fillRect(21,47,214,154);
 const g=x.createLinearGradient(0,49,0,198);g.addColorStop(0,'#3e5c69');g.addColorStop(.6,'#77969c');g.addColorStop(1,'#a2b7b4');x.fillStyle=g;x.fillRect(26,52,204,144);
 x.strokeStyle='#394f59';x.lineWidth=5;x.strokeRect(24,50,208,148);x.beginPath();for(const a of [76,128,180]){x.moveTo(a,51);x.lineTo(a,198);}x.moveTo(24,91);x.lineTo(232,91);x.stroke();
 x.fillStyle='#ded0b2';x.fillRect(17,201,222,7);
 x.fillStyle='#94785f';for(let i=0;i<4;i++)for(let j=0;j<3;j++)x.fillRect(98+i*13,239+j*10,6,4);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function schoolFloorCount(){return 4;}
export function addSchoolDetails({scene,blocks,world,local,angle,cube,mesh,mat}){
 const front=-4.3,entryX=24.8;
 const anchor=(x,y,z)=>{let best=Infinity,id=0;blocks.forEach((b,i)=>{const p=local([b.home.x,b.home.z]),d=(p[0]-x)**2+(p[1]-z)**2+(b.home.y-y)**2;if(d<best){best=d;id=i;}});return id;};
 const group=(x,y,z,a=y)=>{const g=new THREE.Group(),p=world([x,z]);g.position.set(p[0],y,p[1]);g.rotation.y=-angle;g.userData.anchor=anchor(x,a,z);scene.add(g);return g;};
 const attach=(m,i)=>{m.userData.anchor=i;return m;};
 const bar=(a,b,r,color,parent)=>{const delta=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),mid=new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5),m=mesh(new THREE.CylinderGeometry(r,r,delta.length(),7),mat(color),mid.x,mid.y,mid.z,parent);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;};
 // Rectangular glazed stair bay: dark frames and small red transoms, not a gable.
 const tower=group(38,0,-6,8);tower.name='school-staircase';
 cube(4.2,14.6,1.4,SCHOOL_COLORS.glass,0,7.65,0,tower);
 for(let x=-2;x<=2.01;x+=1)cube(.10,14.7,.18,0x3e4e54,x,7.65,.78,tower);
 for(let y=1.1;y<15;y+=1.82)cube(4.3,.1,.18,0x894b42,0,y,.8,tower);
 cube(4.8,.32,2.3,SCHOOL_COLORS.cream,0,15.1,.2,tower);
 // The central curved roof volume sits on the rear side, as in the aerial view.
 const drum=group(-18,0,-29,10);drum.name='rear-stair-drum';
 mesh(new THREE.CylinderGeometry(4.5,4.5,14.6,24),mat(SCHOOL_COLORS.brick),0,7.65,0,drum);
 mesh(new THREE.CylinderGeometry(4.8,4.8,.3,24),mat(SCHOOL_COLORS.roof),0,15.1,0,drum);
 // Green barrel canopy at the entrance, with white posts and arched ribs.
 const entry=group(entryX,0,front,2);entry.name='north-entrance';
 cube(7.1,3.05,.35,0x385963,0,1.9,.1,entry);
 for(const x of [-2.9,-1,1,2.9])cube(.10,3,.2,0xc4cdc5,x,1.9,.35,entry);
 for(let i=0;i<3;i++)cube(9-i*.2,.18,5-i*.75,0xd3ccc0,0,.10+i*.18,3.6-i*.28,entry);
 const canopy=(parent,width=9,z=3)=>{
  const positions=[],indices=[];
  for(let i=0;i<=20;i++){const t=i/20*Math.PI;for(const x of [-width/2,width/2])positions.push(x,4.1+1.35*Math.sin(t),z+3*Math.cos(t));if(i<20){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geom.setIndex(indices);geom.computeVertexNormals();mesh(geom,mat(0x3e9b78,{side:THREE.DoubleSide}),0,0,0,parent);
  for(const x of [-width/2,0,width/2]){for(let i=0;i<14;i++){const a=i/14*Math.PI,b=(i+1)/14*Math.PI;bar([x,4.15+1.35*Math.sin(a),z+3*Math.cos(a)],[x,4.15+1.35*Math.sin(b),z+3*Math.cos(b)],.065,0xd3ded0,parent);}for(const zz of [z-2.8,z+2.8])cube(.14,4.2,.14,0xc7d6cd,x,2.1,zz,parent);}
 };
 canopy(entry);
 const second=group(-18,0,-3.5,2);second.name='school-entry';cube(5.7,3.05,.35,0x385963,0,1.9,.1,second);for(const x of [-1.85,0,1.85])cube(.10,3,.2,0xc4cdc5,x,1.9,.35,second);canopy(second,6,2);
 // Wide projecting cream eaves and green flat roofs, each tied to a roof block.
 const roofKeys=new Set(blocks.filter(b=>b.kind==='main'&&b.isRoof).map(b=>{const p=local([b.home.x,b.home.z]);return `${Math.round(p[0]/2.5)},${Math.round(p[1]/2.5)}`;}));
 blocks.forEach((b,i)=>{if(b.kind==='gym'||!b.isRoof)return;const p=local([b.home.x,b.home.z]),ix=Math.round(p[0]/2.5),iz=Math.round(p[1]/2.5),edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!roofKeys.has(`${ix+a},${iz+b}`));const cap=cube(b.size.x+.42,.28,b.size.z+.42,edge?SCHOOL_COLORS.cream:SCHOOL_COLORS.roof,b.home.x,b.home.y+b.size.y/2+.12,b.home.z);cap.rotation.y=-angle;attach(cap,i);const roof=cube(b.size.x,.12,b.size.z,SCHOOL_COLORS.roof,b.home.x,b.home.y+b.size.y/2+.32,b.home.z);roof.rotation.y=-angle;attach(roof,i);});
 // Gym skins preserve the as-built blue roof edge, yellow upper strip, brick
 // lower wall and continuous windows. Ground columns stay open for parking.
 const gymBlocks=blocks.map((b,i)=>({b,i})).filter(({b})=>b.kind==='gym');
 if(gymBlocks.length){
  const cells=new Set(gymBlocks.map(({b})=>{const p=local([b.home.x,b.home.z]);return `${b.floor}:${Math.round(p[0]/2.5)}:${Math.round(p[1]/2.5)}`;}));
  for(const {b,i} of gymBlocks){const p=local([b.home.x,b.home.z]);
   if(b.floor===0)continue;
   const color=b.floor===1?0xb69b7b:b.floor===2?SCHOOL_COLORS.gymYellow:0x708b91;
   for(const [dx,dz,w,d] of [[0,1,b.size.x,.12],[0,-1,b.size.x,.12],[1,0,.12,b.size.z],[-1,0,.12,b.size.z]]){
    if(cells.has(`${b.floor}:${Math.round(p[0]/2.5)+dx}:${Math.round(p[1]/2.5)+dz}`))continue;
    const g=group(p[0]+dx*b.size.x/2,0,p[1]+dz*b.size.z/2,b.home.y);g.userData.anchor=i;
    cube(w,b.size.y,d,color,0,b.home.y,0,g);
    if(b.floor===1||b.floor===3){cube(dx?.16:b.size.x*.94,b.floor===3?1.9:.52,dz?.16:b.size.z*.94,0x6c9296,0,b.home.y+.25,dz*.09,g);for(const t of [-.35,.35])cube(dx?.20:.055,b.floor===3?1.9:.55,dz?.20:.055,0xd9ddc9,dx?dx*.10:t*b.size.x,b.home.y+.25,dz?dz*.10:t*b.size.z,g);}
   }
   if(b.isRoof){const cap=cube(b.size.x+.20,.28,b.size.z+.20,SCHOOL_COLORS.gymBlue,b.home.x,b.home.y+b.size.y/2+.2,b.home.z);cap.rotation.y=-angle;attach(cap,i);}
  }
 }
 return {entry:second,tower};
}
