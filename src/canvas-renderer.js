// Software 3D fallback for browsers without WebGL. Scene and physics stay shared.
import * as THREE from './vendor/three.module.js';
export function configureGameCamera(camera,width,height){
 camera.aspect=width/height;
 camera.fov=Math.min(width<=560?76:90,Math.max(40,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(20))*1.35/camera.aspect))));
 camera.clearViewOffset();
 if(height<600){camera.fov=Math.max(65,camera.fov);camera.setViewOffset(width,height,0,Math.round(height*.10),width,height);}
 else if(width>560)camera.setViewOffset(width,height,0,Math.round(height*.09),width,height);
 camera.updateProjectionMatrix();
}
export class CanvasRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={};this.ratio=1;this.last=0;this.vector=new THREE.Vector3();this.matrix=new THREE.Matrix4();this.view=new THREE.Matrix4();}
 setPixelRatio(r){this.ratio=Math.min(r,1.3);}
 setSize(w,h){this.w=w;this.h=h;this.domElement.width=w*this.ratio;this.domElement.height=h*this.ratio;}
 render(scene,camera){
  if(performance.now()-this.last<32)return;this.last=performance.now();scene.updateMatrixWorld();camera.updateMatrixWorld();this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const x=this.ctx,r=this.ratio,w=this.w,h=this.h;x.setTransform(r,0,0,r,0,0);x.fillStyle='#'+scene.background.getHexString();x.fillRect(0,0,w,h);const faces=[];
  const add=(geom,mats,matrix,block=false,layer=null)=>{const pos=geom.attributes.position;if(!pos)return;const idx=geom.index?.array;const groups=geom.groups.length?geom.groups:[{start:0,count:idx?idx.length:pos.count,materialIndex:0}];
   for(const g of groups){const material=Array.isArray(mats)?mats[g.materialIndex]:mats;if(!material||material.visible===false)continue;
    if(block||geom.type==='BoxGeometry'){
     const indices=[...new Set(Array.from((idx||Array.from({length:pos.count},(_,i)=>i)).slice(g.start,g.start+g.count)))];if(indices.length!==4)continue;const order=[indices[0],indices[1],indices[3],indices[2]];const out=order.map(i=>this.project(pos,i,matrix,camera));if(out.some(p=>!p))continue;if(layer!==null)out.forEach(p=>p.d=100000-layer*100+p.d*.001);const cross=(out[1].x-out[0].x)*(out[2].y-out[0].y)-(out[1].y-out[0].y)*(out[2].x-out[0].x);if(cross>=0)continue;
     const shade=[.86,1,.99,.55,.93,.75][g.materialIndex||0];faces.push({p:out,z:out.reduce((a,p)=>a+p.d,0)/4,color:this.color(block&&material.map?new THREE.Color(0xc49973):material.color,shade),window:block&&![2,3].includes(g.materialIndex),opacity:material.opacity??1});
    }else{
     // Generic geometry, including terrain, foliage, shockwaves and meteors.
     for(let j=g.start;j<g.start+g.count;j+=3){const out=[0,1,2].map(k=>this.project(pos,idx?idx[j+k]:j+k,matrix,camera));if(out.some(p=>!p))continue;if(layer!==null)out.forEach(p=>p.d=100000-layer*100+p.d*.001);const cross=(out[1].x-out[0].x)*(out[2].y-out[0].y)-(out[1].y-out[0].y)*(out[2].x-out[0].x);if(cross>=0&&material.side!==THREE.DoubleSide)continue;let color=material.color,shade=.94;
      if(material.vertexColors&&geom.attributes.color){const c=geom.attributes.color,ids=[0,1,2].map(k=>idx?idx[j+k]:j+k);color=new THREE.Color(0,0,0);ids.forEach(i=>{color.r+=c.getX(i)/3;color.g+=c.getY(i)/3;color.b+=c.getZ(i)/3;});const normal=geom.attributes.normal;if(normal){const n=new THREE.Vector3().fromBufferAttribute(normal,ids[0]).transformDirection(matrix);shade=.62+.38*Math.max(0,n.dot(new THREE.Vector3(-.4,.8,.3).normalize()));}}
      faces.push({p:out,z:out.reduce((a,p)=>a+p.d,0)/3,color:this.color(color,shade),terrain:!!material.vertexColors,opacity:material.opacity??1});}
    }
   }
  };
  scene.traverse(m=>{let shown=m.visible;for(let p=m.parent;p;p=p.parent)shown=shown&&p.visible;if(!shown||!m.geometry)return;if(m.userData.sign){const p=[0,2,3,1].map(i=>this.project(m.geometry.attributes.position,i,m.matrixWorld,camera));if(p.every(Boolean))faces.push({p,z:p.reduce((s,q)=>s+q.d,0)/4,color:'#f4efe3',image:m.material.map.image});return;}if(m.isInstancedMesh){for(let i=0;i<m.count;i++){m.getMatrixAt(i,this.matrix);this.matrix.premultiply(m.matrixWorld);add(m.geometry,m.material,this.matrix,true);}}else if(m.isMesh){if(m.geometry.parameters?.width>500)return;add(m.geometry,m.material,m.matrixWorld,false,m.userData.surfaceLayer??null);}else if(m.isLine){const p=m.geometry.attributes.position;for(let i=0;i<p.count-1;i+=m.isLineSegments?2:1){const a=this.project(p,i,m.matrixWorld,camera),b=this.project(p,i+1,m.matrixWorld,camera);if(a&&b)faces.push({p:[a,b],z:(a.d+b.d)/2,color:'#'+m.material.color.getHexString(),line:true});}}});
  faces.sort((a,b)=>b.z-a.z);for(const f of faces){x.globalAlpha=f.opacity;x.beginPath();f.p.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));if(f.line){x.strokeStyle=f.color;x.lineWidth=1;x.stroke();continue;}x.closePath();x.fillStyle=f.color;x.fill();if(f.terrain){x.strokeStyle=f.color;x.lineWidth=.55;x.stroke();}if(f.image){const p=f.p,iw=f.image.width,ih=f.image.height;x.save();x.transform((p[3].x-p[0].x)/iw,(p[3].y-p[0].y)/iw,(p[1].x-p[0].x)/ih,(p[1].y-p[0].y)/ih,p[0].x,p[0].y);x.drawImage(f.image,0,0);x.restore();}if(f.window){x.strokeStyle='#b4aa91';x.lineWidth=.45;x.stroke();const p=f.p;const q=(u,v)=>({x:(p[0].x+(p[3].x-p[0].x)*u)*(1-v)+(p[1].x+(p[2].x-p[1].x)*u)*v,y:(p[0].y+(p[3].y-p[0].y)*u)*(1-v)+(p[1].y+(p[2].y-p[1].y)*u)*v});const panel=[q(.07,.59),q(.07,.96),q(.93,.96),q(.93,.59)];x.beginPath();panel.forEach((v,i)=>i?x.lineTo(v.x,v.y):x.moveTo(v.x,v.y));x.closePath();x.fillStyle='#c49973';x.fill();const windowPoints=[q(.1,.11),q(.1,.53),q(.9,.53),q(.9,.11)];x.beginPath();windowPoints.forEach((v,i)=>i?x.lineTo(v.x,v.y):x.moveTo(v.x,v.y));x.closePath();x.fillStyle='#6d8c95';x.fill();x.strokeStyle='#3e535e';x.lineWidth=.8;x.stroke();for(const t of [.34,.66]){x.beginPath();x.moveTo(windowPoints[0].x+(windowPoints[1].x-windowPoints[0].x)*t,windowPoints[0].y+(windowPoints[1].y-windowPoints[0].y)*t);x.lineTo(windowPoints[3].x+(windowPoints[2].x-windowPoints[3].x)*t,windowPoints[3].y+(windowPoints[2].y-windowPoints[3].y)*t);x.stroke();}}}x.globalAlpha=1;
 }
 project(pos,i,matrix,camera){const v=this.vector.fromBufferAttribute(pos,i).applyMatrix4(matrix);const d=-v.clone().applyMatrix4(camera.matrixWorldInverse).z;v.applyMatrix4(this.view);if(v.z>1||v.z< -1||!Number.isFinite(v.x))return null;return{x:(v.x+1)*this.w/2,y:(1-v.y)*this.h/2,d};}
 color(c,s){if(!c)return'#fff';const v=c.clone();v.r*=s;v.g*=s;v.b*=s;return'#'+v.getHexString();}
}
