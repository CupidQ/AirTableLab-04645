'use strict';
// Run with Node.js alone, from any working directory. No packages or network.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const here=__dirname;
const bytes=file=>fs.readFileSync(path.join(here,file));
const text=file=>bytes(file).toString('utf8').replace(/^\uFEFF/,'');
const read=file=>JSON.parse(text(file));
const fail=(id,want,got)=>{throw Error('['+id+'] expected '+want+' | actual '+got)};
let assertions=0,worst=0;
function eq(id,got,want){
  assertions++;
  if(got!==want)fail(id,want,got);
}
function near(id,got,want,eps=1e-6){
  assertions++;
  if(!Number.isFinite(got)||!Number.isFinite(want)||Math.abs(got-want)>eps)fail(id,want+' +/- '+eps,got);
  worst=Math.max(worst,Math.abs(got-want));
}
function ratio(value){
  const [n,d=1]=String(value).split('/').map(Number);return n/d;
}
function csv(file){
  const [header,...lines]=text('evidence/'+file+'.csv').trim().split(/\r?\n/);
  const keys=header.split(',');
  return lines.map(line=>{
    const values=line.split(',');eq('F07/'+file+'/fields',values.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
  });
}
// Compute conserved quantities independently of the code drawn by the page.
function quantities(pair){
  let x=0,y=0,L=0,K=0;
  for(const q of [pair.a,pair.b]){
    const I=q.m*q.r*q.r/2;
    x+=q.m*q.vx;y+=q.m*q.vy;
    L+=q.x*q.m*q.vy-q.y*q.m*q.vx+I*q.w;
    K+=.5*q.m*(q.vx**2+q.vy**2)+.5*I*q.w**2;
  }
  return {x,y,L,K};
}
function invariants(tag,c,e){
  const b=quantities(e.before),a=quantities(e.after);
  for(const k of ['x','y','L'])near(tag+'/P06/'+k,a[k],b[k]);
  near(tag+'/P06/restitution',e.vn1,-c.e*e.vn);
  near(tag+'/P06/contact',Math.hypot(e.before.a.x-e.before.b.x,e.before.a.y-e.before.b.y),c.a.r+c.b.r);
  eq(tag+'/P06/energy',a.K<=b.K+1e-6,true);
  eq(tag+'/P06/friction',Math.abs(e.jt)<=c.mu*e.jn+1e-8,true);
  eq(tag+'/P06/unilateral',e.jn>0,true);
  eq(tag+'/P06/no-reversal',e.slip*e.slip0>=-1e-7,true);
  if(Math.abs(e.jt)<c.mu*e.jn-1e-7)near(tag+'/P06/stopped',e.slip,0);
}
function compareCSV(row,c,oracle){
  eq('F07/id',row.id,c.id);eq('F07/modified',row.modified,'0');
  for(const k of ['e','mu'])near('F07/'+c.id+'/'+k,Number(row[k]),c[k]);
  for(const j of ['a','b'])for(const k of ['m','r','x','y','vx','vy','w'])
    near('F07/'+c.id+'/'+j+'_'+k,Number(row[j+'_'+k]),c[j][k]);
  for(const [k,v] of Object.entries(oracle)){
    eq('F07/'+c.id+'/'+k+'/present',!!row[k],true);
    near('F07/'+c.id+'/'+k,Number(row[k]),ratio(v));
  }
  const q=quantities(c);
  for(const [k,want] of Object.entries({energy0:q.K,px:q.x,py:q.y,L:q.L,px0:q.x,py0:q.y,L0:q.L}))
    near('F07/'+c.id+'/'+k,Number(row[k]),want);
}
function main(){
  const P=require('../03_reference/solver.js');
  const samples=read('../02_inputs/cases.json'),refs=read('13656_reference.json');
  const copy=JSON.parse(text('../03_reference/cases.js').split('window.LAB_CASES = ')[1].replace(/;\s*$/,''));
  eq('I01/offline-copy',JSON.stringify(copy),JSON.stringify(samples));
  eq('I01/size',samples.length,5);eq('I01/oracle-count',refs.length,5);
  const tagHash=crypto.createHash('sha256').update(bytes('13656_reference.json')).digest('hex');
  eq('I01/exact-oracle',tagHash,'b67b110ba8379f63e7692cd7c89ea513120a4a9af495cc47a507fbba3235e037');
  for(const [i,c] of samples.entries()){
    const id='P0'+(i+1)+'/'+c.id,ref=refs[i],oracle=ref.after;
    eq(id+'/identity',c.id,ref.id);
    const sol=P.solve(c),e=sol.ev;
    eq(id+'/event',!!e,true);
    invariants(id,c,e);
    const flat={time:e.time,jn:e.jn,jt:e.jt,ax1:e.after.a.vx,ay1:e.after.a.vy,bx1:e.after.b.vx,by1:e.after.b.vy,
      omega_a:e.after.a.w,omega_b:e.after.b.w,energy:e.post.energy,slip:e.slip};
    for(const [k,v] of Object.entries(oracle))near(id+'/'+k,flat[k],ratio(v));
    if(i===2||i===3){
      for(const [k,v] of Object.entries({nx:.8,ny:.6,tx:-.6,ty:.8,cx:-.6,cy:.3,slip0:1.2}))near(id+'/'+k,e[k],v);
    }
    const rows=csv(c.id);eq('F07/'+c.id+'/size',rows.length,1);compareCSV(rows[0],c,oracle);
    for(const hz of [30,60,144]){
      const label=id+'/'+hz+'Hz',end=c.duration;
      let n=0,t0=0;
      for(let frame=1;frame<=Math.ceil(end*hz);frame++){
        const t=Math.min(frame/hz,end),p=sol.at(t);
        n+=sol.during(t0,t).length;
        const dt=t-ratio(oracle.time),past=dt>=-1e-12;
        eq(label+'/count@'+frame,p.count,past?1:0);
        for(const j of ['a','b']){
          const d=p[j],init=c[j],w=ratio(oracle['omega_'+j]);
          for(const k of ['x','y']){
            const v=ratio(oracle[j+k+'1']),v0=init['v'+k];
            near(label+'/'+j+'/v'+k,d['v'+k],past?v:v0);
            near(label+'/'+j+'/'+k,d[k],init[k]+v0*Math.min(t,ratio(oracle.time))+v*Math.max(dt,0));
          }
          near(label+'/'+j+'/omega',d.w,past?w:0);near(label+'/'+j+'/theta',d.theta,Math.max(dt,0)*w);
        }
        t0=t;
      }
      eq(label+'/events',n,1);
      const last=sol.at(end);eq(label+'/seek-before',sol.at(0).count,0);
      eq(label+'/seek-after',JSON.stringify(sol.at(end)),JSON.stringify(last));
    }
    console.log('PASS',id,'30/60/144 Hz','time',ratio(oracle.time),'s','K',ratio(oracle.energy),'J');
  }
  const paired=csv('comparison');eq('F07/paired',paired.length,2);
  paired.forEach((row,i)=>{eq('F07/group',row.group,i?'right':'left');compareCSV(row,samples[i+2],refs[i+2].after)});
  const negative=csv('negative-control');eq('P05/control-row-count',negative.length,1);
  eq('P05/control-side',negative[0].group,'left');compareCSV(negative[0],samples[4],refs[4].after);
  const control=P.endpointProbe(samples[4],60);
  eq('P05/frame-count',control.times.length,2);eq('P05/detected',control.detected,false);
  near('P05/start-distance',control.times[0].distance,2);near('P05/end-distance',control.times[1].distance,3);
  near('P05/missed-A',control.freeAt(1/60).a.x,3);
  near('P05/CCD-B',P.solve(samples[4]).at(1/60).b.x,3.1);
  const edges=read('../02_inputs/boundaries.json'),results=read('boundary-results.json');
  for(const r of edges){
    const c=JSON.parse(JSON.stringify(samples.find(v=>v.id===r.from)));
    for(const [field,value] of Object.entries(r.change)){
      const [d,k]=field.split('.'); if(k)c[d][k]=value;else c[d]=value;
    }
    let state='none';
    try{
      const s=P.solve(c);if(s.ev)state=s.ev.time<1e-12?'immediate':'later';
      eq('F06/'+r.id+'/events',s.at(c.duration).count,s.ev?1:0);
      if(s.ev)invariants(r.id,c,s.ev);
    }catch(err){if(!(err instanceof RangeError))throw err;state='invalid'}
    eq('F06/'+r.id,state,results[r.id]);
  }
  // Deterministic unequal masses and radii, oblique velocity, non-zero spin,
  // translated/rotated contact, and either sign of tangential impulse.
  let seed=4645;
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<240;i++){
    const a={m:.2+rnd()*7,r:.1+rnd(),x:rnd()*4-2,y:rnd()*4-2,vx:rnd()*4-2,vy:rnd()*4-2,w:rnd()*40-20};
    const b={m:.2+rnd()*7,r:.1+rnd(),w:rnd()*40-20};
    const q=rnd()*Math.PI*2,x=Math.cos(q),y=Math.sin(q),u=.2+rnd()*6,v=rnd()*8-4,dt=.01+rnd();
    b.vx=a.vx-u*x-v*y;b.vy=a.vy-u*y+v*x;
    b.x=a.x+(a.r+b.r)*x-(b.vx-a.vx)*dt;b.y=a.y+(a.r+b.r)*y-(b.vy-a.vy)*dt;
    const c={a,b,e:i%11===0?0:rnd(),mu:i%17===0?0:rnd(),duration:2};
    const test=P.solve(c),tag='P06/extra-'+i;
    eq(tag+'/hit',!!test.ev,true);near(tag+'/time',test.ev.time,dt);
    invariants(tag,c,test.ev);
    const last=test.at(c.duration);
    eq(tag+'/no-overlap',Math.hypot(last.b.x-last.a.x,last.b.y-last.a.y)+1e-8>=a.r+b.r,true);
  }
  console.log('PASS F06',edges.length,'boundaries | P06 240 deterministic variants | F07 7 CSV files');
  console.log('PASS',assertions,'checks. Maximum absolute numerical difference:',worst.toExponential(3));
}
try{main()}catch(e){console.error('FAIL',e.message.startsWith('[')?e.message:'[I01] expected readable complete package | actual '+e.message);process.exitCode=1}
