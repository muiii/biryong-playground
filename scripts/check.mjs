// Check the actual distributable, its embedded JavaScript and source files.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function assert(ok,message){if(!ok)throw new Error(message);}
try{
 for(const file of ['game.js','school-look.js','canvas-renderer.js','sports-field.js','terrain.js']){
  const result=spawnSync(process.execPath,['--check',path.join(root,'src',file)],{encoding:'utf8'});
  assert(result.status===0,`${file}: ${result.stderr}`);
 }
 const html=readFileSync(path.join(root,'index.html'),'utf8');
 const script=html.match(/<script type="module">([\s\S]+)<\/script>/);
 assert(script,'단일 HTML에 게임 코드가 없습니다.');
 const syntax=spawnSync(process.execPath,['--input-type=module','--check'],{input:script[1],encoding:'utf8'});
 assert(syntax.status===0,syntax.stderr);
 assert(!/^import\s/m.test(script[1]),'단일 HTML에 외부 모듈 의존성이 남아 있습니다.');
 assert(!/fetch\('campus.json'\)/.test(script[1]),'학교 데이터가 포함되지 않았습니다.');
 assert(!/<script[^>]+src=/.test(html),'외부 스크립트가 남아 있습니다.');
 assert(!/@import/.test(html),'외부 스타일 가져오기가 남아 있습니다.');
 assert(html.includes('<style>\n:root{'),'기본 스타일 변수가 손상되었습니다.');
 const campus=JSON.parse(readFileSync(path.join(root,'campus.json'),'utf8'));
 assert(campus.name==='매현초등학교','학교 이름이 다릅니다.');
 assert(campus.appearance?.reference?.startsWith('https://maehyun-e.goesw.kr/'),'외관 참고 출처가 없습니다.');
 assert(campus.buildings.length>0&&campus.pitches.length>0,'건물 또는 운동장 데이터가 없습니다.');
 const field=spawnSync(process.execPath,[path.join(root,'scripts/check-field.mjs')],{encoding:'utf8'});assert(field.status===0,field.stderr);console.log(field.stdout.trim());
 const sceneCheck=spawnSync(process.execPath,[path.join(root,'scripts/check-scene.mjs')],{encoding:'utf8'});assert(sceneCheck.status===0,sceneCheck.stderr);console.log(sceneCheck.stdout.trim());
 console.log('통과: 수정용 코드·배포 HTML 문법, 데이터 내장, 외관 출처, 지도 데이터');
}catch(error){console.error(`검사 실패: ${error.message}`);process.exit(1);}
