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
 let halfLength=(high[0]-low[0])*.43,halfWidth=(high[1]-low[1])*.39;
 for(let i=0;i<40;i++){if([[-1,-1],[-1,1],[1,-1],[1,1]].every(([a,b])=>inside(at(a*halfLength,b*halfWidth))))break;halfLength*=.98;halfWidth*=.98;}
 const radius=Math.min(7.1,halfWidth*.44),goalWidth=Math.min(6,halfWidth*.45),goalHeight=2.5,goalDepth=2.6;
 const goals=[-1,1].map(sign=>({center:at(sign*halfLength,0),outward:u.map(x=>x*sign),inward:u.map(x=>-x*sign),yaw:Math.atan2(sign*u[0],sign*u[1])}));
 return{center,u,v,halfLength,halfWidth,radius,goalWidth,goalHeight,goalDepth,goals,at};
}

export function addSoccerPitch({scene,polygon,mesh,cube,mat,line}){
 const f=planPitch(polygon),paint=0xf7f1db,groundY=.23;
 const path=ps=>line(ps.map(p=>[p[0],groundY,p[1]]),paint);
 const localPath=ps=>path(ps.map(([x,z])=>f.at(x,z)));
 localPath([[-f.halfLength,-f.halfWidth],[f.halfLength,-f.halfWidth],[f.halfLength,f.halfWidth],[-f.halfLength,f.halfWidth],[-f.halfLength,-f.halfWidth]]);
 localPath([[0,-f.halfWidth],[0,f.halfWidth]]);
 const circle=[];for(let i=0;i<=96;i++){const t=i/96*Math.PI*2;circle.push(f.at(Math.cos(t)*f.radius,Math.sin(t)*f.radius));}path(circle);
 const dot=mesh(new THREE.CircleGeometry(.22,16),mat(paint),f.center[0],groundY+.01,f.center[1]);dot.rotation.x=-Math.PI/2;
 for(const sign of [-1,1]){
  const end=sign*f.halfLength,depth=Math.min(10,f.halfLength*.27),w=Math.min(10.3,f.halfWidth*.68);
  localPath([[end,-w],[end-sign*depth,-w],[end-sign*depth,w],[end,w]]);
  const inner=4.2,iw=f.goalWidth*.85;localPath([[end,-iw],[end-sign*inner,-iw],[end-sign*inner,iw],[end,iw]]);
 }
 for(const goal of f.goals){
  const g=new THREE.Group();g.position.set(goal.center[0],.28,goal.center[1]);g.rotation.y=goal.yaw;scene.add(g);
  const w=f.goalWidth/2,h=f.goalHeight,d=f.goalDepth,tube=.16;
  // Mouth lies on the goal line; positive local Z is always behind the goal.
  cube(tube,h,tube,paint,-w,h/2,0,g);cube(tube,h,tube,paint,w,h/2,0,g);cube(w*2+tube,tube,tube,paint,0,h,0,g);
  cube(tube,h*.72,tube,paint,-w,h*.36,d,g);cube(tube,h*.72,tube,paint,w,h*.36,d,g);cube(w*2,tube,tube,paint,0,h*.72,d,g);
  for(const x of [-w,w]){cube(tube,tube,d,paint,x,.06,d/2,g);const rail=cube(tube,Math.hypot(d,h*.28),tube,paint,x,h*.86,d/2,g);rail.rotation.x=Math.atan2(d,h*.28);}
  const segments=[];
  for(let x=-w;x<=w+.01;x+=.5)segments.push(x,0,d,x,h*.72,d);
  for(let y=0;y<=h*.72+.01;y+=.45)segments.push(-w,y,d,w,y,d);
  for(const x of [-w,w])for(let y=0;y<=h*.72+.01;y+=.45)segments.push(x,y,0,x,y,d);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));g.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:paint,transparent:true,opacity:.6})));
 }
 return f;
}
