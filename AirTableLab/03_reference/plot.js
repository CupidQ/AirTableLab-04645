/* Original orthographic instrument renderer. No external textures or assets. */
(function(){
  'use strict';
  const TAU=2*Math.PI;
  const tones=['#24f2f4','#ffcc40'];
  const inks=[
    ['#bffcff','#37e8eb','#057f96','#00c2cb','#005e7c','#3df2ef','#009ea9'],
    ['#fff4bd','#ffcf40','#b9610a','#ffae00','#8c4603','#ffe77d','#e18d06']
  ];
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function line(g,x,y,X,Y,color,width=1,dashes=[]){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);
    g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dashes);g.stroke();g.setLineDash([]);
  }
  function arc(g,x,y,r,fill,stroke,width=1){
    g.beginPath();g.arc(x,y,r,0,TAU);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  }
  function label(g,text,x,y,color,size,align='center',weight=500){
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';
    g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';
    g.fillText(text,x,y);
  }
  function paintDisc(g,x,y,r,angle,i){
    const C=inks[i], letter=i?'B':'A';
    g.save();g.translate(x,y);
    if(r<8){
      arc(g,0,0,r,C[1],C[0],Math.min(.9,r*.2));
      line(g,0,0,.94*r*Math.cos(angle),-.94*r*Math.sin(angle),'#163449',1.2);
      g.restore();return;
    }
    g.shadowColor='#00132199';g.shadowBlur=Math.min(r/6,14);g.shadowOffsetY=Math.min(r/13,5);
    let rim=g.createLinearGradient(-.36*r,-r,.36*r,r);
    [C[0],C[1],C[2],C[0],C[3],C[2]].forEach((v,n)=>rim.addColorStop([0,.2,.48,.66,.85,1][n],v));
    arc(g,0,0,r,rim);
    g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
    arc(g,0,0,r*.975,null,'#ffffffa0',Math.max(.65,r*.014));
    arc(g,0,0,r*.923,C[4],C[2],r*.016);
    let surface=g.createRadialGradient(-r*.34,-r*.42,.045*r,0,0,r);
    [C[5],C[1],C[3],C[6],C[2]].forEach((v,n)=>surface.addColorStop([0,.34,.61,.85,1][n],v));
    arc(g,0,0,.899*r,surface);
    if(g.createConicGradient){
      const foil=g.createConicGradient(.35,0,0);
      for(let k=0;k<=12;k++)foil.addColorStop(k/12,['#ffffff38','#ffffff00','#0a112518','#ffffff08'][k%4]);
      arc(g,0,0,.898*r,foil);
    }
    for(let j=8;j<.89*r;j+=1.72)
      arc(g,0,0,j,null,j%4<2?'#ffffff1a':'#20271e0c',.62);
    arc(g,0,0,.892*r,null,'#ffffff88',Math.max(.7,r*.012));
    g.save();g.rotate(-angle);
    if(r>25){
      for(let j=0;j<24;j++){
        if(j)line(g,(j%6?.822:.757)*r,0,.854*r,0,'#ffffff98',j%6?.75:1.45);
        g.rotate(TAU/24);
      }
    }
    g.lineCap='round';
    line(g,.51*r,0,.862*r,0,'#11364a4d',Math.max(2.6,r*.072));
    line(g,.51*r,0,.862*r,0,'#ffffff',Math.max(1.7,r*.05));
    g.restore();
    g.shadowColor='#07243350';g.shadowOffsetY=1;g.shadowBlur=2;
    label(g,letter,0,r*.005,'#fff',Math.max(9,.48*r),'center',740);
    g.restore();
  }
  function arrow(g,x,y,dx,dy,r,s,color,C,other){
    const {w,h,pad:{l,t}}=C;
    const speed=Math.hypot(dx,dy);
    if(speed<1e-10)return;
    const vx=dx/speed,vy=-dy/speed;
    // Retain the arrow head at the edge of the chart. Leave a gap before the next disc.
    let room=Math.min(vx===0?Infinity:((vx>0?l+w:l)-x)/vx,vy===0?Infinity:((vy>0?t+h:t)-y)/vy);
    const ox=C.X(other.x)-x,oy=C.Y(other.y)-y;
    const along=ox*vx+oy*vy,across=ox*vy-oy*vx,R=other.r*s+2;
    if(along>0&&Math.abs(across)<R)room=Math.min(room,along-Math.sqrt(R*R-across*across));
    const len=Math.min(clamp(s*(.19+.44*Math.log1p(speed)),20,w*.23),room-r-8);
    if(len<8)return;
    const start=r+4,end=start+len,tip=clamp(len*.18,6,12);
    g.save();g.translate(x,y);g.rotate(Math.atan2(vy,vx));g.shadowColor='#03182dcc';g.shadowBlur=3;
    line(g,start,0,end-1,0,color,len>50?3:2.2);
    g.fillStyle=color;g.beginPath();g.moveTo(end+1,0);g.lineTo(end-tip,-tip*.53);
    g.lineTo(end-tip,tip*.53);g.closePath();g.fill();g.restore();
  }
  function nice(atLeast){
    const exponent=10**Math.floor(Math.log10(atLeast)), v=atLeast/exponent;
    return (v<=1?1:v<=2?2:v<=2.5?2.5:v<=5?5:10)*exponent;
  }
  // Both plots share the same orthographic bounds. The centre stays fixed
  // during each preset's approach. Only pull back as the outgoing pair separates.
  function camera(items,W,H){
    const pad=W>570?{l:51,r:25,t:12,b:32}:{l:39,r:14,t:11,b:28};
    const w=W-pad.l-pad.r,h=H-pad.t-pad.b;
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,r=0;
    function include(d){
      xmin=Math.min(xmin,d.x-d.r);xmax=Math.max(xmax,d.x+d.r);
      ymin=Math.min(ymin,d.y-d.r);ymax=Math.max(ymax,d.y+d.r);
      r=Math.max(r,d.r);
    }
    for(const item of items){
      const ev=item.sol.ev;
      const anchor=ev?ev.before:item.sol.at(0);
      for(const k of ['a','b']){
        include(item.pos[k]);include(anchor[k]);
        include(item.sol.c[k]);
        if(item.base&&['sweep','exchange','inelastic'].includes(item.sol.c.id))include(item.sol.at(item.sol.c.duration)[k]);
      }
    }
    // Leave space at both sampling endpoints in the high-speed comparison.
    if(items[0].sol.c.id==='sweep'&&items[0].base){xmin-=.45;xmax+=.65}
    let cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
    const sx=Math.max(xmax-xmin+1.35*r,5.9*r),sy=Math.max(ymax-ymin+1.5*r,5.14*r);
    const s=Math.min(w/(sx*1.05),h/(sy*1.04));
    if(items.every(item=>item.base&&['slide','stick'].includes(item.sol.c.id))){
      const focus=items[0].sol.ev.cx;
      cx=clamp(focus,xmax-w/(2*s)+r*.46,xmin+w/(2*s)-r*.46);
    }
    const ox=pad.l+w/2-cx*s,oy=pad.t+h/2+cy*s;
    return {pad,w,h,s,ox,oy,X:x=>ox+x*s,Y:y=>oy-y*s};
  }
  function grid(g,C,W,H){
    const {pad:{l,t},w,h,s,X,Y,ox,oy}=C;
    const unit=nice((W<510?49:58)/s);
    const ix=Math.ceil((l-ox)/(s*unit)),iy=Math.ceil((oy-t-h)/(s*unit));
    const font=W<510?11.2:W<800?12:13;
    const xs=[],ys=[];
    const tick=v=>String(Number(v.toFixed(7))).replace('-','−');
    const tint=k=>k===0?'#69a8d3a0':'#6096c260';
    for(let i=ix;X(i*unit)<=l+w+.1 && xs.length<100;i++){
      const x=X(i*unit);xs.push(x);
      line(g,x,t,x,t+h,tint(i),i===0?1.18:.85);
      line(g,x,t+h,x,t+h+4,'#b1d2ed');
      if(x<=l+w-font*3.4)label(g,tick(i*unit),x,t+h+font*1.18,'#bdd9ec',font);
    }
    for(let i=iy;Y(i*unit)>=t-.1 && ys.length<100;i++){
      const y=Y(i*unit);ys.push(y);
      line(g,l,y,l+w,y,tint(i),i===0?1.18:.85);
      line(g,l-4,y,l,y,'#b1d2ed');
      if(y>t+font*1.6)label(g,tick(i*unit),l-8,y,'#bdd9ec',font,'right');
    }
    g.save();g.beginPath();g.rect(l,t,w,h);g.clip();
    const gap=unit*s/2;
    for(let x=xs[0]-gap*1.5;x<l+w;x+=gap)
      for(let y=ys[0]+gap*1.5;y>t;y-=gap){
        arc(g,x,y,1.48,'#061a2a95');arc(g,x,y+.35,.73,'#89c5e7a3');
      }
    g.restore();g.strokeStyle='#73a3c9ad';g.lineWidth=1;g.strokeRect(l,t,w,h);
    label(g,'y / m',l-7,t+5,'#d6e9fa',font,'right',600);
    label(g,'x / m',l+w+4,t+h+font*1.18,'#d6e9fa',font,'right',600);
  }
  function magnifier(g,item,C,W,H){
    // Exact contact rendered from the same state at a second, labelled scale.
    const {s,X,Y}=C,p=item.pos;
    if(item.sol.c.id!=='sweep'||!item.sol.ev||p.a.r*s>16||!item.base)return;
    const e=item.sol.ev, tap=Math.abs(p.t-e.time)<1e-9;
    const y0=Y(0),r=Math.min(24,(y0-C.pad.t-32)/2.2,W*.052);
    if(r<9)return;
    const x0=clamp(X(e.cx),C.pad.l+68,W-C.pad.r-68),y=C.pad.t+r+8;
    g.save();g.fillStyle='#0a243bf5';g.strokeStyle='#7098beac';
    g.beginPath();
    if(g.roundRect)g.roundRect(x0-65,y-r-6,130,2*r+27,7);else g.rect(x0-65,y-r-6,130,2*r+27);
    g.fill();g.stroke();
    line(g,x0,y+r+21,X(e.cx),y0-9,'#b0d6ec99',1,[3,4]);
    paintDisc(g,x0-r,y,r,0,0);paintDisc(g,x0+r,y,r,0,1);
    arc(g,x0,y,2.7,'#fff');
    label(g,(tap?'接触放大':'接触示意')+' · '+(1000*e.time).toFixed(3)+' ms',x0,y+r+11,'#deefff',11);
    g.restore();
  }
  function sweepDetails(g,item,C){
    const {pad:{l,t},w,h}=C, x=l+w/2, y=t+h/2;
    const f=clamp(w*.033,11,15),p=item.pos;
    if(h<135)return;
    g.save();
    if(item.negative&&h>153){
      const times=item.probe.times, pad=clamp(w*.1,16,70);
      const u=l+pad,v=l+w-pad,ay=t+Math.min(h*.22,59);
      const drawTime=(a,z,align)=>{
        arc(g,a,ay,4.3,'#ffc242','#fff0b8',1.1);
        label(g,(1000*z.t).toFixed(3)+' ms',a,ay-16,'#ffdb80',f,align,650);
        label(g,z.distance.toFixed(2)+' m',a,ay+17,'#f1f9ff',f,align,600);
      };
      line(g,u,ay,v,ay,'#b4c9d9',1.25,[3,4]);
      drawTime(u,times[0],'left');drawTime(v,times[1],'right');
      label(g,'圆心距',x,ay+17,'#bcd3e5',f);
      if(w>=330)label(g,'只采两端',x,ay-16,'#bcd3e5',f);
    }
    const by=y+Math.min(.26*h,76);
    const gap=clamp(w*.21,50,125);
    label(g,'A   '+Number(p.a.vx.toFixed(4))+' m/s',x-gap,by,tones[0],f,'center',650);
    label(g,'B   '+Number(p.b.vx.toFixed(4))+' m/s',x+gap,by,tones[1],f,'center',650);
    if(h>199){
      const caption=item.negative?'两端间距均大于 '+Number((p.a.r+p.b.r).toFixed(6))+' m':
        '帧内首次接触  '+(item.sol.ev.time*1000).toFixed(3)+' ms';
      label(g,caption,x,by+f*1.65,'#c8deef',f*.94);
    }
    g.restore();
  }
  function draw(stage,item,items){
    const canvas=stage.querySelector('canvas'),W=canvas.clientWidth,H=canvas.clientHeight;
    if(W<100||H<60)return;
    const dpr=clamp(window.devicePixelRatio||1,1,3);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    }
    const g=canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const C=camera(items,W,H), {X,Y,s,w,h,pad:{l,t}}=C;
    grid(g,C,W,H);
    const {sol,pos:p,negative}=item, ev=p.event;
    const instant=ev && Math.abs(p.t-ev.time)<1e-9;
    g.save();g.beginPath();g.rect(l,t,w,h);g.clip();
    if(item.base&&sol.c.id==='sweep'){
      if(!negative)magnifier(g,item,C,W,H);
      sweepDetails(g,item,C);
    }
    ['a','b'].forEach((k,i)=>{
      const start=sol.c[k],a=ev?ev.before[k]:p[k],b=p[k];
      line(g,X(start.x),Y(start.y),X(a.x),Y(a.y),tones[i],2,[8,6]);
      if(ev)line(g,X(a.x),Y(a.y),X(b.x),Y(b.y),tones[i],2,[8,6]);
    });
    if(ev){
      const length=instant?Math.max(w,h)*1.5:Math.min(w,h)*.21;
      const x=X(ev.cx),y=Y(ev.cy);
      line(g,x-length*ev.nx,y+length*ev.ny,x+length*ev.nx,y-length*ev.ny,
        instant?'#eef9ffec':'#def5ff77',instant?1.9:1.3,[3,5]);
      if(!instant)arc(g,x,y,3,'#f2fbffbb');
    }
    ['a','b'].forEach((k,i)=>{
      const d=p[k];paintDisc(g,X(d.x),Y(d.y),s*d.r,d.theta,i);
    });
    if(instant){
      const x=X(ev.cx),y=Y(ev.cy),D=Math.min(p.a.r,p.b.r)*s;
      for(const side of [-1,1]){
        const d=side<0?p.a:p.b, ax=X(d.x),ay=Y(d.y),dr=d.r*s;
        line(g,ax+side*.32*dr*ev.nx,ay-side*.32*dr*ev.ny,ax+side*dr*ev.nx,ay-side*dr*ev.ny,
          '#ffffffcb',1.5,[3,5]);
      }
      g.shadowColor='#fff';g.shadowBlur=7;arc(g,x,y,clamp(.065*D,2.1,5.6),'#ffffff');g.shadowBlur=0;
    }
    ['a','b'].forEach((k,i)=>{
      const d=p[k],x=X(d.x),y=Y(d.y),r=d.r*s;
      if(r<8)label(g,i?'B':'A',x,y+(i?18:-18),tones[i],12,'center',700);
      arrow(g,x,y,d.vx,d.vy,r,s,tones[i],C,i?p.a:p.b);
    });
    g.restore();
    const scale=stage.querySelector('.scale');
    const len=nice(Math.min(51,W*.083)/s);
    scale.style.setProperty('--bar',(len*s)+'px');scale.textContent=Number(len.toFixed(8))+' m';
  }
  window.AirPlot={draw};
})();
