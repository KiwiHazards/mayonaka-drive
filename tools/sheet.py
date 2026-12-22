# python3 tools/sheet.py PREFIX N : PREFIX-0.png .. PREFIX-(N-1).png on one sheet, PREFIX-sheet.png
import sys; from PIL import Image
p,n=sys.argv[1],int(sys.argv[2]); a=[Image.open(f'{p}-{i}.png').convert('RGB') for i in range(n)]
o=Image.new('RGB',(1920,540*((n+1)//2))); [o.paste(m.resize((960,540),0 if m.size[0]<960 else 1),((i%2)*960,(i//2)*540)) for i,m in enumerate(a)]; o.save(f'{p}-sheet.png')
