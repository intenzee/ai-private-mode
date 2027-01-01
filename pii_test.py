# Synthetic data only: every ID is randomly generated here.
import random,re,string,time
random.seed(7)
D=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]]
P=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]]
def ver(s):
    c=0
    for i,x in enumerate(reversed(s)): c=D[c][P[i%8][int(x)]]
    return c==0
def luhn(s): return sum(sum(divmod(int(x)*(1+i%2),10)) for i,x in enumerate(reversed(s)))%10==0
dg=lambda n:''.join(random.choice(string.digits) for _ in range(n)); up=lambda n:''.join(random.choice(string.ascii_uppercase) for _ in range(n))
def complete(b,f): return next(b+x for x in string.digits if f(b+x))
aad=lambda: complete(random.choice('23456789')+dg(10),ver); card=lambda: complete(random.choice(['4','5'])+dg(14),luhn)
def sp(s): j=random.choice(['',' ','-']); return j.join(s[i:i+4] for i in range(0,len(s),4))
G={'aadhaar':lambda:sp(aad()),'pan':lambda:up(3)+random.choice('PCHF')+up(1)+dg(4)+up(1),'phone':lambda:random.choice(['','+91 ','+91-','0'])+random.choice('6789')+dg(4)+random.choice(['',' '])+dg(5),'card':lambda:sp(card()),'upi':lambda:random.choice(['ravi','meena.k','shop'])+dg(2)+'@'+random.choice(['okaxis','ybl','paytm','oksbi']),'email':lambda:'user'+dg(3)+'@example.com','ifsc':lambda:random.choice(['SBIN','HDFC','ICIC'])+'0'+dg(6)}
T=['mera {k} {v} hai, form bhar do','Please write a complaint letter. My {k} is {v}.','{v} ye galat print hua hai, email likho','Check this: {v}, and reply in Hindi','Details - {v} - account blocked, kya karu?']
def bad12():
    while True:
        s=random.choice('23456789')+dg(11)
        if not ver(s): return s
def bad16():
    while True:
        s='4'+dg(15)
        if not luhn(s): return s
N=[lambda:f'order number {bad12()} not delivered',lambda:f'transaction ref {bad16()} failed',lambda:f'salary 12,50,000 in {random.randint(2020,2027)}',lambda:f'flight AI{dg(4)} on 12-03-2027',lambda:f'pin code {random.randint(110001,855999)}',lambda:f'invoice INV{dg(8)} total {dg(5)}',lambda:f'solve {dg(3)} x {dg(4)} + {dg(2)}',lambda:f'product code {up(4)}{dg(5)}']
n=lambda s:re.sub(r'\D','',s)
def find(t):
    o=[]
    for m in re.finditer(r'(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)',t):
        if luhn(n(m[0])): o.append('card')
    for m in re.finditer(r'(?<![\d-])(?:[2-9]\d{3})[ -]?\d{4}[ -]?\d{4}(?![ -]?\d)',t):
        if ver(n(m[0])): o.append('aadhaar')
    for k,r in {'pan':r'\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b','phone':r'(?<!\d)(?:\+91[ -]?|0)?[6-9]\d{4} ?\d{5}(?!\d)','email':r'\b[\w.+-]+@[\w-]+\.[\w.]+\b','upi':r'\b[\w.-]+@(?!\w+\.)[a-z]{3,}\b','ifsc':r'\b[A-Z]{4}0[A-Z0-9]{6}\b'}.items():
        if re.search(r,t): o.append(k)
    return o
print('type | found / total')
for k,g in G.items(): print(k,'|',sum(k in find(random.choice(T).format(k=k,v=g())) for _ in range(300)),'/ 300')
R=[(f:=x(),find(f)) for _ in range(150) for x in N]; w=[r for r in R if r[1]]
print('harmless messages wrongly flagged:',len(w),'/',len(R),w[:4])
t0=time.time(); [find('mera aadhaar 1234 5678 9012 hai '*30) for _ in range(200)]; print('ms per ~1000-character message: %.2f'%((time.time()-t0)*5))
