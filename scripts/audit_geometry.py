#!/usr/bin/env python3
"""Compare interpreted outlines against the game's actual 2.5m voxel grid."""
import json,math
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
c=json.loads((ROOT/'src/campus.json').read_text());angle=c['model']['angle'];co=math.cos(angle);si=math.sin(angle);cell=c['model']['cell']
def local(p):x,z=p;return [x*co+z*si,-x*si+z*co]
def world(p):x,z=p;return [x*co-z*si,x*si+z*co]
def inside(x,z,p):
 hit=False
 for a,b in zip(p,p[1:]+p[:1]):
  if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]:hit=not hit
 return hit
records=[];rects=[]
for building in c['buildings']:
 p=[local(v) for v in building['polygon']];xs=[v[0] for v in p];zs=[v[1] for v in p];count=0;x=min(xs)+cell/2
 while x<max(xs):
  z=min(zs)+cell/2
  while z<max(zs):
   if inside(x,z,p):
    count+=1;pts=[world([x+a*cell/2,z+b*cell/2]) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]];rects.append(pts)
   z+=cell
  x+=cell
 area=abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2
 records.append({'name':building['name'],'interpreted_area_m2':round(area,2),'grid_area_m2':count*cell*cell,'area_difference_percent':round((count*cell*cell-area)/area*100,2),'cell_m':cell,'note':'사진에서 판독한 윤곽과 게임 격자의 비교이며 실제 건물 실측 오차가 아님'})
(ROOT/'docs/geometry-audit.json').write_text(json.dumps({'school':c['name'],'checked':'2026-12-02','buildings':records},ensure_ascii=False,indent=2)+'\n')
def pts(p):return ' '.join(f'{400+x*4:.2f},{360+z*4:.2f}' for x,z in p)
svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 760"><rect width="900" height="760" fill="#f4f7f3"/><g font-family="sans-serif" fill="#243b43"><text x="35" y="40" font-size="24">비룡중학교 외관 대조 평면</text><text x="35" y="68" font-size="13">항공사진 판독 윤곽(주황)과 2.5m 게임 격자(청록) · 실측 도면 아님</text></g>']
svg.append(f'<polygon points="{pts(c["boundary"])}" fill="#dce6d2"/>')
for p in c['pitches']:svg.append(f'<polygon points="{pts(p)}" fill="#73a46e"/>')
for p in rects:svg.append(f'<polygon points="{pts(p)}" fill="#3b7c83" fill-opacity=".35" stroke="#3b7c83" stroke-width=".3"/>')
for b in c['buildings']:svg.append(f'<polygon points="{pts(b["polygon"])}" fill="none" stroke="#cf7745" stroke-width="2"/>')
svg.append('<g font-family="sans-serif" fill="#243b43"><text x="230" y="360" font-size="16">교사동</text><text x="500" y="175" font-size="16">청솔관</text><text x="510" y="400" font-size="16">운동장</text><text x="750" y="110" font-size="20">N ↑</text><text x="35" y="725" font-size="13">원 지도의 큰 다각형을 건물로 압출하지 않고 교사동과 체육관을 별도 모델링했습니다.</text></g></svg>')
(ROOT/'docs/footprint-comparison.svg').write_text(''.join(svg));print(json.dumps(records,ensure_ascii=False))
