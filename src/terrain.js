import * as THREE from './vendor/three.module.js';

// A shared height lattice: every visible ground surface samples the same soil.
// Heights are saved with the game history; no browser storage or server is needed.
export class DiggableTerrain {
 constructor(boundary,{step=2.5,maxDepth=15}={}){
  this.boundary=boundary;this.step=step;this.maxDepth=maxDepth;
  this.x0=Math.floor(Math.min(...boundary.map(p=>p[0]))/step)*step;
  this.z0=Math.floor(Math.min(...boundary.map(p=>p[1]))/step)*step;
  this.nx=Math.ceil((Math.max(...boundary.map(p=>p[0]))-this.x0)/step)+1;
  this.nz=Math.ceil((Math.max(...boundary.map(p=>p[1]))-this.z0)/step)+1;
  this.heights=new Float32Array(this.nx*this.nz);this.bindings=[];this.props=[];
 }
 contains(x,z){let c=false;const p=this.boundary;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
 height(x,z){
  const fx=(x-this.x0)/this.step,fz=(z-this.z0)/this.step,i=Math.floor(fx),j=Math.floor(fz);
  if(i<0||j<0||i>=this.nx-1||j>=this.nz-1)return 0;
  const u=fx-i,v=fz-j,k=j*this.nx+i,h=this.heights;
  // The exact two triangles used by geometry(), rather than bilinear smoothing.
  return u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[k+this.nx]*v:h[k+1]*(1-v)+h[k+this.nx]*(1-u)+h[k+this.nx+1]*(u+v-1);
 }
 snapshot(){return this.heights.slice();}
 restore(saved){if(saved?.length===this.heights.length)this.heights.set(saved);else this.heights.fill(0);this.refresh();}
 get volume(){return Math.max(0,-this.heights.reduce((s,h)=>s+h,0)*this.step*this.step);}
 dig(point,tool){
  if(!this.contains(point.x,point.z))return 0;
  const radius=[7,14,4.5,26,22,19][tool],depth=[2.5,4.5,5.5,8,3.5,4][tool];let removed=0;
  for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){
   const x=this.x0+i*this.step,z=this.z0+j*this.step,d=Math.hypot(x-point.x,z-point.z);
   if(d>=radius||!this.contains(x,z))continue;
   // Retain a narrow structural rim around the floating campus boundary.
   const rim=this.boundary.some((a,k)=>{const b=this.boundary[(k+1)%this.boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],n=dx*dx+dz*dz;if(n<1e-8)return false;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/n));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<3;});
   if(rim)continue;
   const k=j*this.nx+i,old=this.heights[k],falloff=Math.pow(1-(d/radius)**2,1.2);
   this.heights[k]=Math.max(-this.maxDepth,old-depth*falloff);removed+=old-this.heights[k];
  }
  if(removed>0)this.refresh();return removed*this.step*this.step;
 }
 // Clip the lattice triangles to the original outline. Pitch and yard therefore
 // share triangle edges even after deep digging, without gaps or floating sand.
 geometry(polygon){
  const p=polygon.map(v=>new THREE.Vector2(...v));if(p[0].equals(p.at(-1)))p.pop();
  const faces=THREE.ShapeUtils.triangulateShape(p,[]),positions=[];
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const clip=(subject,tri)=>{
   const sign=Math.sign(cross(...tri));let out=subject;
   for(let e=0;e<3;e++){
    const a=tri[e],b=tri[(e+1)%3],input=out;out=[];
    for(let q=0;q<input.length;q++){
     const s=input[q],t=input[(q+1)%input.length],ds=sign*cross(a,b,s),dt=sign*cross(a,b,t);
     if(ds>=-1e-7)out.push(s);
     if((ds>=0)!==(dt>=0)){const r=ds/(ds-dt);out.push([s[0]+(t[0]-s[0])*r,s[1]+(t[1]-s[1])*r]);}
    }
   }return out;
  };
  for(let j=0;j<this.nz-1;j++)for(let i=0;i<this.nx-1;i++){
   const x=this.x0+i*this.step,z=this.z0+j*this.step,s=this.step;
   for(const cell of [[[x,z],[x,z+s],[x+s,z]],[[x+s,z],[x,z+s],[x+s,z+s]]])for(const face of faces){
    const cut=clip(cell,face.map(k=>[p[k].x,p[k].y]));
    for(let k=1;k<cut.length-1;k++){
     if(Math.abs(cross(cut[0],cut[k],cut[k+1]))<1e-8)continue;
     const triangle=[cut[0],cut[k],cut[k+1]];if(cross(...triangle)>0)triangle.reverse();
     triangle.forEach(v=>positions.push(v[0],0,v[1]));
    }
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return g;
 }
 skirtGeometry(){
  const positions=[];
  for(let i=1;i<this.boundary.length;i++){
   const a=this.boundary[i-1],b=this.boundary[i];
   positions.push(a[0],.12,a[1],b[0],.12,b[1],a[0],-17,a[1],b[0],.12,b[1],b[0],-17,b[1],a[0],-17,a[1]);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;
 }
 bindSurface(object,polygon,color,baseY){
  const parameters=object.geometry.parameters;object.geometry.dispose();object.geometry=this.geometry(polygon);object.geometry.parameters=parameters;
  object.updateWorldMatrix(true,false);const inv=object.matrixWorld.clone().invert(),pos=object.geometry.attributes.position,points=[];
  for(let i=0;i<pos.count;i++)points.push([pos.getX(i),pos.getZ(i),baseY]);
  // Keep layered ground distinguishable in mobile depth buffers when zoomed out.
  Object.assign(object.material,{polygonOffset:true,polygonOffsetFactor:-baseY*5,polygonOffsetUnits:-baseY*40});
  object.material.vertexColors=true;object.material.color.set(0xffffff);object.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.count*3),3));
  object.userData.surfaceLayer=baseY>.2?2:1;object.userData.diggable=true;object.userData.terrainSurface=true;
  this.bindings.push({object,points,inv,color:new THREE.Color(color)});this.refresh();
 }
 bindPaint(object){
  Object.assign(object.material,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-24});
  object.updateWorldMatrix(true,false);const pos=object.geometry.attributes.position,points=[],v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);points.push([v.x,v.z,v.y]);}
  object.userData.surfaceLayer=3;
  this.bindings.push({object,points,inv:object.matrixWorld.clone().invert(),paint:true,indices:object.geometry.index?Array.from(object.geometry.index.array):Array.from({length:pos.count},(_,i)=>i)});
 }
 bindProp(object,supports){this.props.push({object,supports,y:object.position.y});}
 refresh(){
  const soil=new THREE.Color(0x765139),v=new THREE.Vector3();
  for(const b of this.bindings){
   const g=b.object.geometry,pos=g.attributes.position,colors=g.attributes.color;
   b.points.forEach(([x,z,y],i)=>{
    const h=this.height(x,z);v.set(x,y+h,z).applyMatrix4(b.inv);pos.setXYZ(i,v.x,v.y,v.z);
    if(b.color){const c=b.color.clone().lerp(soil,Math.min(1,-h/1.4));colors.setXYZ(i,c.r,c.g,c.b);}
   });
   if(b.paint){const indices=[];for(let i=0;i<b.indices.length;i+=3){const ids=b.indices.slice(i,i+3);if(ids.every(k=>this.height(b.points[k][0],b.points[k][1])>-.45))indices.push(...ids);}g.setIndex(indices);}
   pos.needsUpdate=true;if(colors)colors.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  }
  for(const b of this.props){const h=Math.min(...b.supports.map(p=>this.height(...p)));b.object.position.y=b.y+h;b.object.visible=h>-6;}
 }
}
