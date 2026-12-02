# 비룡중 플레이그라운드

안성시 남파로 116 비룡중학교의 사진과 항공영상을 대조해 만든 3D 플레이그라운드입니다. 매현초 플레이그라운드의 게임 엔진을 복사한 **별도 저장소**이며 학교의 외관·배치·지도·저장 키를 새로 구성했습니다.

[게임 실행](https://muiii.github.io/biryong-playground/) · [외관과 치수의 근거](docs/MODEL_ACCURACY.md) · [모델 평면도](docs/footprint-comparison.svg)

본관의 4층 벽돌 외벽, 짙은 청록색 창틀, 층간 띠, 돌출 처마, 초록 현관, 유리 계단실, 교훈석을 구현했습니다. 북동쪽 청솔관은 설계자가 공개한 첫 번째 준공사진을 참고해 필로티 주차장·띠창·노란 패널·파란 지붕 테두리를 표현했습니다. 운동장과 남쪽 농구장은 항공사진 위치를 참고하고, 운동장 재료는 2024년 인조잔디 공고와 2025년 교육청 검사자료를 반영했습니다.

실측 또는 BIM 모델은 아닙니다. 원본 사진마다 촬영일이 다르고, 항공영상에서 보이는 지붕 윤곽에는 높이로 인한 위치 오차가 있습니다. 창문 개수·세부 치수·가려진 면·시설의 현재 색상 일부는 추정입니다. 건물의 구체적인 확인·추정 범위는 정확도 문서에 나눠 적었습니다.

## 플레이

클릭·터치로 건물과 땅에 도구를 사용합니다. 드래그로 회전하고 휠·두 손가락으로 확대합니다. 숫자 1~6으로 도구를 고르고 Ctrl/⌘ Z로 되돌립니다. R은 전체 복구, N은 낮·밤 전환입니다. 운동장과 교정도 반복 타격해 최대 15m까지 파낼 수 있습니다. 땅 파기·골대 지면 추종·건물 붕괴·점수·복구는 같은 장면과 기록을 공유합니다.

최고 기록은 `biryong-best-v1`로 현재 브라우저에 저장되며 매현초 버전의 기록과 섞이지 않습니다. WebGL이 없으면 Canvas 호환 렌더링을 사용합니다. 계정·서버·분석 추적·외부 API 키가 필요하지 않습니다.

## 실행과 수정

루트 `index.html`에 3D 엔진, 스타일, 게임 코드, 학교 데이터를 포함했습니다. 서버에서 이 파일 하나로 실행할 수 있습니다. 전체 소스는 `src/`에 있습니다.

```bash
python3 -m http.server 8080
# http://localhost:8080 접속
```

수정 후 배포 파일을 다시 만들고 검사합니다. Python 3와 Node.js만 필요합니다.

```bash
python3 scripts/build.py
node scripts/check.mjs
python3 scripts/audit_geometry.py
```

- `src/school-look.js`: 비룡중 본관·현관·청솔관 외관
- `src/campus.json`: 위치·윤곽·사진 출처·확인/추정 범위
- `src/game.js`: 장면·도구·물리·입력
- `src/sports-field.js`: 운동장·라인·골대 정렬
- `src/terrain.js`: 지면·굴착·복원
- `src/canvas-renderer.js`: WebGL 미지원 브라우저용 렌더링
- `scripts/check-scene.mjs`: 실제 장면의 간판·골대·모바일 시야·필로티·6개 도구·굴착·복구 검사

GitHub Pages는 `main`의 `/(root)`를 배포합니다. 자동 검사는 변경사항을 올릴 때 실행합니다. 이 저장소를 다른 학교로 재사용할 경우 `campus.json`과 외관 모델을 교체하고 기존 학교의 자료를 그대로 이름만 바꿔 사용하지 마세요.

## 출처와 권리

외관 참고 사진과 항공영상은 배포 파일에 포함하지 않습니다. 관찰한 특징을 절차적 도형으로 새로 구현했습니다.

- [비룡중학교 공식 홈페이지](https://biryong-m.goean.kr/biryong-m/main.do): 본관·현관·교훈석
- [Neoalpha의 2016년 비룡중학교 사진](https://commons.wikimedia.org/wiki/File:Biryong_Middle_School.jpg): CC0
- [Grid-A 체육관 설계와 준공 기록](https://jybahk.wordpress.com/2018/03/24/2016-%eb%b9%84%eb%a3%a1%ec%a4%91%ed%95%99%ea%b5%90-%eb%8b%a4%eb%aa%a9%ec%a0%81%ec%b2%b4%ec%9c%a1%ea%b4%80-%ec%a6%9d%ec%b6%95%ec%84%a4%ea%b3%84/): 첫 번째 실제 준공사진 참고, 색상 수정된 두 번째 사진 제외
- [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer): 배치 대조, 사진 촬영일 미확인
- 지도 원본 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. 원본 way 468783698은 `source_geometry.original_osm_parcel`에 보존했습니다. 해당 윤곽은 실제 건물이 아니라 학교 구역에 가까워 건물로 압출하지 않았습니다.
- 기반 게임: [매현초 플레이그라운드](https://github.com/muiii/maehyun-playground), MIT
- 아이디어의 영감: [Hong-Iron의 SMASH 대학교](https://github.com/Hong-Iron/hong-iron.github.io). 원작의 코드·그림·화면 디자인은 사용하지 않았습니다.
- three.js r170, MIT. `src/vendor/LICENSE-three.txt` 참고.
- 새 게임 코드: MIT. 지도 데이터와 외부 참고 사진의 권리는 별도입니다.
