/* AirTableLab 04645. SI, right-handed xy, positive counterclockwise.
 * Two solid uniform discs on an unbounded, force-free plane.
 * Exact piecewise flight. No drawing, clock, rounding or mutable cache here.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AirPhysics = factory();
})(globalThis, function () {
  'use strict';
  const limits = {
    m:[0.05,100,'质量'], r:[0.01,5,'半径'], x:[-20,20,'位置 x'], y:[-20,20,'位置 y'],
    vx:[-500,500,'速度 x'], vy:[-500,500,'速度 y'], w:[-200,200,'角速度'],
    e:[0,1,'恢复系数 e'], mu:[0,1,'摩擦系数 μ'], duration:[0.000001,10,'时长']
  };
  function check(obj,key,prefix='') {
    const [min,max,name]=limits[key];
    if (!obj || !Number.isFinite(obj[key]) || obj[key]<min || obj[key]>max)
      throw new RangeError(prefix+name+' 应为 '+min+' 至 '+max+' 的有限数');
  }
  function validate(c) {
    for (const key of ['e','mu','duration']) check(c,key);
    for (const k of ['a','b']) for (const key of ['m','r','x','y','vx','vy','w'])
      check(c[k],key,'圆盘 '+k.toUpperCase()+' 的');
    const d=Math.hypot(c.b.x-c.a.x,c.b.y-c.a.y), R=c.a.r+c.b.r;
    if (d < R-1e-12) throw new RangeError('初态重叠。请增大圆心间距或减小半径，间距至少为 '+Number(R.toFixed(9))+' m');
    return true;
  }
  const inertia = d => 0.5*d.m*d.r*d.r;
  const move = (d,t) => ({...d, x:d.x+d.vx*t, y:d.y+d.vy*t, theta:(d.theta||0)+d.w*t});
  const fly = (p,t) => ({a:move(p.a,t),b:move(p.b,t)});
  function totals(p) {
    const {a,b}=p;
    const L = d => d.m*(d.x*d.vy-d.y*d.vx)+inertia(d)*d.w;
    const K = d => (d.m*(d.vx*d.vx+d.vy*d.vy)+inertia(d)*d.w*d.w)/2;
    return {px:a.m*a.vx+b.m*b.vx,py:a.m*a.vy+b.m*b.vy,L:L(a)+L(b),energy:K(a)+K(b)};
  }
  function firstContact(a,b) {
    const x=b.x-a.x, y=b.y-a.y, u=b.vx-a.vx, v=b.vy-a.vy;
    const R=a.r+b.r, distance=Math.hypot(x,y), speed=Math.hypot(u,v);
    if (!speed) return {reason:'相对速度为零'};
    const along=-(x*u+y*v)/speed;
    if (along<=0) return {reason:'间距未在减小'};
    const miss=Math.abs(x*v-y*u)/speed;
    if (Math.abs(miss-R)<=1e-13*Math.max(R,1)) return {reason:'恰好相切，无冲量'};
    if (miss>R) return {reason:'两盘错开'};
    // Rationalize the smaller root to avoid subtracting nearly identical numbers.
    const h=Math.sqrt((R-miss)*(R+miss));
    return {time:Math.max(0,distance-R)*(distance+R)/(speed*(along+h))};
  }
  function impact(c,time) {
    const before=fly(c,time), {a,b}=before, dx=b.x-a.x, dy=b.y-a.y;
    const dist=Math.hypot(dx,dy), nx=dx/dist, ny=dy/dist, tx=-ny, ty=nx;
    const cx=a.x+nx*a.r, cy=a.y+ny*a.r;
    const tangent = (p,q) => (q.vx-p.vx)*tx+(q.vy-p.vy)*ty-p.r*p.w-q.r*q.w;
    const normal = (p,q) => (q.vx-p.vx)*nx+(q.vy-p.vy)*ny;
    const vn=normal(a,b), slip0=tangent(a,b), inv=1/a.m+1/b.m;
    if (!(vn<0)) return null;
    const jn=-(1+c.e)*vn/inv;
    const stop=-slip0/(inv+a.r*a.r/inertia(a)+b.r*b.r/inertia(b));
    const bound=c.mu*jn, jt=Math.max(-bound,Math.min(stop,bound)) || 0;
    const jx=jn*nx+jt*tx, jy=jn*ny+jt*ty;
    // B receives +J at -rb*n. A receives -J at ra*n. The torques have the same sign.
    const kick = (d,sign) => ({...d,vx:d.vx+sign*jx/d.m,vy:d.vy+sign*jy/d.m,
      w:d.w-d.r*jt/inertia(d)});
    const after={a:kick(a,-1),b:kick(b,1)};
    const slip=tangent(after.a,after.b), vn1=normal(after.a,after.b);
    return {time,nx,ny,tx,ty,cx,cy,jn,jt,jx,jy,slip0,slip,vn,vn1,bound,stop,
      before,after,pre:totals(before),post:totals(after)};
  }
  function solve(input) {
    validate(input);
    const c={...input,a:{...input.a,theta:0},b:{...input.b,theta:0}};
    const hit=firstContact(c.a,c.b);
    const ev=hit.time<=c.duration+1e-13 ? impact(c,Math.min(hit.time,c.duration)) : null;
    const reason=ev?'':(hit.reason || '本时段内无有效碰撞');
    // For two convex discs in free motion, a separating or grazing pair cannot
    // collide again. Sample the correct branch, including the time left in a step.
    function at(time) {
      if (!Number.isFinite(time)) throw new TypeError('时间必须为有限数');
      const t=Math.min(c.duration,Math.max(0,time));
      const happened=ev && t+1e-13>=ev.time;
      const p=happened ? fly(ev.after,Math.max(0,t-ev.time)) : fly(c,t);
      return {...p,t,event:happened?ev:null,count:happened?1:0,totals:totals(p)};
    }
    function during(t0,t1) {
      if (!(Number.isFinite(t0)&&Number.isFinite(t1)&&t0<=t1)) throw new RangeError('需要正向时段');
      return ev && ev.time>t0+1e-13 && ev.time<=t1+1e-13 ? [ev] : [];
    }
    return {c,ev,at,during,reason};
  }
  // Deliberately inadequate negative control: only inspect display-frame
  // endpoints. Return the first sampled overlap, never a fictitious impulse.
  function endpointProbe(c,hz=60) {
    validate(c);
    if (!Number.isFinite(hz)||hz<1||hz>1000) throw new RangeError('采样率超出范围');
    const times=[];
    for (let i=0;i<=Math.ceil(c.duration*hz);i++) {
      const t=Math.min(c.duration,i/hz), {a,b}=fly(c,t);
      const distance=Math.hypot(b.x-a.x,b.y-a.y);
      times.push({t,distance,overlap:distance<=a.r+b.r});
    }
    return {times,detected:times.some(s=>s.overlap),freeAt(t){return fly(c,t);}};
  }
  return {limits,validate,inertia,totals,firstContact,solve,endpointProbe};
});
