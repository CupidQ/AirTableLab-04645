"""Independent exact acceptance cases for the proposed two-disc experiment. No web app here."""
from fractions import Fraction as F
from pathlib import Path
import json

def norm2(x,y): return x*x+y*y

def evaluate(label,m1,m2,r,ax,ay,bx,by,v,e,mu,t):
    m1,m2,r,ax,ay,bx,by,v,e,mu,t=map(F,(m1,m2,r,ax,ay,bx,by,v,e,mu,t))
    x,y=ax+v*t,ay
    nx,ny=(bx-x)/(2*r),(by-y)/(2*r)
    assert nx*nx+ny*ny==1 and nx*v>0
    ia,ib=m1*r*r/2,m2*r*r/2
    inv=1/m1+1/m2
    jn=(1+e)*v*nx/inv
    jt=-min(mu*jn, v*ny/(inv+r*r/ia+r*r/ib))
    jx,jy=jn*nx-jt*ny,jn*ny+jt*nx
    vx1,vy1=v-jx/m1,-jy/m1
    vx2,vy2=jx/m2,jy/m2
    w1,w2=-r*jt/ia,-r*jt/ib
    assert vx1*m1+vx2*m2==v*m1 and vy1*m1+vy2*m2==0
    assert (x*vy1-y*vx1)*m1+(bx*vy2-by*vx2)*m2+ia*w1+ib*w2==-ay*v*m1
    assert (vx2-vx1)*nx+(vy2-vy1)*ny==e*v*nx
    slip=(vy2-vy1)*nx-(vx2-vx1)*ny-r*(w1+w2)
    assert abs(jt)<=mu*jn and (abs(jt)==mu*jn or slip==0)
    kinetic=(m1*norm2(vx1,vy1)+m2*norm2(vx2,vy2)+ia*w1*w1+ib*w2*w2)/2
    assert kinetic<=m1*v*v/2
    out=dict(time=t,jn=jn,jt=jt,ax1=vx1,ay1=vy1,bx1=vx2,by1=vy2,omega_a=w1,omega_b=w2,energy=kinetic,slip=slip)
    return {'id':label,'mass_kg':[str(m1),str(m2)],'r_m':str(r),'start_m':[str(ax),str(ay),str(bx),str(by)],'speed_a_x_mps':str(v),'e':str(e),'mu':str(mu),'after':{k:str(val) for k,val in out.items()}}

results=[evaluate('exchange',2,2,'1/2','-3/2',0,'3/2',0,2,1,0,1),
         evaluate('inelastic',2,1,'1/2',-2,0,2,0,3,'1/2',0,1),
         evaluate('slide',2,2,'1/2',-3,0,'-1/5','3/5',2,1,'2/25',1),
         evaluate('stick',2,2,'1/2',-3,0,'-1/5','3/5',2,1,'1/5',1),
         evaluate('sweep',1,1,'1/20',-2,0,0,0,300,1,0,'19/3000')]
for rec in results:
    print(rec['id'],{k:round(float(F(z)),9) for k,z in rec['after'].items()})
Path(__file__).with_suffix('.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')
