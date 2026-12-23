#!/usr/bin/env python3
# python3 tools/glyphs.py : Japanese characters used in the game that boot() in js/main.js does not load the pixel font for.
import re, glob, os
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
have = set(re.search(r"const jp =\s*'([^']+)'", open('js/main.js').read()).group(1))
for f in sorted(glob.glob('js/**/*.js', recursive=True)):
    code = re.sub(r'//.*', '', open(f).read())
    miss = sorted({c for c in code if '\u3040' <= c <= '\u30ff' or '\u4e00' <= c <= '\u9fff'} - have)
    if miss: print(f, ''.join(miss))
