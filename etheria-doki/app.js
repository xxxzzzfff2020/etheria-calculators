const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const D=window.GUIDE_DATA, H=Object.fromEntries(D.heroes.map(h=>[h.id,h]));
const I=Object.fromEntries((D.imprints||[]).map(i=>[i.id,i]));
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const detailIcon=path=>window.GUIDE_ICONS[path];
function modal(html){
  const dialog=$('#dialog');
  $('#dialogContent').innerHTML=html;
  dialog.classList.toggle('wide',Boolean(dialog.querySelector('.damage-status-grid')));
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
}
function dialogHead(title){
  return '<div class="dialoghead"><h2 id="dialogTitle">'+esc(title)+'</h2><button type="button" data-close aria-label="关闭">✕</button></div>';
}
function download(blob,filename){
  const url=URL.createObjectURL(blob), link=document.createElement('a');
  link.href=url; link.download=filename;
  document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
let toastTimer;
function toast(message){
  const node=$('#toast');
  node.textContent=message; node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>node.classList.remove('show'),3500);
}
function theme(light){
  document.documentElement.dataset.theme=light?'light':'dark';
  $('#themeToggle').textContent=light?'深色模式':'浅色模式';
}
try{theme(localStorage.getItem('etheria-taptap-theme')==='light');}catch(e){theme(false);}
$('#themeToggle').onclick=()=>{
  const light=document.documentElement.dataset.theme!=='light';
  theme(light);
  try{localStorage.setItem('etheria-taptap-theme',light?'light':'dark');}catch(e){}
};

(function(root){
 'use strict';
 const finite=(v,name,min=0,max=1e9)=>{v=Number(v);if(!Number.isFinite(v)||v<min||v>max)throw Error(name+'超出有效范围');return v;};
 const clone=x=>JSON.parse(JSON.stringify(x));
 function rng(seed){let a=Number(seed)>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
 function doki(c){
  const max=finite(c.max,'最高速度',1,2000),level=finite(c.level,'S3 等级',1,5),s2=finite(c.s2,'S2 等级',1,5);
  if(!Array.isArray(c.allies)||c.allies.length<2||c.allies.length>4)throw Error('请选择 2～4 个队友');
  if(!Number.isInteger(level)||!Number.isInteger(s2))throw Error('技能等级须为整数');finite(c.seed,'随机种子',0,4294967295);
  const casterSpeed=c.manual?finite(c.casterSpeed??max,'多琪速度',1,max):max;
  const random=rng(c.seed),cap=s2>=4?12:s2>=2?10:8,perSpeed=s2>=3?3:2.5,pull=level>=2?12:10,count=level>=4?8:6;
  const units=c.allies.map((x,i)=>{const speed=finite(x.speed,'队友速度',1,2000),stacks=finite(x.stacks||0,'已有数据流',0,cap);if(!Number.isInteger(stacks))throw Error('数据流层数须为整数');if(speed>max)throw Error('队友初始速度不能超过全场最高速度');return {hero:Number(x.hero),index:i,speed,stacks,initialStacks:stacks,initial: c.manual?finite(x.meter,'施放前行动条',0,300):100*speed/max,meter:c.manual?Number(x.meter):100*speed/max,pulls:0};});
  if(new Set(units.map(x=>x.hero)).size!==units.length||units.some(x=>x.hero===30051))throw Error('队友不能重复，也不能再次选择多琪');
  const stages=[{label:'S3 施放前',units:clone(units),caster:100,ties:[]}];
  for(let k=0;k<count;k++){
   const low=Math.min(...units.map(x=>x.meter)),ties=units.filter(x=>Math.abs(x.meter-low)<1e-9),u=ties[Math.floor(random()*ties.length)];
   u.meter+=pull;u.pulls++;if(u.stacks<cap){u.stacks++;u.speed+=perSpeed;}
   stages.push({label:'第 '+(k+1)+' 次拉条',target:u.index,ties:ties.length>1?ties.map(x=>x.index):[],units:clone(units),caster:100});
  }
  const afterPull=clone(units);
  if(c.post!==false){for(const u of units)u.meter+=10*u.speed/max;stages.push({label:'多琪回合结束 · 自然推进',units:clone(units),caster:10*casterSpeed/max,ties:[]});}
  for(const u of units){u.equivalent=u.meter*max/100/(c.post!==false?1.1:1);u.overflow=Math.max(0,u.meter-100);u.readyTicks=Math.max(0,Math.ceil((100-u.meter)*45*max/100/u.speed-1e-9));}
  // Project each ally's next turn. No subsequent skills, shells, deaths or counters.
  // Engine: ready units use largest AP; otherwise each tick adds speed. Every turn ends with 4.5 ticks.
  const sim=units.map(u=>({...u,done:false}));sim.push({index:-1,meter:c.post!==false?10*casterSpeed/max:0,speed:casterSpeed,done:false});
  const priority=sim.map(x=>({index:x.index,key:random()})).sort((a,b)=>a.key-b.key).map(x=>x.index),order=[];let elapsed=0;
  for(let guard=0;guard<200&&order.length<units.length;guard++){
   let ready=sim.filter(x=>x.meter>=100-1e-9);
   if(!ready.length){const ticks=Math.max(1,Math.min(...sim.map(x=>Math.ceil((100-x.meter)*45*max/100/x.speed-1e-9))));elapsed+=ticks;for(const x of sim)x.meter+=ticks*x.speed/(45*max)*100;ready=sim.filter(x=>x.meter>=100-1e-9);}
   ready.sort((a,b)=>b.meter-a.meter||priority.indexOf(a.index)-priority.indexOf(b.index));const actor=ready[0];
   if(actor.index>=0&&!actor.done){order.push({index:actor.index,ticks:elapsed,meter:actor.meter,tied:ready.filter(x=>Math.abs(x.meter-actor.meter)<1e-9).length>1});actor.done=true;}
   actor.meter=0;for(const x of sim)x.meter+=10*x.speed/max;elapsed+=4.5;
  }
  return {units,stages,afterPull,order,count,pull,cap,perSpeed,manual:!!c.manual,max,post:c.post!==false,cd:level===5?4:5};
 }
 function damage(c){
  const n=(k,min=0,max=1e9)=>finite(c[k]??0,k,min,max),pct=k=>n(k,-100,10000)/100;
  const base=n('attack')*n('attackRate',0,10000)/100+n('hp')*n('hpRate',0,10000)/100+n('defence')*n('defenceRate',0,10000)/100+n('flat');
  const effective=Math.max(0,n('enemyDef')*(1-n('defBreak',0,100)/100)*(1-n('ignore',0,100)/100)+n('defExtra',-1e6,1e6));
  const mitigation=1/(effective*0.001+1.05),crit=n('critDamage',100,2000)/100,chance=n('critChance',0,100)/100;
  const common=(1+pct('damageRate'))*(1+pct('sufferRate'))*n('affinity',0,10)*(1+pct('totalDamage'))*(1+pct('totalSuffer'))*(1+pct('pvpDamage')+pct('pvpSuffer'))*(1+pct('skillDamage')+pct('skillSuffer'));
  const critGroup=1+pct('critBonus')+pct('critSuffer');if(common<0||critGroup<0||1+pct('pvpDamage')+pct('pvpSuffer')<0||1+pct('skillDamage')+pct('skillSuffer')<0)throw Error('增减伤乘区不能小于零');
  const normal=Math.max(0,base*common*mitigation+n('postFlat',-1e8,1e8)),critical=Math.max(0,base*common*crit*critGroup*mitigation+n('postFlat',-1e8,1e8));
  const hits=n('hits',1,50);if(!Number.isInteger(hits))throw Error('段数须为整数');
  const shield=n('shield'),round=x=>Math.floor(x+0.5),total=x=>round(x)*hits;
  const bounds=x=>({nominal:total(x),low:total(x*.95),high:total(x*1.05),hpLoss:Math.max(0,total(x)-shield)});
  return {base,effective,mitigation,common,normal:bounds(normal),critical:bounds(critical),expected:(normal*(1-chance)+critical*chance)*hits,critMultiplier:crit,hits,shield};
 }
 function reverseDoki(c,{index=1,before=-1,min=1,max=Math.ceil(c.max)-1,step=1}={}){
  if(c.manual)throw Error('反推配速需关闭自定义行动条，使用多琪一速的开场模型');
  if(!Number.isInteger(index)||!c.allies[index])throw Error('请选择待求速度的队友');
  if(before!==-1&&(!Number.isInteger(before)||!c.allies[before]||before===index))throw Error('请选择另一名队友作为先后目标');
  finite(min,'最低速度',1,c.max);finite(max,'最高速度',min,c.max);if(![1,.5,.1].includes(step))throw Error('扫描步长无效');
  if(max>=c.max)throw Error('待求速度必须低于多琪一速');
  if(c.allies.some((u,i)=>i!==index&&u.speed>=c.max))throw Error('固定队友速度必须低于多琪，才能保证多琪先动');
  const bands=[];let last=null,checked=0;
  for(let k=0;k<=Math.floor((max-min)/step+1e-8);k++){
   const speed=Math.round((min+k*step)*10)/10,allies=clone(c.allies);allies[index].speed=speed;const r=doki({...c,allies});checked++;
   const position=r.order.findIndex(u=>u.index===index),pass=before===-1?position===0:position<r.order.findIndex(u=>u.index===before);
   if(!pass){last=null;continue;}
   const u=r.units[index],uncertain=r.stages.some(s=>s.ties.length)||r.order.some(x=>x.tied),signature=[u.pulls,u.stacks,uncertain].join(':');
   if(last&&last.signature===signature&&Math.abs(last.max+step-speed)<1e-7){last.max=speed;last.count++;}
   else{last={min:speed,max:speed,count:1,pulls:u.pulls,stacks:u.stacks,uncertain,signature};bands.push(last);}
  }
  return {bands,checked,index,before,step,min,max,seed:c.seed};
 }
 root.GVGCalc={doki,damage,reverseDoki};
})(typeof window!=='undefined'?window:globalThis);

(function(){
 const kind="doki", storageKey="etheria-taptap-"+kind+"-v1";
 const defaults={max:400,casterSpeed:400,level:5,s2:5,seed:42,manual:false,post:true,allies:[{hero:30151,speed:260,stacks:0,meter:65},{hero:30851,speed:300,stacks:0,meter:75},{hero:31451,speed:280,stacks:0,meter:70},{hero:32601,speed:310,stacks:0,meter:77.5}],count:3};
 let cfg=clone(defaults),result=null,stage=0,timer=null,dokiMode="forward";
 const fmt=(n,d=2)=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:d});
 const input=(id,label,value,min=0,max=1000000,step='any')=>`<label>${label}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" required value="${esc(value)}"></label>`;
 const select=(id,label,values,value)=>`<label>${label}<select id="${id}">${values.map(([v,t])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${t}</option>`).join('')}</select></label>`;
 const levelOptions=[1,2,3,4,5].map(x=>[x,'LV'+x]);
 const heroButton=(id,key)=>`<button type="button" class="calc-hero-btn" data-calc-hero="${key}"><img src="${H[id]?.icon||''}" alt=""><span>${esc(H[id]?.name||'选择角色')}</span><small>更换 ↗</small></button>`;
 function error(message){const e=$('#calcError');if(e){e.textContent=message||'';e.hidden=!message;}}
 function stop(){if(timer)clearInterval(timer);timer=null;const b=$('#dokiRun');if(b)b.textContent='▶ 执行拉条';}
 function picker(current,cb){let affinity=0;const options=[...new Map(D.heroes.filter(h=>h.affinity).map(h=>[h.affinity.id,h.affinity])).values()].sort((a,b)=>a.id-b.id);modal(dialogHead('选择角色')+`<div class="calc-hero-filters"><input id="calcHeroSearch" type="search" placeholder="搜索角色名字" aria-label="搜索角色"><div class="calc-affinity-filters" aria-label="按属性筛选"><button type="button" data-affinity-filter="0" aria-pressed="true">全部</button>${options.map(a=>`<button type="button" class="affinity-${a.id}" data-affinity-filter="${a.id}" aria-pressed="false"><span class="affinity-symbol"><span class="affinity-glyph" style="--affinity-icon:url('${detailIcon(a.icon)}')"></span></span>${esc(a.name)}</button>`).join('')}</div><label class="calc-choice"><input id="calcAdvancedOnly" type="checkbox">仅超链接</label></div><div class="calc-picker-grid" id="calcHeroGrid"></div>`);const fill=()=>{const q=$('#calcHeroSearch').value.trim(),advanced=$('#calcAdvancedOnly').checked;$('#calcHeroGrid').innerHTML=D.heroes.filter(h=>(kind!=='doki'||h.id!==30051)&&h.name.includes(q)&&(!affinity||h.affinity?.id===affinity)&&(!advanced||h.affinity?.advanced)).map(h=>`<button data-ch="${h.id}" aria-pressed="${h.id===current}"><img src="${h.icon}" alt="">${esc(h.name)}</button>`).join('')||'<p class="calc-note">没有符合条件的角色</p>';$$('[data-ch]').forEach(b=>b.onclick=()=>{$('#dialog').close();cb(Number(b.dataset.ch));});};fill();$('#calcHeroSearch').oninput=fill;$('#calcAdvancedOnly').onchange=fill;$$('[data-affinity-filter]').forEach(b=>b.onclick=()=>{affinity=Number(b.dataset.affinityFilter);$$('[data-affinity-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fill();});$('#calcHeroSearch').focus();}

 function validate(value){
  const c={...clone(defaults),...value};
  if(!Number.isInteger(c.count)||c.count<2||c.count>4||!Array.isArray(c.allies)||c.allies.length!==4)
    throw Error('队友配置无效');
  if(c.allies.some(x=>!x||!H[x.hero]||x.hero===30051))throw Error('参数包含不可选角色');
  if(c.reverse&&(!Number.isInteger(c.reverse.index)||c.reverse.index<0||c.reverse.index>=c.count||
     !Number.isInteger(c.reverse.before)||c.reverse.before< -1||c.reverse.before>=c.count||
     !Number.isFinite(c.reverse.min)||![1,.5,.1].includes(c.reverse.step)))delete c.reverse;
  GVGCalc.doki({...c,allies:c.allies.slice(0,c.count)});
  return c;
 }
 function getState(){return cfg;}
 function setState(next){stop();cfg=next;}
 function render(){stop();renderDoki();}
 function readDoki(){const old=clone(cfg);try{for(const k of ['max','level','s2','seed','count'])cfg[k]=Number($('#doki-'+k).value);cfg.manual=$('#doki-manual').checked;cfg.post=$('#doki-post').checked;if($('#doki-casterSpeed'))cfg.casterSpeed=Number($('#doki-casterSpeed').value);for(let i=0;i<cfg.count;i++){for(const k of ['speed','stacks','meter'])if($('#ally-'+i+'-'+k)&&!(dokiMode==='reverse'&&cfg.reverse?.index===i&&k==='speed'))cfg.allies[i][k]=Number($('#ally-'+i+'-'+k).value);}if(dokiMode==='reverse'&&cfg.reverse){const u=cfg.allies[cfg.reverse.index];u.speed=Math.min(u.speed,Math.max(1,cfg.max-1));}const r=GVGCalc.doki({...cfg,allies:cfg.allies.slice(0,cfg.count)});error('');persist();return r;}catch(e){cfg=old;error(e.message);return null;}}
 function renderDoki(){
  $('#main').innerHTML=`<div class="calc-page"><div class="calc-head"><img src="${H[30051].icon}" alt="多琪"><div><span class="eyebrow">TURN METER LAB / DOKI</span><h2>时序跃升 · 拉条模拟</h2><p>每一次，都重新寻找行动条最低的队友。</p></div></div><form id="dokiForm"><section class="calc-panel"><div class="calc-header-row"><h3>01 / 配置队伍</h3><span class="calc-scope">客户端逻辑模拟</span></div><div class="calc-controls">${input('doki-max','全场最高速度 / 默认多琪一速',cfg.max,1,2000)}${select('doki-count','其他队友数量',[[2,'2 个队友 · 3V3'],[3,'3 个队友 · 4V4'],[4,'4 个队友 · 5 人队']],cfg.count)}${select('doki-level','S3 · 时序跃升',levelOptions,cfg.level)}${select('doki-s2','S2 等级 · 决定数据流效果',levelOptions,cfg.s2)}</div>${cfg.manual?'<div class="calc-controls" style="margin-top:12px">'+input('doki-casterSpeed','多琪实际速度（自定义模式）',cfg.casterSpeed,1,cfg.max)+'</div>':''}<div class="calc-ally-grid" data-count="${cfg.count}">${cfg.allies.slice(0,cfg.count).map((u,i)=>`<div class="calc-ally">${heroButton(u.hero,i)}<div class="calc-ally-fields">${input('ally-'+i+'-speed','施放前实际速度',u.speed,1,2000)}${input('ally-'+i+'-stacks','已有数据流层数',u.stacks,0,12,1)}${cfg.manual?input('ally-'+i+'-meter','施放前行动条 %',u.meter,0,300):''}</div></div>`).join('')}</div><div class="calc-actions"><label class="calc-choice"><input type="checkbox" id="doki-manual" ${cfg.manual?'checked':''}>自定义施放前行动条</label><label class="calc-choice"><input type="checkbox" id="doki-post" ${cfg.post?'checked':''}>计入多琪回合结束推进</label><label class="calc-choice">随机种子 <input id="doki-seed" type="number" min="0" max="4294967295" step="1" value="${esc(cfg.seed)}" style="width:100px"></label></div><p class="calc-note" style="margin-top:12px">默认：多琪以全场最高速度首动，其他人尚未行动、无开局拉条。施放前行动条 = 队友速度 ÷ 最高速度。已有数据流的速度须已包含在输入值里。</p><div id="calcError" class="calc-error" role="alert" hidden></div><div class="calc-actions"><button type="submit" id="dokiRun" class="primary">▶ 执行拉条</button><button type="button" id="dokiStep">单步 →</button><button type="button" id="dokiFinish">查看最终结果</button><button type="button" id="dokiRestart">回到施放前</button></div></section></form><section class="calc-panel"><div class="calc-stage-head"><h3>02 / 行动轴</h3><strong id="dokiStage">施放前</strong></div><div class="calc-axis-wrap"><div class="calc-axis" id="dokiAxis"></div><div class="calc-axis-labels" id="dokiAxisLabels"></div></div><input type="range" class="calc-stage-bar" id="dokiTimeline" aria-label="模拟步骤" min="0" max="9" value="0"><div class="calc-log" id="dokiLog"></div><p class="calc-note" id="dokiStageHint" aria-live="polite"></p></section><section class="calc-panel"><h3>03 / 拉条结果与等效速度</h3><div id="dokiResults"></div><details><summary>查看公式与模拟边界</summary><div class="calc-formula">S3：LV1 6×10%；LV2–3 6×12%；LV4–5 8×12%。<br>行动条长度 = 全场最高速度 × 45；每逻辑步累加自身实际速度。<br>每次选择最低行动条；并列随机；拉条不截断 100% 溢出。<br>多琪回合结束：全员额外推进 4.5 步（= 0.1 × 实际速度 / 最高速度）。<br>参考截面等效速度 = 最终行动条比例 × 最高速度 ÷ ${cfg.post?'1.1':'1'}。</div><p class="calc-note">数据流每层加速：S2 LV1–2 为 2.5，LV3–5 为 3；层数上限依次 8 / 10 / 10 / 12 / 12。加速不追溯改写已经积累的行动条，只影响后续推进。</p><p class="calc-note">默认种子用于复现一次并列分支，不等于游戏战斗种子。自定义模式的等效速度仍以“最高速度首动截面”为参照；若施放时机不同，不能据此反推真实敌方面板。后续顺序按无技能干预推演，不计反击、智壳、禁拉条、冻结、初始行动条光环和敌方行动。</p></details></section>${sharing('doki')}</div>`;
  result=GVGCalc.doki({...cfg,allies:cfg.allies.slice(0,cfg.count)});stage=0;buildAxis();paintStage();bindSharing('doki');
  $('.calc-head').insertAdjacentHTML('afterend',`<nav class="doki-mode-tabs" aria-label="拉条计算方式"><button type="button" data-doki-mode="forward" aria-pressed="${dokiMode==='forward'}">正向模拟</button><button type="button" data-doki-mode="reverse" aria-pressed="${dokiMode==='reverse'}">反推配速</button></nav>`);
  $$('[data-doki-mode]').forEach(b=>b.onclick=()=>{stop();readDoki();dokiMode=b.dataset.dokiMode;renderDoki();});
  if(dokiMode==='reverse')renderReverse();

  $$('#dokiForm input,#dokiForm select').forEach(el=>el.addEventListener('change',()=>{stop();const r=readDoki();if(!r)return;result=r;stage=0;if(['doki-count','doki-manual'].includes(el.id))renderDoki();else{buildAxis();paintStage();}}));
  $$('[data-calc-hero]').forEach(b=>b.onclick=()=>{stop();const i=Number(b.dataset.calcHero);picker(cfg.allies[i].hero,id=>{if(id===30051||cfg.allies.slice(0,cfg.count).some((x,j)=>j!==i&&x.hero===id)){error('该角色已在队伍中，请选择其他角色。');return;}cfg.allies[i].hero=id;if(cfg.reverse?.index===i)cfg.reverse.min=H[id]?.detail?.stats?.speed_base||1;persist();renderDoki();});});
  $('#dokiForm').onsubmit=e=>{e.preventDefault();if(timer){stop();return;}const r=readDoki();if(!r)return;result=r;stage=0;buildAxis();paintStage();$('#dokiRun').textContent='Ⅱ 暂停';timer=setInterval(()=>{stage++;paintStage();if(stage>=result.stages.length-1)stop();},matchMedia('(prefers-reduced-motion: reduce)').matches?25:187.5);};
  $('#dokiStep').onclick=()=>{stop();if(!result)return;stage=Math.min(stage+1,result.stages.length-1);paintStage();};$('#dokiFinish').onclick=()=>{stop();const r=readDoki();if(!r)return;result=r;stage=r.stages.length-1;buildAxis();paintStage();};$('#dokiRestart').onclick=()=>{stop();stage=0;paintStage();};$('#dokiTimeline').oninput=e=>{stop();stage=Number(e.target.value);paintStage();};
 }
 function renderReverse(){
  cfg.reverse=cfg.reverse??{index:1,before:-1,min:H[cfg.allies[1].hero]?.detail?.stats?.speed_base||1,step:1};const q=cfg.reverse;if(q.index>=cfg.count)q.index=cfg.count-1;if(q.before===q.index||q.before>=cfg.count)q.before=-1;
  $$('.calc-page > section.calc-panel').forEach(s=>s.hidden=true);$('#dokiRun').closest('.calc-actions').hidden=true;
  const unknown=$('#ally-'+q.index+'-speed');unknown.disabled=true;unknown.value='';unknown.placeholder='待求';unknown.closest('label').insertAdjacentHTML('beforeend','<small class="calc-note">扫描后选择档位即可应用</small>');
  $('#dokiForm').insertAdjacentHTML('afterend',`<section class="calc-panel" id="reversePanel"><div class="calc-header-row"><h3>02 / 反推速度档位</h3><button type="button" id="reverseExample">示例：多琪394／弥瑟亚227</button></div><div class="calc-controls"><label>待求速度角色<select id="reverseIndex">${cfg.allies.slice(0,cfg.count).map((u,i)=>`<option value="${i}" ${q.index===i?'selected':''}>${esc(H[u.hero].name)}</option>`).join('')}</select></label><label>行动要求<select id="reverseBefore"><option value="-1" ${q.before===-1?'selected':''}>二速：在所有队友之前行动</option>${cfg.allies.slice(0,cfg.count).map((u,i)=>i===q.index?'':`<option value="${i}" ${q.before===i?'selected':''}>在${esc(H[u.hero].name)}之前</option>`).join('')}</select></label>${input('reverseMin','扫描最低速度（默认基础速度）',q.min,1,cfg.max-1)}<label>速度精度<select id="reverseStep">${[1,.5,.1].map(n=>`<option value="${n}" ${q.step===n?'selected':''}>${n} 点</option>`).join('')}</select></label></div><p class="calc-note">固定多琪和其余队友，扫描到多琪速度以下；当前为${cfg.manual?'自定义行动条，请先关闭该项':'多琪一速开场模型'}。按拉条次数与最终数据流层数分档，保留不连续区间。已有数据流对应的加速应已计入输入速度。</p><div class="calc-actions"><button type="button" class="primary" id="reverseRun">查找速度档位 ↗</button></div><div id="reverseResults" aria-live="polite"></div></section>`);
  $('#reverseIndex').onchange=e=>{q.index=Number(e.target.value);q.before=-1;q.min=H[cfg.allies[q.index].hero]?.detail?.stats?.speed_base||1;persist();renderDoki();};
  const clear=()=>{$('#reverseResults').innerHTML='<p class="calc-note">条件已更改，请重新查找。</p>';};
  for(const [id,key] of [['reverseBefore','before'],['reverseMin','min'],['reverseStep','step']])$('#'+id).onchange=e=>{q[key]=Number(e.target.value);persist();clear();};
  $('#dokiForm').addEventListener('input',clear);
  $('#reverseExample').onclick=()=>{stop();cfg={...clone(defaults),max:394,casterSpeed:394,count:2,reverse:{index:1,before:-1,min:112,step:1}};cfg.allies[0].speed=227;persist();renderDoki();};
  $('#reverseRun').onclick=async()=>{const button=$('#reverseRun');button.disabled=true;button.textContent='正在扫描…';await new Promise(resolve=>requestAnimationFrame(resolve));try{if(!readDoki())return;const limit=Math.floor((cfg.max-1e-7)/q.step)*q.step;const out=GVGCalc.reverseDoki({...cfg,allies:cfg.allies.slice(0,cfg.count)},{...q,max:limit});error('');const stable=out.bands.filter(v=>!v.uncertain),uncertain=out.bands.filter(v=>v.uncertain);const table=(bands,title)=>`<h4>${title}</h4><div class="calc-table-wrap"><table class="calc-table"><thead><tr><th>可行速度</th><th>吃到拉条</th><th>最终数据流</th><th>验证</th></tr></thead><tbody>${bands.map(v=>{const sample=Math.round((v.min+Math.floor((v.max-v.min)/q.step/2)*q.step)*10)/10;return `<tr><td><strong>${fmt(v.min)}${v.max===v.min?'':'～'+fmt(v.max)}</strong></td><td>${v.pulls} 次</td><td>${v.stacks} 层</td><td><button type="button" data-apply-speed="${sample}">应用 ${fmt(sample)} 并模拟</button></td></tr>`;}).join('')}</tbody></table></div>`;$('#reverseResults').innerHTML=`<p class="calc-note">已扫描 ${out.checked} 个速度点；精度 ${q.step}。仅约束已配置队友的先后，不代表能防止未输入的敌人插队。</p>${stable.length?table(stable,'无并列的可行档位'):''}${uncertain.length?table(uncertain,'存在并列 · 当前随机种子可行，先后需复核'):''}${!out.bands.length?'<p>当前条件下没有找到可行档位。</p>':''}<p class="calc-note">区间包含两端，以所选精度取值；未扫描的更小数位不作保证。并列档位不是概率或全随机分支保证，应用后可换种子复核。后续技能、智壳、敌人行动未参与推演。</p>`;$$('[data-apply-speed]').forEach(b=>b.onclick=()=>{cfg.allies[q.index].speed=Number(b.dataset.applySpeed);persist();dokiMode='forward';renderDoki();$('#dokiRun').click();});}catch(e){error(e.message);}finally{button.disabled=false;button.textContent='查找速度档位 ↗';}};
 }
 function buildAxis(){const limit=Math.max(120,Math.ceil(Math.max(...result.stages.flatMap(s=>s.units.map(u=>u.meter)))/20)*20);$('#dokiAxis').dataset.limit=limit;$('#dokiAxis').innerHTML=`<div class="threshold" style="left:${100/limit*100}%"><span>100% / 可行动</span></div><div class="calc-token caster" data-token="-1" style="top:8px;left:0"><img src="${H[30051].icon}" alt="多琪"><small>多琪</small><b>0%</b></div>`+result.units.map((u,i)=>`<div class="calc-token" data-token="${i}" style="top:${90+i*82}px;left:0"><img src="${H[u.hero].icon}" alt="${esc(H[u.hero].name)}"><small>${esc(H[u.hero].name)}</small><b>0%</b></div>`).join('');$('#dokiAxisLabels').innerHTML=`<span>0%</span><span>行动进度 →</span><span>${limit}%</span>`;$('#dokiTimeline').max=result.stages.length-1;$('#dokiLog').innerHTML=result.stages.map((s,i)=>`<button type="button" data-stage="${i}">${i===0?'施放前':s.target!=null?(i+' · '+esc(H[s.units[s.target].hero].name)):'回合结束'}${s.ties.length?' *':''}</button>`).join('');$$('[data-stage]').forEach(b=>b.onclick=()=>{stop();stage=Number(b.dataset.stage);paintStage();});}
 function paintStage(){if(!result||!$('#dokiAxis'))return;const s=result.stages[stage],limit=Number($('#dokiAxis').dataset.limit);$('#dokiStage').textContent=`${stage} / ${result.stages.length-1} · ${s.label}`;$('#dokiTimeline').value=stage;for(const u of s.units){const el=$(`[data-token="${u.index}"]`);el.style.left=u.meter/limit*100+'%';el.classList.toggle('active',s.target===u.index);el.querySelector('b').textContent=fmt(u.meter)+'%';}const caster=$('[data-token="-1"]');caster.style.left=s.caster/limit*100+'%';caster.querySelector('b').textContent=fmt(s.caster)+'%';$$('[data-stage]').forEach(b=>b.classList.toggle('active',Number(b.dataset.stage)===stage));$('#dokiStageHint').textContent=s.ties.length?'* 本次最低行动条并列：'+s.ties.map(i=>H[s.units[i].hero].name).join('、')+'，按种子随机选择。':'圆环头像共用同一条横轴；上下错位仅用于避免头像遮挡。';
  const final=stage===result.stages.length-1;$('#dokiResults').innerHTML=`<p class="calc-note">${final?'当前为最终结果。':'以下为完整 S3 的最终预测，动画正在展示中间步骤。'}${cfg.manual?' 自定义行动条：等效速度仅作参考截面对照。':''}</p><div class="calc-table-wrap"><table class="calc-table"><thead><tr><th>队友</th><th>拉条次数</th><th>S3 后行动条</th><th>${cfg.post?'回合结束后':'最终'}行动条 / 溢出</th><th>参考等效速度</th><th>实际速度 / 数据流</th></tr></thead><tbody>${result.units.map((u,i)=>`<tr><td><img src="${H[u.hero].icon}" alt="">${esc(H[u.hero].name)}</td><td>${u.pulls}</td><td>${fmt(result.afterPull[i].meter)}%</td><td>${fmt(u.meter)}% / +${fmt(u.overflow)}%</td><td><strong>${fmt(u.equivalent)}</strong></td><td>${fmt(u.speed)} / ${u.stacks} 层</td></tr>`).join('')}</tbody></table></div><div class="calc-facts"><span>预计队友下次行动：${result.order.map((x,i)=>(i+1)+'. '+H[result.units[x.index].hero].name+(x.tied?'（并列）':'')).join(' → ')}</span><span>S3 CD：${result.cd} 回合</span><span>总拉条：${result.count*result.pull}%</span></div><p class="calc-note">等效速度是未拉条单位在同一参考时刻达到相同行动条所需的速度，<em>不是装备面板速度</em>。后续顺序包含自然推进与数据流加速，未计入其他角色施放技能。</p>`;
 }

 function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(getState()));}
  catch(e){toast('浏览器无法保存参数，可以导出 JSON。');}
 }
 function sharing(){
  return '<div class="calc-actions"><button type="button" id="calcExport">导出参数</button><button type="button" id="calcImport">导入参数</button><button type="button" id="calcReset">恢复示例</button><input id="calcFile" type="file" accept=".json,application/json" hidden><span class="calc-note">参数保存在当前浏览器</span></div>';
 }
 function bindSharing(){
  $('#calcExport').onclick=()=>download(new Blob([JSON.stringify({type:'gvg-calculator',version:1,kind,config:getState()},null,2)],{type:'application/json'}),'etheria-'+kind+'.json');
  $('#calcImport').onclick=()=>$('#calcFile').click();
  $('#calcFile').onchange=async e=>{
   try{
    const file=e.target.files[0];
    if(!file)return;
    if(file.size>100000)throw Error('参数文件过大');
    const value=JSON.parse(await file.text());
    if(value.type!=='gvg-calculator'||value.version!==1||value.kind!==kind)throw Error('请选择对应计算器的参数文件');
    const next=validate(value.config);
    setState(next); persist(); render(); toast('已导入参数。');
   }catch(e){error(e.message);}
   finally{e.target.value='';}
  };
  $('#calcReset').onclick=()=>{setState(clone(defaults));persist();render();};
 }
 try{
   const saved=localStorage.getItem(storageKey);
   if(saved)setState(validate(JSON.parse(saved)));
 }catch(e){}
 render();
})();
