import * as THREE from './vendor/three.module.js';

// Features observed in the school website's front-elevation photograph.
// Dimensions and the concealed elevations remain approximate.
export const SCHOOL_COLORS={brick:0xb97049,mint:0xb9d3ad,frame:0xbd7849,glass:0x61817b,roof:0x969d8b,salmon:0xd8997c};
export function schoolFacadeTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=320;
 const x=c.getContext('2d');x.fillStyle='#bc774f';x.fillRect(0,0,256,320);
 for(let y=0;y<320;y+=10){x.strokeStyle='#925f43';x.lineWidth=1;x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();for(let a=(y/10%2)*18;a<256;a+=36){x.beginPath();x.moveTo(a,y);x.lineTo(a,y+10);x.stroke();}}
 x.fillStyle='#bcd8b1';x.fillRect(19,182,218,121);
 x.strokeStyle='#97b89d';x.lineWidth=2;x.strokeRect(19,182,218,121);
 x.fillStyle='#865b42';x.fillRect(18,36,220,135);
 const g=x.createLinearGradient(0,40,0,170);g.addColorStop(0,'#46655e');g.addColorStop(.55,'#7d9a8c');g.addColorStop(1,'#aac3ad');x.fillStyle=g;x.fillRect(25,42,206,122);
 x.strokeStyle='#c17b49';x.lineWidth=7;x.strokeRect(23,41,210,124);x.beginPath();for(const a of [92,162]){x.moveTo(a,42);x.lineTo(a,166);}x.moveTo(24,79);x.lineTo(232,79);x.stroke();
 x.fillStyle='#e0c8a2';x.fillRect(15,170,226,7);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function schoolFloorCount(x,z){return z< -40?(x<12?5:4):z< -29?3:4;}

export function addSchoolDetails({scene,blocks,world,local,angle,cube,mesh,mat}){
 const front=-9.37,cx=-7.9;
 const anchor=(x,y,z)=>{let best=Infinity,id=0;blocks.forEach((b,i)=>{const p=local([b.home.x,b.home.z]),d=(p[0]-x)**2+(p[1]-z)**2+(b.home.y-y)**2;if(d<best){best=d;id=i;}});return id;};
 const group=(x,y,z,a)=>{let g=new THREE.Group(),w=world([x,z]);g.position.set(w[0],y,w[1]);g.rotation.y=-angle;g.userData.anchor=anchor(x,a??y,z);scene.add(g);return g;};
 const mark=(m,a)=>{m.userData.anchor=a;return m;};
 const detailMat=color=>mat(color);
 // Central glazed staircase, salmon gable and the two clocks.
 let tower=group(cx,0,front+1.4,8);
 cube(7.1,13.2,1.1,SCHOOL_COLORS.glass,0,8.5,.25,tower);
 for(let x=-3.45;x<=3.5;x+=1.15)cube(.1,13.2,.13,0x9ca999,x,8.5,.9,tower);
 for(let y=2;y<=15;y+=1.8)cube(7.2,.12,.14,0x9ba99b,0,y,.9,tower);
 for(const x of [-3.75,3.75])cube(.5,15.5,1.55,SCHOOL_COLORS.salmon,x,8.2,.4,tower);
 const gable=new THREE.Shape();gable.moveTo(-4.1,0);gable.lineTo(0,2.5);gable.lineTo(4.1,0);gable.closePath();
 mesh(new THREE.ExtrudeGeometry(gable,{depth:1.4,bevelEnabled:false}),detailMat(SCHOOL_COLORS.salmon),0,15.7,-.2,tower);
 for(const x of [-.45,.45])cube(.25,15.4,.45,0x996746,x,10,1.2,tower);
 for(const y of [8.6,12.3]){
  mesh(new THREE.CircleGeometry(.72,24),detailMat(0xe4cfaf),0,y,1.52,tower);
  mesh(new THREE.CircleGeometry(.58,24),detailMat(0xf6f1d9),0,y,1.54,tower);
  cube(.065,.4,.04,0x535a4c,0,y+.13,1.57,tower);let hand=cube(.31,.055,.04,0x535a4c,.11,y,1.57,tower);hand.rotation.z=-.45;
 }
 for(const x of [-1.9,1.9])mesh(new THREE.CircleGeometry(.44,20),detailMat(0xf2e7cf),x,16.45,1.24,tower);
 // The main wing's curved end bays and pale projecting horizontal bands.
 for(const x of [-33.5,17.7]){
  for(let f=0;f<4;f++){
   const g=group(x,0,front+.15,f*3.75+1.9);
   mesh(new THREE.CylinderGeometry(2.05,2.05,3.6,16,1,false,0,Math.PI),detailMat(SCHOOL_COLORS.glass),0,f*3.75+2.15,0,g);
   const band=mesh(new THREE.TorusGeometry(2.38,.23,6,24,Math.PI),detailMat(0xe5d0a9),0,f*3.75+3.95,0,g);band.rotation.x=Math.PI/2;
   for(const xx of [-1.9,1.9])cube(.28,3.6,.45,SCHOOL_COLORS.brick,xx,f*3.75+2.1,.45,g);
  }
 }
 // Arched pink entrance canopy and a short stair approach.
 const entry=group(cx,0,front+1.25,2);entry.name='school-entry';
 for(let i=0;i<4;i++)cube(12.5-i*.15,.24,4.6-i*.7,0xd7cab2,0,.12+i*.24,4.9-i*.35,entry);
 const arch=new THREE.Shape();arch.moveTo(-7,0);arch.quadraticCurveTo(0,2.45,7,0);arch.lineTo(7,.45);arch.quadraticCurveTo(0,2.95,-7,.45);arch.closePath();
 mesh(new THREE.ExtrudeGeometry(arch,{depth:4.6,bevelEnabled:false}),detailMat(SCHOOL_COLORS.salmon),0,4.6,1.4,entry);
 for(const xx of [-5.8,5.8]){let col=cube(.65,4.5,.65,SCHOOL_COLORS.salmon,xx,2.5,5.7,entry);col.rotation.z=xx<0?.15:-.15;}
 cube(11.6,.45,.4,0xeab18d,0,4.45,5.9,entry);
 cube(6.4,2.8,.3,0x43645d,0,1.9,.95,entry);
 for(const xx of [-2.2,0,2.2])cube(.1,2.8,.35,0xa58460,xx,1.9,1.1,entry);
 // Roof parapets: only the top block in each column receives a cap.
 blocks.forEach((b,i)=>{if(!b.isRoof)return;let cap=cube(b.size.x,.21,b.size.z,SCHOOL_COLORS.roof,b.home.x,b.home.y+b.size.y/2+.12,b.home.z);cap.rotation.y=-angle;mark(cap,i);});
 return {entry,tower};
}
