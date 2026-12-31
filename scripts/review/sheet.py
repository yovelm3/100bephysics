import glob,sys
from PIL import Image,ImageDraw
import os; D=os.path.abspath(os.environ['OUT'])+'/'
out,k,*qs=sys.argv[1:]
fs=[]
for q in qs:
    ps=sorted({f.rsplit('_',1)[0] for f in glob.glob(D+f'img3/bagrut-{q}_*.png')})
    for p in ps:
        for kk in k:
            g=glob.glob(f'{p}_{kk}.png') or (glob.glob(f'{p}_0.png') if kk==k[0] else []); fs+=g
n=9;W=220;o=Image.new('RGB',(n*W,((len(fs)+n-1)//n)*285));d=ImageDraw.Draw(o)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB');im.thumbnail((W-2,283));o.paste(im,(i%n*W,i//n*285));d.text((i%n*W+3,i//n*285+3),f[-15:-4],fill='red')
o.save(D+out);print(o.size,len(fs))
