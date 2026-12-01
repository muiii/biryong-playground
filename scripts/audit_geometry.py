#!/usr/bin/env python3
"""Compare map polygons with the gameplay voxel footprint, not with a survey."""
import json, math
from pathlib import Path
R=Path(__file__).resolve().parent.parent
j=json.loads((R/'src/campus.json').read_text())
a=math.atan2(9.98,20.16);c=math.cos(a);s=math.sin(a)
p=j['buildings'][0]['polygon'];poly=[(x*c+z*s,-x*s+z*c) for x,z in p]
def inside(x,z):
    hit=False
    for v,w in zip(poly,poly[1:]+poly[:1]):
        if (v[1]>z)!=(w[1]>z) and x<(w[0]-v[0])*(z-v[1])/(w[1]-v[1])+v[0]:hit=not hit
    return hit
cell=2.5;cells=[];x=min(v[0] for v in poly)+cell/2
while x<max(v[0] for v in poly):
    z=min(v[1] for v in poly)+cell/2
    while z<max(v[1] for v in poly):
        if inside(x,z):cells.append((x,z))
        z+=cell
    x+=cell
area=abs(sum(v[0]*w[1]-w[0]*v[1] for v,w in zip(p,p[1:]+p[:1])))/2
n=sum(5 if z<-40 and x<12 else 4 if z<-40 else 3 if z<-29 else 4 for x,z in cells)
metrics={'mapPolygonAreaApproxM2':round(area,2),'gridFootprintAreaM2':len(cells)*cell**2,'gridColumns':len(cells),'blocks':n,'areaDifferencePct':round((len(cells)*cell**2/area-1)*100,2),'note':'Area difference is not a shape similarity score. Decorative towers/canopies and gaps are excluded.'}
(R/'docs/geometry-audit.json').write_text(json.dumps(metrics,ensure_ascii=False,indent=2)+'\n')
def points(ps):return ' '.join(f'{x:.2f},{z:.2f}' for x,z in ps)
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600">','<rect width="1000" height="600" fill="#f4f7f2"/>','<g font-family="sans-serif" fill="#23463d"><text x="42" y="49" font-size="25" font-weight="700">매현초 지도 윤곽과 게임 모델 비교</text><text x="42" y="80" font-size="14">지도 좌표 기반 평면 비교 · 실제 건축물의 실측 정확도를 뜻하지 않습니다.</text></g>']
for offset,title,grid in [(100,'공개 지도 윤곽',False),(575,'게임 블록과 원래 건물 윤곽',True)]:
    svg.append(f'<text x="{offset}" y="132" font-family="sans-serif" font-size="19" fill="#23463d" font-weight="700">{title}</text>')
    svg.append(f'<g transform="translate({offset+165},335) scale(2.05)">')
    svg.append(f'<polygon points="{points(j["boundary"])}" fill="#d9e5ce" stroke="#8caa8d" stroke-width=".7"/>')
    for pitch in j['pitches']:svg.append(f'<polygon points="{points(pitch)}" fill="#dfcba4"/>')
    if grid:
        for x,z in cells:
            verts=[(x-cell/2,z-cell/2),(x+cell/2,z-cell/2),(x+cell/2,z+cell/2),(x-cell/2,z+cell/2)]
            verts=[(xx*c-zz*s,xx*s+zz*c) for xx,zz in verts]
            svg.append(f'<polygon points="{points(verts)}" fill="#cb8057" stroke="#f2d7bf" stroke-width=".15"/>')
    else:svg.append(f'<polygon points="{points(p)}" fill="#cb8057"/>')
    svg.append(f'<polygon points="{points(p)}" fill="none" stroke="#224f4c" stroke-width=".9"/>')
    svg.append('</g>')
svg.extend(['<g font-family="sans-serif" fill="#3d5e51" font-size="14"><text x="42" y="539">構造ブロック / 구조 블록: 351개 열 · 1,506개 블록 · 격자 2.5m</text><text x="42" y="565">경계·운동장·건물 데이터 © OpenStreetMap contributors, ODbL 1.0 · 시계탑·현관 장식 제외</text></g></svg>'])
(R/'docs/footprint-comparison.svg').write_text('\n'.join(svg).replace('構造ブロック / ',''))
print(json.dumps(metrics,ensure_ascii=False))
