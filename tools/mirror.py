# The sums of tools/mirror.mjs: python3 mirror.py label=dir/prefix group ... : over eight angles, for each group of polished parts: the darkest and brightest 5%, how much of it is near black (<45) and white (>200),
# and its dark-to-bright steps: a run inside one part along a row or column from under 60 to over 180. per 1000: such steps for each 1000 dots of the part; px: their middle width
import sys, numpy as np
from PIL import Image
P=[a for a in sys.argv[1:] if '=' not in a] or ['bezel','flank','links']
def steps(y,k):
    w=[]
    for Y,K in ((y,k),(y.T,k.T)):
        for r,m in zip(Y,K):
            if m.sum()<8: continue
            last=None; kind=0
            for i in np.flatnonzero(m & ((r<60)|(r>180))):
                t=-1 if r[i]<60 else 1
                if last is not None and t!=kind and m[last:i+1].all(): w.append(i-last)
                last,kind=i,t
    return w
for a in [a for a in sys.argv[1:] if '=' in a]:
    l,p=a.split('=',1)
    for gi,g in enumerate(P):
        V=[];W=[];per=[]
        for t in range(1,9):
            y=np.asarray(Image.open(f'{p}t{t}.png').convert('RGB'),float)@[.2126,.7152,.0722]; m=np.asarray(Image.open(f'{p}t{t}.mask.png').convert('RGB'))[...,0].astype(int); k=abs(m-(gi+1)*20)<=1
            e=k.copy()
            for ax in (0,1):
                for r in (-1,1): e&=np.roll(k,r,ax)
            if e.sum()<400: per.append('  -'); continue
            v=y[e]; V.append(v); W+=steps(y,e); per.append(f'{100*(v<45).mean():3.0f}')
        if not V: print(f'{l:18s}{g:7s} not in any picture'); continue
        v=np.concatenate(V); w=np.array(W)
        print(f'{l:18s}{g:7s} dark5 {np.percentile(v,5):4.0f}  bright5 {np.percentile(v,95):4.0f}  near black {100*(v<45).mean():3.0f}%  white {100*(v>200).mean():3.0f}%  steps/1000 {1000*len(w)/len(v):5.1f}  width {np.median(w) if len(w) else float("nan"):4.1f} px   near black by angle {" ".join(per)}')
