import * as THREE from './vendor/three.module.js';

// Fit a rectangular playing field inside the mapped (possibly trapezoidal) yard.
// All measurements use the same orthogonal ground-plane coordinate system.
export function planPitch(polygon){
 const p=polygon.filter((v,i)=>!i||Math.hypot(v[0]-polygon[i-1][0],v[1]-polygon[i-1][1])>1e-6).map(v=>[...v]);
 if(p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<1e-6)p.pop();
 if(p.length<3)throw new Error('운동장 좌표가 부족합니다.');
 const edges=p.map((a,i)=>{const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz);return{v:[dx/n,dz/n],n};});
 const long=edges.reduce((a,b)=>a.n>b.n?a:b);
 let sum=[0,0];for(const e of edges){const d=e.v[0]*long.v[0]+e.v[1]*long.v[1];if(Math.abs(d)>.8){sum[0]+=e.v[0]*Math.sign(d)*e.n;sum[1]+=e.v[1]*Math.sign(d)*e.n;}}
 let len=Math.hypot(...sum),u=sum.map(v=>v/len),v=[-u[1],u[0]];
 const coords=p.map(q=>[q[0]*u[0]+q[1]*u[1],q[0]*v[0]+q[1]*v[1]]);
 const low=[Math.min(...coords.map(q=>q[0])),Math.min(...coords.map(q=>q[1]))],high=[Math.max(...coords.map(q=>q[0])),Math.max(...coords.map(q=>q[1]))];
 const mid=low.map((a,i)=>(a+high[i])/2),center=[u[0]*mid[0]+v[0]*mid[1],u[1]*mid[0]+v[1]*mid[1]];
 const at=(a,b)=>[center[0]+u[0]*a+v[0]*b,center[1]+u[1]*a+v[1]*b];
 const inside=q=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
 const margin=3;
 let halfLength=(high[0]-low[0])*.43,halfWidth=(high[1]-low[1])*.39;
 for(let i=0;i<40;i++){if([[-1,-1],[-1,1],[1,-1],[1,1]].every(([a,b])=>inside(at(a*(halfLength+margin),b*(halfWidth+margin)))))break;halfLength*=.98;halfWidth*=.98;}
 const radius=Math.min(7.1,halfWidth*.44),goalWidth=Math.min(6,halfWidth*.45),goalHeight=2.5,goalDepth=2.6;
 const goals=[-1,1].map(sign=>({center:at(sign*halfLength,0),outward:u.map(x=>x*sign),inward:u.map(x=>-x*sign),yaw:Math.atan2(sign*u[0],sign*u[1])}));
 const surfaceCorners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>at(x*(halfLength+margin),z*(halfWidth+margin)));
 return{center,u,v,halfLength,halfWidth,margin,surfaceCorners,radius,goalWidth,goalHeight,goalDepth,goals,at};
}

export function addSoccerPitch({scene,polygon,mesh,cube,mat,line,terrain,turf=0xc9a16b}){
 const f=planPitch(polygon),paint=0xffffff,groundY=.46;
 const fieldGroup=new THREE.Group();fieldGroup.name='football-field';fieldGroup.position.set(f.center[0],0,f.center[1]);fieldGroup.rotation.y=Math.atan2(-f.u[1],f.u[0]);scene.add(fieldGroup);
 const surface=mesh(new THREE.PlaneGeometry(2*(f.halfLength+f.margin),2*(f.halfWidth+f.margin)),new THREE.MeshBasicMaterial({color:turf,side:THREE.DoubleSide}),0,.4,0,fieldGroup);surface.rotation.x=-Math.PI/2;surface.name='pitch-surface';surface.userData.pitchPart='surface';surface.userData.surfaceLayer=2;
 const paintMaterial=new THREE.MeshBasicMaterial({color:paint,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const path=input=>{
  const ps=[input[0]];for(let i=1;i<input.length;i++){const a=input[i-1],b=input[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.8));for(let k=1;k<=n;k++)ps.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const positions=[],indices=[],half=.19;
  for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1e-6)continue;const nx=-dz/len*half,nz=dx/len*half,k=positions.length/3;positions.push(a[0]+nx,groundY,a[1]+nz,a[0]-nx,groundY,a[1]-nz,b[0]+nx,groundY,b[1]+nz,b[0]-nx,groundY,b[1]-nz);indices.push(k,k+2,k+1,k+2,k+3,k+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const m=mesh(geo,paintMaterial,0,0,0,fieldGroup);m.name='pitch-markings';m.userData.pitchPart='markings';m.userData.surfaceLayer=3;return m;
 };
 const localPath=ps=>path(ps);
 localPath([[-f.halfLength,-f.halfWidth],[f.halfLength,-f.halfWidth],[f.halfLength,f.halfWidth],[-f.halfLength,f.halfWidth],[-f.halfLength,-f.halfWidth]]);
 localPath([[0,-f.halfWidth],[0,f.halfWidth]]);
 const circle=[];for(let i=0;i<=96;i++){const t=i/96*Math.PI*2;circle.push([Math.cos(t)*f.radius,Math.sin(t)*f.radius]);}path(circle);
 const dot=mesh(new THREE.CircleGeometry(.22,16),paintMaterial,0,groundY+.01,0,fieldGroup);dot.rotation.x=-Math.PI/2;dot.userData.surfaceLayer=3;
 for(const sign of [-1,1]){
  const end=sign*f.halfLength,depth=Math.min(10,f.halfLength*.27),w=Math.min(10.3,f.halfWidth*.68);
  localPath([[end,-w],[end-sign*depth,-w],[end-sign*depth,w],[end,w]]);
  const inner=4.2,iw=f.goalWidth*.85;localPath([[end,-iw],[end-sign*inner,-iw],[end-sign*inner,iw],[end,iw]]);
 }
 for(const sign of [-1,1]){
  // The goal uses the pitch group's coordinates directly: no separate yaw.
  const g=new THREE.Group();g.position.set(sign*f.halfLength,groundY,0);g.name='football-goal';g.userData.pitchPart='goal';g.userData.sign=sign;fieldGroup.add(g);
  const w=f.goalWidth/2,h=f.goalHeight,d=f.goalDepth,back=sign*d;
  const frameMaterial=new THREE.MeshBasicMaterial({color:paint});
  const beam=(a,b,name)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);const bar=mesh(new THREE.CylinderGeometry(.12,.12,delta.length(),8),frameMaterial,mid.x,mid.y,mid.z,g);bar.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());bar.name=name||'goal-frame';return bar;};
  beam([0,0,-w],[0,h,-w],'goal-front-post-left');beam([0,0,w],[0,h,w],'goal-front-post-right');beam([0,h,-w],[0,h,w],'goal-crossbar');
  beam([back,0,-w],[back,h*.72,-w]);beam([back,0,w],[back,h*.72,w]);beam([back,h*.72,-w],[back,h*.72,w]);
  for(const z of [-w,w]){beam([0,0,z],[back,0,z]);beam([0,h,z],[back,h*.72,z]);}
  const segments=[];
  for(let z=-w;z<=w+.01;z+=.5)segments.push(back,0,z,back,h*.72,z);
  for(let y=0;y<=h*.72+.01;y+=.45)segments.push(back,y,-w,back,y,w);
  for(const z of [-w,w])for(let y=0;y<=h*.72+.01;y+=.45)segments.push(0,y,z,back,y,z);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));g.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:paint,transparent:true,opacity:.8})));
 }
 if(terrain){
  terrain.bindSurface(surface,f.surfaceCorners,turf,.4);
  fieldGroup.traverse(m=>{if(m.isMesh&&(m.name==='pitch-markings'||m===dot))terrain.bindPaint(m);});
  fieldGroup.children.filter(m=>m.name==='football-goal').forEach(g=>{const end=g.userData.sign*f.halfLength;terrain.bindProp(g,[f.at(end,-f.goalWidth/2),f.at(end,f.goalWidth/2)]);});
  terrain.refresh();
 }
 f.fieldGroup=fieldGroup;
 return f;
}
