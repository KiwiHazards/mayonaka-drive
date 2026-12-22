# python3 tools/diff.py A B : mean difference (0-255) between A-*.png and B-*.png
import sys, glob; from PIL import Image, ImageChops, ImageStat
for f in sorted(glob.glob(sys.argv[1] + '-*.png')):
    g = sys.argv[2] + f[len(sys.argv[1]):]; a, b = (Image.open(x).convert('RGB') for x in (f, g)); print(f.split('/')[-1], round(sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3, 3))
