import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planPitch } from '../src/sports-field.js';
const source=JSON.parse(readFileSync(new URL('../src/campus.json',import.meta.url),'utf8'));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const f=planPitch(source.pitches[0]);
close(dot(f.u,f.v),0);close(dot(f.u,f.u),1);close(dot(f.v,f.v),1);
const start=f.at(0,-f.halfWidth),end=f.at(0,f.halfWidth);
close((start[0]+end[0])/2,f.center[0]);close((start[1]+end[1])/2,f.center[1]);
for(let i=0;i<96;i++){
 const p=f.at(Math.cos(i*Math.PI/48)*f.radius,Math.sin(i*Math.PI/48)*f.radius);
 close(Math.hypot(p[0]-f.center[0],p[1]-f.center[1]),f.radius);
}
for(const g of f.goals){
 const toCenter=f.center.map((v,i)=>v-g.center[i]);assert.ok(dot(g.inward,toCenter)>0,'골대가 운동장 바깥을 향합니다.');
 close(dot(g.inward,f.v),0);
 // A THREE Y rotation maps the frame's local +Z to its outward vector.
 close(Math.sin(g.yaw),g.outward[0]);close(Math.cos(g.yaw),g.outward[1]);
 close(Math.abs(dot(g.center.map((v,i)=>v-f.center[i]),f.u)),f.halfLength);
}
// A repeated closing vertex must never move the center or distort the circle.
const open=source.pitches[0].slice(0,-1),again=planPitch(open);
close(again.center[0],f.center[0]);close(again.center[1],f.center[1]);
console.log('통과: 축구장 직교축·중앙선·센터서클 96점·양쪽 골대 방향·중복 끝점');
