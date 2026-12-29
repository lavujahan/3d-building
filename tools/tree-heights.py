# Reads tree heights around the site from the open canopy height map by Meta and WRI (CC BY 4.0) into tools/data. Run tools/locality.mjs afterwards.
import struct,urllib.request,zlib,math,json
U='https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/123303233.tif';got=0
def get(o,n):
    global got
    r=urllib.request.urlopen(urllib.request.Request(U,headers={'Range':f'bytes={o}-{o+n-1}'}),timeout=40);assert r.status==206;b=r.read();got+=len(b);return b
h=get(0,65536);E='<' if h[:2]==b'II' else '>';big=struct.unpack(E+'H',h[2:4])[0]==43
S={1:1,2:1,3:2,4:4,5:8,12:8,16:8,11:4}
def ifd(o):
    b=h[o:] if o+8000<len(h) else get(o,8000);T={}
    n=struct.unpack(E+('Q' if big else 'H'),b[:8 if big else 2])[0];p=8 if big else 2;w=20 if big else 12
    for i in range(n):
        e=b[p+i*w:p+i*w+w];t,ty=struct.unpack(E+'HH',e[:4]);c=struct.unpack(E+('Q' if big else 'I'),e[4:12] if big else e[4:8])[0];v=e[12:] if big else e[8:];T[t]=(ty,c,v)
    return T
T=ifd(struct.unpack(E+('Q' if big else 'I'),h[8:16] if big else h[4:8])[0])
F={1:'B',2:'s',3:'H',4:'I',12:'d',16:'Q',11:'f'}
def val(t,a=0,n=None):
    ty,c,v=T[t];s=S[ty];n=n or c
    raw=v[a*s:(a+n)*s] if c*s<=len(v) else get(struct.unpack(E+('Q' if big else 'I'),v)[0]+a*s,n*s)
    return raw if ty==2 else struct.unpack(E+str(n)+F[ty],raw)
W,H=val(256)[0],val(257)[0];rps=val(278)[0];comp=val(259)[0];pred=val(317)[0] if 317 in T else 1;bits=val(258)[0];print(W,H,'rows per strip',rps,'comp',comp,'pred',pred,'bits',bits)
sc=val(33550);tp=val(33922);
LAT,LON,R=11.262959,75.81649,700
a=6378137;mx=a*math.radians(LON);my=a*math.log(math.tan(math.pi/4+math.radians(LAT)/2));k=1/math.cos(math.radians(LAT))
px=(mx-tp[3])/sc[0]+tp[0];py=(tp[4]-my)/sc[1]+tp[1];r=R*k/sc[0];print('pixel',px,py,'radius',r)
x0,x1,y0,y1=int(px-r),int(px+r)+1,int(py-r),int(py+r)+1;out=bytearray((x1-x0)*(y1-y0))
def lzw(d):
    o=bytearray();tab=[bytes([i]) for i in range(256)]+[b'',b''];bitsz=9;buf=nb=0;prev=None
    for x in d:
        buf=(buf<<8)|x;nb+=8
        if nb>=bitsz:
            c=(buf>>(nb-bitsz))&((1<<bitsz)-1);nb-=bitsz;buf&=(1<<nb)-1
            if c==256: tab=tab[:258];bitsz=9;prev=None;continue
            if c==257: break
            if prev is None: e=tab[c]
            else:
                e=tab[c] if c<len(tab) else prev+prev[:1];tab.append(prev+e[:1])
            o+=e;prev=e;L=len(tab);bitsz=12 if L>=2047 else 11 if L>=1023 else 10 if L>=511 else 9
    return bytes(o)
near=150*k/sc[0]
rows=[y for y in range(y0,y1) if abs(y-py)<near or y%3==0];assert rps==1 and bits==8
of=val(273,y0,y1-y0);ct=val(279,y0,y1-y0);need=sum(ct[y-y0] for y in rows);print('rows',len(rows),'KB',need//1024,'all KB',sum(ct)//1024)
assert need<5e6
runs=[]
for y in rows:
    if runs and runs[-1][-1]==y-1 and len(runs[-1])<24 and of[y-y0]==of[y-1-y0]+ct[y-1-y0]: runs[-1].append(y)
    else: runs.append([y])
from concurrent.futures import ThreadPoolExecutor
def job(ys):
    b=get(of[ys[0]-y0],sum(ct[y-y0] for y in ys));p=0;o=[]
    for y in ys:
        c=ct[y-y0];d=b[p:p+c];p+=c;d=bytearray(zlib.decompress(d) if comp in(8,32946) else lzw(d) if comp==5 else d)
        if pred==2:
            q=0
            for i in range(len(d)): q=(q+d[i])&255;d[i]=q
        o.append((y,bytes(d[x0:x1])))
    return o
have={}
with ThreadPoolExecutor(12) as ex:
    for o in ex.map(job,runs): have.update(o)
for y in range(y0,y1):
    q=min(have,key=lambda t:abs(t-y)) if y not in have else y;out[(y-y0)*(x1-x0):(y-y0+1)*(x1-x0)]=have[q]
import os;D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'data','');open(D+'chm.bin','wb').write(out);json.dump(dict(w=x1-x0,h=y1-y0,x0=x0-px,y0=y0-py,m=sc[0]/k),open(D+'chm.json','w'))
import collections;c=collections.Counter(out);print('KB',got//1024,sorted(c.items())[:40])
