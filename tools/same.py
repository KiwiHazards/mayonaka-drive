# python3 tools/same.py A B : how many pixels differ between A-*.png and B-*.png. Exits with 1 when any does (or a picture is missing)
import sys, glob, os; from PIL import Image, ImageChops
bad = 0; files = sorted(glob.glob(sys.argv[1] + '-*.png'))
for f in files:
    g = sys.argv[2] + f[len(sys.argv[1]):]
    if not os.path.exists(g): print(f.split('/')[-1], 'missing'); bad += 1; continue
    a, b = (Image.open(x).convert('RGB') for x in (f, g))
    n = sum(1 for p in ImageChops.difference(a, b).getdata() if p != (0, 0, 0)) if a.size == b.size else -1
    if n: bad += 1; print(f.split('/')[-1], n, 'pixels differ')
print(len(files), 'pictures,', bad, 'differ'); sys.exit(1 if bad or not files else 0)
