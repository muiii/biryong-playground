# 매현초 플레이그라운드

수원 매현초등학교의 **공식 홈페이지 정면 사진과 공개 지도 윤곽**을 참고한 플레이그라운드입니다. 실측 모델은 아닙니다.

정면 사진의 적갈색 벽돌, 연두색 창 아래 패널, 주황색 창틀, 중앙 유리 계단실·시계탑, 둥근 양쪽 모서리, 분홍색 아치형 현관을 표현했습니다. 사진 촬영일과 현재 상태의 동일 여부는 확인되지 않았습니다. 보이지 않는 면과 세부 치수는 추정입니다.

## GitHub에서 공유하기

1. 새 **Public** 저장소를 만듭니다. 권장 이름: `maehyun-playground`.
2. 이 폴더의 **내용물**을 저장소 최상위에 업로드합니다. 최상위에 `index.html`이 보여야 합니다. ZIP 파일 자체를 업로드하면 게임이 열리지 않습니다.
3. 저장소 **Settings → Pages → Build and deployment**에서 **Source: Deploy from a branch**, **Branch: main**, **폴더: /(root)**를 선택하고 Save를 누릅니다.
4. Pages 화면에 게시 완료와 실제 사이트 주소가 표시되면 그 주소를 공유합니다. 게시된 게임은 방문자의 GitHub·ChatGPT 로그인 없이 열립니다.

빠른 업로드는 `index.html`, `campus.json` 두 파일만으로도 가능합니다. `index.html`에 3D 엔진·게임 코드·스타일·지도 데이터가 포함되어 있어 별도 설치나 외부 CDN 연결이 필요 없습니다. `campus.json`은 이용자가 지도 출처 데이터를 볼 수 있도록 함께 올립니다. 전체 소스 보관·수정에는 이 폴더 전체를 사용하세요.

공식 안내: [GitHub Pages 게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## 실행과 수정

`index.html`을 웹 서버로 제공하면 됩니다.

```sh
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 열기
```

수정할 때는 `src/`의 파일을 편집한 다음 다음 명령으로 단일 파일을 다시 만듭니다. 설치할 패키지는 없습니다. Python 3와 Node.js가 필요합니다.

```sh
python3 scripts/build.py
node scripts/check.mjs
```

`src/game.js`: 게임·물리·입력, `src/school-look.js`: 외관, `src/campus.json`: 지도와 출처, `src/style.css`: 화면 구성입니다. `src/sports-field.js`는 직사각형 축구장·센터서클·골대 방향을 계산합니다. GitHub Actions는 main에 변경사항을 올릴 때 코드와 배포 파일을 검사합니다. Pages 게시 방식은 위에서 선택한 브랜치 방식입니다.

## 땅 파기

운동장과 교정의 땅도 6개 도구로 파낼 수 있습니다. 같은 곳을 반복해서 누르면 최대 15m까지 깊어집니다. 파인 부분의 흰 선은 사라지고 골대는 지면을 따라 내려갑니다. 건물 아래 땅을 파면 지지하던 블록도 무너집니다. 땅 파기에도 점수가 붙으며 파낸 흙의 양이 표시됩니다. 되돌리기와 전부 복구는 건물과 땅을 함께 복원합니다. 경계에는 게임용 가장자리 3m를 남깁니다. 깊이와 흙의 양은 게임 내부 수치입니다.

`src/terrain.js`는 지형과 굴착 상태를 관리합니다. `scripts/check-scene.mjs`에서 6개 도구의 실제 타격, 구덩이 가림, 반복 굴착, 깊이 제한과 복구 동작을 검사합니다.

## 조작

| 조작 | 기능 |
| --- | --- |
| 클릭·터치 | 도구 사용 |
| 드래그 | 화면 회전 |
| 휠·두 손가락 | 확대·축소 |
| 숫자 1~6 | 망치·충격탄·레이저·운석·지진·회오리 |
| Ctrl/⌘ Z | 되돌리기 |
| R / N | 전체 복구 / 낮·밤 전환 |
| 사진 저장 | PNG 결과 이미지 |

최고 점수는 현재 브라우저에 저장됩니다. 서버·계정·분석 추적·API 키가 필요하지 않습니다. WebGL을 사용할 수 없는 경우에는 Canvas 기반 3D 호환 렌더링을 사용합니다.

## 정확도와 출처

확인한 내용과 추정한 내용은 [모델 정확도 설명](docs/MODEL_ACCURACY.md)에 구분했습니다. [지도 윤곽과 게임 블록 비교](docs/footprint-comparison.svg)도 볼 수 있습니다.

- 외관 참고: [매현초등학교 공식 홈페이지](https://maehyun-e.goesw.kr/maehyun-e/main.do). 사진 자체를 코드·이미지 파일에 포함하거나 재배포하지 않습니다. 사진을 관찰해 특징을 절차적 도형으로 새로 표현했습니다.
- 지도: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. `campus.json`과 `src/campus.json`은 같은 라이선스로 공개합니다.
- 게임 아이디어의 영감: [Hong-Iron의 SMASH 대학교](https://github.com/Hong-Iron/hong-iron.github.io). 원작의 코드·그림·화면 디자인은 사용하지 않았습니다.
- 3D 엔진: three.js r170, MIT. `src/vendor/LICENSE-three.txt`.
- 새로 작성한 게임 코드: MIT. 지도 데이터와 참고 사진의 권리는 별도입니다.
