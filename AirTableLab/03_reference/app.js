/* 04645 / 气垫台上的一撞 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),P=window.AirPhysics, presets=window.LAB_CASES;
  const keys=['m','r','x','y','vx','vy','w'];
  const units=['kg','m','m','m','m/s','m/s','rad/s'];
  const number=(v,n=6)=>Math.abs(v)<.5*10**(-n)?'0':Number(v.toFixed(n)).toString();
  const short=(v,n=3)=>Math.abs(v)>=10000?v.toExponential(3):number(v,n);
  const fixed=(v,n=3)=>Math.abs(v)>=100000?short(v,n):Math.abs(v)>=10000?number(v,0):(Math.abs(v)<.5*10**-n?0:v).toFixed(n);
  const fmtTime=t=>t.toFixed(6)+' s';
  const stages=[...document.querySelectorAll('.stage')];
  function preset(i){return {index:i,sol:P.solve(presets[i]),base:true}}
  let groups=[preset(2),preset(3)],active=0,dual=false,negative=false,t=groups[0].sol.ev.time;
  let playing=false,animation=null,previousStamp=null,toastTimer,logKey='';
  const current=()=>groups[active],fast=()=>groups[0].index===4;
  const duration=()=>groups[0].sol.c.duration;
  const visible=()=>dual?2:1;
  const probe=P.endpointProbe(presets[4],60);
  function say(msg){
    $('toast').textContent=msg;$('toast').hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3000);
  }
  function feedback(msg='',bad=false){
    $('feedback').textContent=msg;$('feedback').classList.toggle('error',bad);
  }
  function fill(node){
    node.style.setProperty('--fill',(100*(node.value-node.min)/(node.max-node.min))+'%');
  }
  function input(key,id,text,step){
    const [lo,hi]=P.limits[key];
    return '<input type="number" id="'+id+'" min="'+lo+'" max="'+hi+'" step="'+step+
      '" inputmode="decimal" aria-label="'+text+'" title="'+text+'（'+lo+' 至 '+hi+'）" required>';
  }
  function build(){
    $('presets').innerHTML=presets.map((c,i)=>'<button data-index="'+i+'"><b>0'+(i+1)+'</b>'+c.title+'</button>').join('');
    $('presets').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(i));
    $('coefficients').innerHTML=['e','mu'].map(k=>{
      const name=P.limits[k][2];
      return '<div class="coef"><label for="'+k+'">'+name+'</label><input type="range" id="'+k+
        'Range" min="0" max="1" step=".01" aria-label="'+name+'滑块">'+input(k,k,name,'.01')+'</div>';
    }).join('');
    $('inputs').innerHTML=keys.map((k,i)=>{
      const name=P.limits[k][2];
      return '<tr><th scope="row">'+name+' <small>'+units[i]+'</small></th>'+['a','b'].map(j=>
        '<td>'+input(k,j+'_'+k,'圆盘 '+j.toUpperCase()+' '+name+' '+units[i],k==='r'?'.01':'.1')+'</td>').join('')+'</tr>';
    }).join('');
    for(const k of ['e','mu']){
      $(k+'Range').oninput=()=>{$(k).value=Number($(k+'Range').value).toFixed(2);fill($(k+'Range'))};
      $(k).oninput=()=>{if(Number.isFinite($(k).valueAsNumber)){$(k+'Range').value=$(k).value;fill($(k+'Range'))}};
    }
    $('form').oninput=event=>{
      pause();event.target.removeAttribute('aria-invalid');feedback('参数待应用，图中仍为上次结果。');
    };
  }
  function populate(){
    const {sol}=current();
    for(const k of ['e','mu']){
      $(k).value=Number(sol.c[k].toFixed(2))===sol.c[k]?sol.c[k].toFixed(2):sol.c[k];
      $(k+'Range').value=sol.c[k];fill($(k+'Range'));
    }
    for(const j of ['a','b'])for(const key of keys)$(j+'_'+key).value=sol.c[j][key];
    $('form').querySelectorAll('[aria-invalid]').forEach(n=>n.removeAttribute('aria-invalid'));
    feedback();
  }
  function apply(event){
    event.preventDefault();pause();
    const cfg={...current().sol.c,e:$('e').valueAsNumber,mu:$('mu').valueAsNumber,a:{},b:{}};
    for(const j of ['a','b'])for(const key of keys)cfg[j][key]=$(j+'_'+key).valueAsNumber;
    let first;
    for(const node of $('form').querySelectorAll('input[type=number]')){
      const v=node.valueAsNumber;
      const bad=!(Number.isFinite(v)&&v>=Number(node.min)&&v<=Number(node.max));
      if(bad){node.setAttribute('aria-invalid','true');if(!first)first=node}
      else node.removeAttribute('aria-invalid');
    }
    try{
      const sol=P.solve(cfg),orig=presets[current().index];
      const base=cfg.e===orig.e&&cfg.mu===orig.mu&&['a','b'].every(j=>keys.every(k=>cfg[j][k]===orig[j][k]));
      if(negative&&!base){dual=negative=false;active=0}
      groups[active]={...current(),sol,base};t=0;sync();
      feedback(sol.ev?'已应用。跳至碰撞，或从头播放。':sol.reason+'。');
    }catch(e){feedback(e.message+'。原实验已保留。',true);if(first)first.focus()}
  }
  function select(i){
    pause();
    if(i===4||fast()){
      dual=negative=false;active=0;
      groups=[preset(i),preset(i===3?2:3)];
    }else groups[active]=preset(i);
    t=0;sync();showTab(false);
  }
  function toggle(){
    pause();
    if(fast()){
      if(!current().base){say('离散反例使用 05 的固定初值。请先点重置。');return}
      negative=dual=!dual;
      active=0;groups[1]=preset(4);
    }else{
      if(!dual){
        const g=groups[0];
        if(groups[1].index===4||groups[1].index===g.index&&groups[1].base&&g.base)
          groups[1]=preset([1,0,3,2][g.index]);
        if(g.base&&groups[1].base&&Math.floor(g.index/2)!==Math.floor(groups[1].index/2))groups[1]=preset([1,0,3,2][g.index]);
        dual=true;
      }else{dual=false;active=0}
    }
    sync();
  }
  function choose(i){
    if(i===active||!dual||negative)return;
    pause();active=i;sync();
  }
  function reset(){
    pause();groups[active]=preset(current().index);t=0;sync();feedback('已恢复预设。');
  }
  function showTab(log){
    $('form').hidden=log;$('log').hidden=!log;
    $('editTab').setAttribute('aria-pressed',String(!log));$('logTab').setAttribute('aria-pressed',String(log));
    logKey='';paint();
  }
  function sync(){
    document.body.classList.toggle('dual',dual);document.body.classList.toggle('high',fast());
    $('compare').setAttribute('aria-checked',String(dual));
    $('groups').hidden=!dual||negative;stages[1].hidden=!dual;
    $('fast').hidden=!fast();$('probe').setAttribute('aria-pressed',String(negative));
    $('probe').textContent=negative?'关闭 60 Hz 离散对照':'开启 60 Hz 离散对照';
    $('presets').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current().index)));
    for(let i=0;i<2;i++){
      $('group'+i).setAttribute('aria-pressed',String(i===active));
      $('group'+i).textContent=(i?'右组':'左组')+' · 0'+(groups[i].index+1)+(groups[i].base?'':' 已改');
      stages[i].querySelector('.tag').textContent=dual?(negative?(i?'帧末判重叠':'连续检测'):
        (i?'右':'左')+'组 0'+(groups[i].index+1)+(groups[i].index<2?' · e '+number(groups[i].sol.c.e,4):' · μ '+number(groups[i].sol.c.mu,4))):'';
    }
    const ev=current().sol.ev;
    $('jump').disabled=!ev;$('jump').title=ev?'跳至碰撞（J）':current().sol.reason;
    $('mark').hidden=!ev;
    if(ev)$('mark').style.left='calc('+ev.time/duration()*100+'% + '+(8-16*ev.time/duration())+'px)';
    populate();logKey='';paint();
  }
  function frame(i){
    const group=groups[i],sol=group.sol;
    if(negative&&i===1){
      const free=probe.freeAt(t);
      return {...group,negative:true,probe,pos:{...free,t,count:0,event:null,totals:P.totals(free)}};
    }
    return {...group,negative:false,pos:sol.at(t)};
  }
  function caption(item){
    if(item.negative){
      if(t>=duration()-1e-12)return probe.detected?'端点重叠':'漏检 · 0 次';
      return '只看两端';
    }
    const {sol,pos}=item;
    if(!sol.ev)return sol.reason;
    if(Math.abs(t-sol.ev.time)<1e-9)return '碰撞瞬间';
    if(pos.count)return '碰撞后';
    return t===0?'初始位置':'碰撞前';
  }
  const titles=['法向冲量','切向冲量','剩余滑移','总动能'],suffixes=['N·s','N·s','m/s','J'];
  function metrics(items){
    const out=titles.map((title,k)=>{
      const values=items.map(({pos},i)=>{
        const e=pos.event,val=k===3?pos.totals.energy:e?[e.jn,e.jt,e.slip][k]:null;
        return '<div class="readout">'+(dual?'<em>'+(i?'右':'左')+'</em>':'')+
          (val===null?'—':fixed(val).replace('-','−'))+'<small>'+suffixes[k]+'</small></div>';
      });
      return '<div class="measure">'+title+values.join('')+'</div>';
    }).join('');
    if($('metrics').innerHTML!==out)$('metrics').innerHTML=out;
  }
  function report(item){
    if($('log').hidden)return;
    const e=item.pos.event,key=[active,item.index,item.pos.count,negative].join('/');
    if(key===logKey)return;
    logKey=key;$('log').scrollTop=0;
    if(!e){
      $('log').innerHTML='<div class="empty"><b>当前 0 次碰撞</b><p>'+
        (item.sol.ev?'向前播放或点击「跳至碰撞」查看事件。':item.sol.reason+'。')+'</p></div>';return;
    }
    const a=e.pre,b=e.post;
    const row=(name,x,y)=>'<tr><th scope="row">'+name+'</th><td>'+number(x)+'</td><td>'+number(y)+'</td></tr>';
    const d=(k,title)=>['vx','vy','w'].map((v,i)=>row(title+' '+['vₓ (m/s)','vᵧ (m/s)','ω (rad/s)'][i],e.before[k][v],e.after[k][v])).join('');
    const vec=(x,y)=>'('+number(x)+', '+number(y)+')';
    const phrase=Math.abs(e.slip0)<1e-9?'碰前无切向滑移。':Math.abs(e.slip)<1e-9?'接触点滑移已消除。':'接触点仍有切向滑移。';
    let body='<h3>'+(dual?(active?'右组':'左组')+' · ':'')+'1 次碰撞　'+e.time.toFixed(9)+' s</h3>'+
      '<p class="report">'+phrase+'总动能减少 '+number(a.energy-b.energy)+' J。</p>'+
      '<table><thead><tr><th>物理量</th><th>碰前</th><th>碰后</th></tr></thead><tbody>'+
      d('a','A')+d('b','B')+row('法向速度¹',e.vn,e.vn1)+row('滑移 (m/s)',e.slip0,e.slip)+
      row('Pₓ (kg·m/s)',a.px,b.px)+row('Pᵧ (kg·m/s)',a.py,b.py)+row('L (kg·m²/s)',a.L,b.L)+
      row('动能 (J)',a.energy,b.energy)+'</tbody></table>'+
      '<h3>B 所受冲量</h3><p>法向 '+number(e.jn)+' N·s　切向 '+number(e.jt)+' N·s<br>切向上限 '+number(e.bound)+' N·s<br>'+
      '接触点 '+vec(e.cx,e.cy)+' m<br>法线 n = '+vec(e.nx,e.ny)+'<br>切向 t = '+vec(e.tx,e.ty)+'</p>'+
      '<p>¹ 接触点 B 相对 A 的有符号法向速度，单位 m/s。L 关于固定原点，含自转。</p>';
    if(negative)body+='<p class="report">右图仅采两端，圆心距 '+probe.times.map(x=>number(x.distance)).join(' → ')+' m，均大于半径和 0.1 m，未触发冲量。</p>';
    $('log').innerHTML=body;
  }
  function paint(){
    const items=groups.slice(0,visible()).map((v,i)=>frame(i));
    items.forEach((it,i)=>{
      const st=stages[i],title=caption(it);
      st.dataset.tone=it.negative?'miss':'normal';
      st.querySelector('.status').textContent=title;st.querySelector('time').textContent=fmtTime(t);
      st.querySelector('canvas').setAttribute('aria-label',it.sol.c.title+'，'+title+'，'+fmtTime(t));
      window.AirPlot.draw(st,it,items);
    });
    $('timeline').value=Math.round(t/duration()*100000);
    $('timeline').setAttribute('aria-valuetext',fmtTime(t));
    $('timeline').classList.toggle('at-hit',!!current().sol.ev&&Math.abs(current().sol.ev.time-t)<1e-9);
    fill($('timeline'));$('stamp').textContent=fmtTime(t)+' / '+fmtTime(duration());
    metrics(items);report(items[active]);
  }
  function playButton(){
    const text=playing?'暂停':'播放';
    $('play').title=text+'（空格）';$('play').setAttribute('aria-label',text);
    $('play').querySelector('use').setAttribute('href',playing?'#stop':'#go');
  }
  function pause(){
    if(animation!==null)cancelAnimationFrame(animation);
    playing=false;animation=null;previousStamp=null;playButton();
  }
  function tick(now){
    if(!playing)return;
    if(previousStamp!==null)t+=Math.min((now-previousStamp)/1000,.1)*Number($('speed').value)/(fast()?120:1);
    previousStamp=now;
    if(t>=duration()){t=duration();pause()}
    paint();if(playing)animation=requestAnimationFrame(tick);
  }
  function play(){
    if(playing){pause();return}
    if(t>=duration()-1e-12)t=0;
    playing=true;playButton();paint();animation=requestAnimationFrame(tick);
  }
  function seek(value){
    pause();t=Math.max(0,Math.min(duration(),value));paint();
  }
  function advance(dir){
    const dt=1/(fast()?7200:60);
    let next=t+dir*dt;
    // Step onto the discontinuity first, even when it is between samples.
    for(let i=0;i<(negative?1:visible());i++){
      const e=groups[i].sol.ev;
      if(e&&(e.time-t)*dir>1e-12&&(next-e.time)*dir>=-1e-12)next=e.time;
    }
    seek(next);
  }
  function csvRecord(item,i){
    const {c}=item.sol,e=item.pos.event;
    if(!e)return null;
    const row={group:i?'right':'left',id:c.id,modified:+!item.base,time:e.time,e:c.e,mu:c.mu};
    for(const j of ['a','b'])for(const k of keys)row[j+'_'+k]=c[j][k];
    for(const k of ['cx','cy','nx','ny','tx','ty','jn','jt','jx','jy','bound','slip0','slip','vn','vn1'])row[k]=e[k];
    for(const j of ['a','b']){
      const d=e.after[j];row[j+'x1']=d.vx;row[j+'y1']=d.vy;row['omega_'+j]=d.w;
    }
    for(const k of ['px','py','L','energy']){row[k+'0']=e.pre[k];row[k]=e.post[k]}
    return row;
  }
  function save(){
    pause();
    const list=groups.slice(0,visible()).map((_,i)=>csvRecord(frame(i),i)).filter(Boolean);
    if(!list.length){say('暂无碰撞记录。请先播放至碰撞，或点击「跳至碰撞」。');return}
    const columns=Object.keys(list[0]);
    const rows=[columns.join(','),...list.map(r=>columns.map(k=>typeof r[k]==='number'?number(r[k],12):r[k]).join(','))];
    const blob=new Blob(['\ufeff'+rows.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);
    link.download='AirTableLab-'+list.map(o=>o.id).join('-')+'.csv';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
    say('已生成 '+list.length+' 条碰撞记录。');
  }
  build();
  $('compare').onclick=toggle;$('probe').onclick=toggle;
  $('group0').onclick=()=>choose(0);$('group1').onclick=()=>choose(1);
  $('editTab').onclick=()=>showTab(false);$('logTab').onclick=()=>showTab(true);
  $('form').onsubmit=apply;$('reset').onclick=reset;$('save').onclick=save;
  $('play').onclick=play;$('back').onclick=()=>advance(-1);$('step').onclick=()=>advance(1);
  $('rewind').onclick=()=>{seek(0);play()};
  $('jump').onclick=()=>{if(current().sol.ev)seek(current().sol.ev.time)};
  $('timeline').oninput=()=>seek(duration()*$('timeline').valueAsNumber/100000);
  $('guide').onclick=()=>{pause();$('info').showModal()};$('closeInfo').onclick=()=>$('info').close();
  document.addEventListener('keydown',ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.altKey||$('info').open||ev.target.closest('select,input,textarea'))return;
    const key=ev.key.toLowerCase(),acts={arrowleft:'back',arrowright:'step',r:'rewind',j:'jump',' ':'play'};
    if(key===' '&&ev.target.closest('button'))return;
    if(acts[key]){ev.preventDefault();$(acts[key]).click()}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('resize',paint);
  new ResizeObserver(()=>paint()).observe($('plots'));
  sync();
})();
