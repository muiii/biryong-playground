#!/usr/bin/env python3
"""Build a self-contained HTML file without installing dependencies."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'

def build():
    vendor = (SRC / 'vendor/three.module.js').read_text()
    exports = re.search(r'\nexport\s*\{([^}]+)\};?\s*$', vendor, re.S)
    if not exports:
        raise ValueError('three.js 내보내기 목록을 찾지 못했습니다.')
    names = []
    for item in exports.group(1).split(','):
        parts = re.split(r'\s+as\s+', item.strip())
        names.append(f'{parts[-1]}:{parts[0]}')
    engine = 'const THREE=(()=>{\n' + vendor[:exports.start()] + '\nreturn {' + ','.join(names) + '};})();\n'
    def module(name):
        text = (SRC / name).read_text()
        text = re.sub(r'^import .*?;\s*$', '', text, flags=re.M)
        return re.sub(r'\bexport\s+(?=class|function|const)', '', text)
    campus = json.loads((SRC / 'campus.json').read_text())
    game = module('game.js')
    game, count = re.subn(r"const res=await fetch\('campus.json'\);if\(!res.ok\)throw Error\('[^']*'\);campus=await res.json\(\);", 'campus=' + json.dumps(campus, ensure_ascii=False, separators=(',', ':')) + ';', game)
    if count != 1:
        raise ValueError('학교 데이터 삽입 지점을 찾지 못했습니다.')
    js = engine + module('canvas-renderer.js') + '\n' + module('school-look.js') + '\n' + module('sports-field.js') + '\n' + module('terrain.js') + '\n' + game
    js = js.replace('</script', '<\\/script')
    css = re.sub(r'@import\s+url\([^)]*\)\s*;', '', (SRC / 'style.css').read_text())
    html = (SRC / 'index.html').read_text()
    html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
    svg = (SRC / 'icon.svg').read_text()
    from urllib.parse import quote
    html = html.replace('href="icon.svg"', 'href="data:image/svg+xml,' + quote(svg, safe='') + '"')
    html = html.replace('<script type="module" src="game.js"></script>', '<script type="module">\n' + js + '\n</script>')
    (ROOT / 'index.html').write_text(html)
    (ROOT / 'campus.json').write_text(json.dumps(campus, ensure_ascii=False, indent=2) + '\n')
    print(f'생성 완료: index.html ({len(html.encode()):,} bytes)')

if __name__ == '__main__':
    try:
        build()
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f'빌드 실패: {error}', file=sys.stderr)
        sys.exit(1)
