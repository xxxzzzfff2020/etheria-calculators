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





'use strict';
(function(root){
 const copy=x=>JSON.parse(JSON.stringify(x));
 const defaults={version:2,ownImprint:0,enemyImprint:0,ownImprintLevel:5,enemyImprintLevel:5,ownImprintActive:true,enemyImprintActive:true,ownImprintTurn:1,enemyImprintTurn:1,enemyImprintAttack:3000,ownComponents:{},enemyComponents:{},targetIsBoss:false,assumeTargetAlive:false,skillStacks:0,storedDamage:0,shellStacks:0,outOfTurn:false,hero:30151,enemyHero:33001,slot:3,level:5,attack:4700,hp:30000,defence:1500,speed:280,critChance:100,critDamage:430,enemyDef:1500,enemySpeed:280,enemyHp:40000,ownHpPct:100,enemyHpPct:100,shield:0,affinity:1,pvp:true,melee:0,fate:0,enemyFate:0,shell:0,shellLevel:2,shellActive:true,shellDamage:true,shellTarget:true,enemyShell:0,enemyShellLevel:2,enemyShellActive:true,shellPassive:0,enemyShellPassive:0,controlled:false,debuffCount:0,damageIndex:0,turnDamage:0,ownBuffs:[{key:'common_attack_up:1',active:true,stacks:1}],enemyBuffs:[],ownSets:[{id:19,tier:8,active:true},{id:40,tier:12,active:true},{id:61,tier:6,active:true}],enemySets:[]};
 const C=()=>root.GVG_DAMAGE_CATALOG,E=()=>root.GVG_DAMAGE_EFFECTS;
 function defenseDivisor(effectiveDefense){return 1.05+.001*Math.max(0,effectiveDefense);}
 function buffOptions(){const latest=new Map();for(const b of E().buffs){if(!latest.has(b.id)||b.level>latest.get(b.id).level)latest.set(b.id,b);}return [...latest.values()];}
 const findBuff=k=>{const b=E().buffs.find(x=>x.key===k);return b?buffOptions().find(x=>x.id===b.id):undefined;};
 function expr(x,v){if(typeof x==='number')return x;if(x?.var){if(!Number.isFinite(v[x.var]))throw Error('技能条件尚未接入：'+x.var);return v[x.var];}const a=expr(x.a,v),b=expr(x.b,v);switch(x.op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '^':return a**b;case 'min':return Math.min(a,b);case 'max':return Math.max(a,b);case 'floor':return Math.floor(a);default:throw Error('未知技能表达式');}}
 const varNames={attack:'战斗攻击',hp:'生命上限',hp_current:'当前生命',defence:'战斗防御',speed:'实际速度',enemy_hp:'目标生命上限',enemy_hp_current:'目标当前生命',enemy_speed:'目标实际速度',angerStacks:'怒震层数',targetMarkStacks:'目标遗言层数',shellStacks:'球手已有叠层',skillUses:'此前施放次数／特殊层数',storedDamage:'已储存伤害',skillDamageSum:'本次技能伤害合计',beastPower:'持有百兽威',punishmentMark:'目标已有诛恶'};
 function describe(x){if(typeof x==='number')return String(Math.round(x*10000)/10000);if(x.var)return varNames[x.var]||x.var;if(x.op==='floor')return '向下取整('+describe(x.a)+')';if(x.op==='min'||x.op==='max')return (x.op==='min'?'取较小值':'取较大值')+'('+describe(x.a)+'，'+describe(x.b)+')';return '('+describe(x.a)+' '+x.op+' '+describe(x.b)+')';}
 function skill(c){const s=C()[c.hero]?.[c.slot]?.levels[c.level-1];return s?.stackCases?{...s,hits:s.stackCases[Math.min(s.stackMax,Math.max(0,Math.floor(c.skillStacks||0)))]}:s;}
 const shellAdapters={54551:'厄鸦：仅本体回合外攻击后追击',54561:'天才球手：按此前已叠加次数读取伤害系数',54121:'怪盗喵：首段暴击后追击',54126:'怪盗喵：首段暴击后追击',54191:'风滚草：首段暴击后追击',54196:'风滚草：首段暴击后追击',54461:'启示录：角色暴击后触发真实间接伤害；附加段不能暴击，PVP减伤仅计算一次',54431:'伯爵：固定攻击另加，LV2 同时增加10%攻击',54511:'宝剑七：仅攻击处于控制状态的目标时生效',54521:'寅虎：仅本回合下一段伤害增伤；标记已消耗请关闭生效',54401:'匠：战斗防御固定增加700',54151:'缄默法则：开启代表行动后加攻已生效',54361:'白獠武者：行动后追击；已叠暴伤请在状态列表配置',54251:'黄昏骑士：先攻击，随后目标防御额外降低',54141:'白疾风：单独列出智壳伤害'};
 function calculate(c){
  const num=(key,min=0,max=1e8)=>{const v=Number(c[key]);if(!Number.isFinite(v)||v<min||v>max)throw Error('请检查 '+key+' 的范围');return v;};
  ['attack','hp','defence','speed','enemyDef','enemyHp','shield','turnDamage'].forEach(k=>num(k));['critChance','ownHpPct','enemyHpPct'].forEach(k=>num(k,0,100));num('shellStacks',0,5);if(!Number.isFinite(c.enemySpeed??280)||(c.enemySpeed??280)<0)throw Error('目标速度无效');if(!Number.isInteger(c.skillStacks??0)||(c.skillStacks??0)<0||(c.skillStacks??0)>100)throw Error('特殊技能叠层须为0～100的整数');if(!Number.isFinite(c.storedDamage??0)||(c.storedDamage??0)<0)throw Error('储存伤害无效');num('critDamage',100,2000);num('melee',0,20);num('affinity',0,2);num('debuffCount',0,30);num('damageIndex',0,100);num('fate',0,5);num('enemyFate',0,5);num('shellPassive',-100,100);num('enemyShellPassive',-100,100);
  const sk=skill(c);if(!sk||sk.status==='unsupported')throw Error((sk?.issues||['技能资料缺失']).join('；'));
  const fullCombo=c.assumeTargetAlive===true;const warnings=[],audit=[],a={},d={};if(fullCombo)warnings.push('完整连段模式：假定目标持续存活，伤害条件中的目标生命最低保留1点；用于比较完整连段，不代表该血量目标实际能承受全部攻击。');if(sk.status==='noDamage')warnings.push(sk.passive?'该技能是被动／触发技能；零直接伤害不代表实战无输出，其触发效果未自动回放。':'此技能没有已接入的直接伤害段，增益和治疗请另行设置。');
  if(sk.modelNote)warnings.push(sk.modelNote);
  const add=(bag,p,v)=>{if(!bag[p])bag[p]=[];bag[p].push(v);},sum=(bag,p)=>(bag[p]||[]).reduce((s,x)=>s+x,0),product=(bag,p,minus=false)=>(bag[p]||[]).reduce((s,x)=>s*(minus?1-x:1+x),1);
  for(const [list,bag,label] of [[c.ownBuffs,a,'我方'],[c.enemyBuffs,d,'敌方']]){
   if(!Array.isArray(list)||list.length>100)throw Error('状态列表无效');const seen=new Set();
   for(const entry of list){if(!entry.active)continue;const b=findBuff(entry.key);if(!b)throw Error('状态不存在');if(seen.has(b.id))throw Error(label+'同名状态不能重复添加，请调整层数');seen.add(b.id);if(!b.ready)throw Error(b.name+'：动态条件尚未接入，请停用该项后计算');if(!Number.isInteger(entry.stacks)||entry.stacks<1||entry.stacks>(b.maxStacks||1))throw Error(b.name+'叠层数无效');for(const p of b.props)add(bag,p.prop,p.value*entry.stacks);audit.push(label+' · '+b.name);}
  }
  const imprints={};
  for(const [side,bag,label] of [['own',a,'我方'],['enemy',d,'敌方']]){
   const id=c[side+'Imprint']??0,lv=c[side+'ImprintLevel']??5;
   if(!Number.isInteger(lv)||lv<0||lv>5)throw Error('刻影等级须为0～5');
   const imp=root.GUIDE_DATA.imprints?.find(x=>x.id===id);if(id&&!imp)throw Error('刻影不存在');
   if(imp&&c[side+'ImprintActive']!==false){imprints[side]={...imp,effect:imp.levels[lv]};audit.push(label+'刻影 · '+imp.name+' LV'+lv+'（各段按条件判断）');if(id===2){const turn=c[side+'ImprintTurn']??1;if(!Number.isInteger(turn)||turn<1||turn>100)throw Error('收债人回合须为1～100的整数');}if([6,7,8].includes(id))warnings.push(label+imp.name+'：治疗、抵抗或拉条不在本次单技能伤害回放范围内，未增加直接伤害修正。');}
   const values=c[side+'Components']??{};if(typeof values!=='object'||Array.isArray(values))throw Error('元件汇总无效');
   for(const field of root.GUIDE_DATA.componentFields||[]){const value=Number(values[field.key]??0);if(!Number.isFinite(value)||value<0||value>(field.negative?100:1000))throw Error(label+field.name+'数值无效');if(value){add(bag,field.prop,(field.negative?-1:1)*value/100);audit.push(label+'元件 · '+field.name+' '+value+'%');}}
  }
  function imprintProps(side,vars,critical){const out={},v=imprints[side];if(!v)return out;const own=side==='own',local=own?vars:{...vars,hp:vars.enemy_hp,hp_current:vars.enemy_hp_current};
   if(v.id===2&&(c[side+'ImprintTurn']??1)<3||v.id===3&&local.hp_current/local.hp<.9||v.id===4&&!critical)return out;
   for(const p of v.effect.props){if(own?!p.prop.startsWith('damage_'):!p.prop.startsWith('suffer_'))continue;add(out,p.prop,expr(p.expr,local));}return out;
  }
  function fate(id,rank,bag,label){if(rank<5)return;const f=E().fates[id];if(!f){warnings.push(label+'命座数据缺失');return;}for(const p of f.props||[]){if(p.type===40)add(bag,'damage_rate_add',p.value);if(p.type===43)add(bag,'suffer_rate_add',p.value);}audit.push(label+'命座5：'+f.text);}
  fate(c.hero,c.fate,a,'我方');fate(c.enemyHero,c.enemyFate,d,'敌方');
  let shellFlat=0,enemyShellFlat=0,shellAtkPct=0;
  if(c.shellActive){if(c.shell===54431){shellFlat=c.shellLevel===2?1200:1000;shellAtkPct=c.shellLevel===2?.1:0;add(a,'attack_rate',shellAtkPct);add(a,'attack_add',shellFlat);}if(c.shell===54401)add(a,'defence_add',700);if(c.shell===54151)add(a,'attack_rate',c.shellLevel===2?.3:.2);if(c.shell===54511&&c.controlled)add(a,'damage_rate_add',c.shellLevel===2?.5:.4);}
  if(c.enemyShellActive&&c.enemyShell===54401){enemyShellFlat=700;add(d,'defence_add',700);}
  if(c.shellPassive)add(a,'damage_rate_add',c.shellPassive/100);if(c.enemyShellPassive)add(d,'suffer_rate_add',-c.enemyShellPassive/100);
  if(c.pvp&&c.melee)add(a,'damage_rate_add',c.melee*.2);
  const attack=Math.max(0,c.attack*(1+sum(a,'attack_rate'))+sum(a,'attack_add')),hp=Math.max(0,c.hp*(1+sum(a,'hp_rate'))+sum(a,'hp_add')),defence=Math.max(0,c.defence*(1+sum(a,'defence_rate'))+sum(a,'defence_add'));
  const fixedDefense=c.enemyFixedDefense??0;
  const penetrationOffset=c.penetrationOffset??0;
  if(![fixedDefense,penetrationOffset].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e8))throw Error('固定防御修正值无效');
  const enemyDef=Math.max(0,c.enemyDef*(1+sum(d,'defence_rate'))+sum(d,'defence_add')+fixedDefense),enemyHp=Math.max(0,c.enemyHp*(1+sum(d,'hp_rate'))+sum(d,'hp_add'));
  const critDamage=Math.max(1,c.critDamage/100+sum(a,'crit_damage_add')),chance=Math.min(1,Math.max(0,c.critChance/100+sum(a,'crit_add')));
  function setList(list){if(!Array.isArray(list)||list.length>3)throw Error('每方最多配置3个矩阵');const seen=new Set();for(const s of list){if(seen.has(s.id))throw Error('同一矩阵请只配置一个激活档位');seen.add(s.id);const m=root.GUIDE_DATA.matrices.find(x=>x.id===s.id);if(!m?.tiers.some(t=>t.n===s.tier))throw Error('矩阵档位无效');}return list.filter(s=>s.active);}
  const ownSets=setList(c.ownSets),enemySets=setList(c.enemySets),has=(ls,id,n)=>ls.some(s=>s.id===id&&s.tier>=n);
  for(const s of [...ownSets,...enemySets])if([13,35].includes(s.id)&&s.tier>=8)warnings.push(root.GUIDE_DATA.matrices.find(m=>m.id===s.id).name+'的动态附加效果尚未计入；已有面板属性保留');
  const passiveLevel=c.passiveLevel??5;
  if(!Number.isInteger(passiveLevel)||passiveLevel<1||passiveLevel>5)throw Error('被动等级须为1～5');
  const enemyPassiveLevel=c.enemyPassiveLevel??5;
  if(!Number.isInteger(enemyPassiveLevel)||enemyPassiveLevel<1||enemyPassiveLevel>5)throw Error('敌方被动等级须为1～5');
  if(c.hero===30801||c.enemyHero===30801){
    const stacks=def=>Math.min(10,Math.floor(def/500));
    if(c.hero===30801)add(a,'damage_rate_add',stacks(c.attackEntryDef??c.defence)*(passiveLevel===5?.09:.06));
    if(c.enemyHero===30801)add(d,'suffer_rate_add',-stacks(c.enemyEntryDef??c.enemyDef)*(enemyPassiveLevel===5?.07:.05));
    audit.push('行刑式按入场防御每500点计一档，上限10档');
  }
  let dmgMul=product(a,'damage_rate_add'),sufMul=product(d,'suffer_rate_add');
  if(has(ownSets,11,8))dmgMul*=1.25;if(has(ownSets,30,12))dmgMul*=1+Math.min(6,c.debuffCount)*.06;
  const spring=enemySets.find(s=>s.id===2);if(spring?.tier>=8)sufMul*=spring.tier>=12?.75:.9;if(has(enemySets,37,12))sufMul*=.8;
  const slotDefProp=c.slot===1?'first_skill_suffer_total_rate_add':c.slot===3?'final_skill_suffer_total_rate_add':'';
  const slotProp=c.slot===1?'first_skill_damage_total_rate_add':c.slot===3?'final_skill_damage_total_rate_add':'';
  let common=dmgMul*sufMul*(1+sum(d,'suffer_total_rate_add'))*c.affinity;
  if(c.pvp)common*=.7*(1+sum(a,'pvp_damage_total_rate_add')+sum(d,'pvp_suffer_total_rate_add'));
  const pve=c.pvp?1:1+sum(a,'pve_damage_total_rate_add');
  const boss=c.targetIsBoss?1+sum(a,'boss_damage_total_rate_add'):1;
  const turn=1+sum(a,c.outOfTurn?'damage_rate_outside_turn_add':'damage_rate_inside_turn_add');
  const directConditions=pve*boss*turn;
  if(sum(a,'profession_effect_rate')||sum(d,'profession_effect_rate'))warnings.push('刻影效果已记录；客户端资料未确认各刻影的放大规则，本项暂未参与估算。');
  if(c.hero===32901&&c.slot===3&&(!Number.isFinite(c.otherTargetDamage??0)||(c.otherTargetDamage??0)<0))throw Error('其他目标伤害合计须为非负数');
  let imprintShield=0;if(imprints.enemy?.id===5){const atk=Number(c.enemyImprintAttack??3000);if(!Number.isFinite(atk)||atk<0||atk>1e8)throw Error('天启者攻击无效');imprintShield=expr(imprints.enemy.effect.shieldExpr,{attack:atk});audit.push('敌方天启者额外护盾 '+imprintShield);}
  const passiveIgnore=c.hero===30151?.75:c.hero===32451&&defence>enemyDef?(passiveLevel===5?.6:.45):0;
  const ignore=Math.max(0,product(a,'ignore_defence_add',true)*(1-passiveIgnore));
  const shellInfo=root.GVG_SHELL_DAMAGE[c.shell]?.levels[c.shellLevel-1];
  const shellEnabled=!!(c.shell&&c.shellActive&&c.shellDamage&&c.shellTarget);
  if(shellEnabled&&shellInfo?.status==='unsupported'&&c.shell!==54461)warnings.push('该智壳伤害分支尚未接入，单独伤害显示待核对');
  const shellHits=shellEnabled&&shellInfo?.status==='ready'?shellInfo.hits:[];
  const revelation=shellEnabled&&c.shell===54461?E().revelation[c.shellLevel-1]:null;
  let revelationCount=0;const heroHits=sk.hits.flatMap(h=>[{...h,source:'hero'},...(revelation&&!h.noCrit&&revelationCount++<revelation.roundLimit?[{...revelation[c.pvp?'pvp':'pve'],source:'shell',revelation:true}]:[])]);
  if(c.shellActive&&c.shell===54571)warnings.push('萤灯使者的三次受击计数、拉条及萤灯护盾需要完整对局状态。');
  if(c.shellActive&&c.shell===54591)warnings.push('熔钢斗士的终极技能累计增生命请计入面板生命。');
  if(c.shellActive&&c.shell===54601)warnings.push('幻影之狐仅估算主目标追击；幻象的净化、转移拦截及易伤留待对局回放。');
  if(shellEnabled&&c.shell===54581)warnings.push('蔷薇螳螂仅按当前主目标本次技能的实际扣血计算；群攻副目标、主目标阵亡后的触发及额外回合留待实机核对。');
  if(c.shell&&c.shellActive&&!shellAdapters[c.shell]&&![54571,54581,54591,54601].includes(c.shell))warnings.push('此智壳主动增益尚未接入；独立伤害仅在可解析时列出');
  if(c.enemyShell&&c.enemyShellActive&&c.enemyShell!==54401)warnings.push('敌方此智壳主动效果尚未接入，请通过状态栏配置已核对的效果');
  const after=[54361,54551,54581,54601].includes(c.shell)||/本体行动后/.test(shellInfo?.text||'');
  const sequence=[...(after?[]:shellHits.map(h=>({...h,source:'shell'}))),...heroHits,...(after?shellHits.map(h=>({...h,source:'shell'})):[])];
  function run(critical){let realHp=enemyHp*c.enemyHpPct/100,current=fullCombo?Math.max(1,realHp):realHp,shield=c.shield+imprintShield,cumulative=c.turnDamage,hi=0,tigerUsed=false;const rows=[];
   let priorHeroDamage=0,heroHpLoss=0,seetheHits=c.damageIndex;
   for(const h of sequence){const isShell=h.source==='shell';const vars={skillDamageSum:priorHeroDamage+(c.otherTargetDamage??0),beastPower:Number(!!c.beastPower),punishmentMark:Number(!!c.punishmentMark),angerStacks:Math.min(10,c.skillStacks||0),targetMarkStacks:Math.min(4,c.skillStacks||0),skillUses:c.skillStacks||0,enemy_speed:Math.max(0,(c.enemySpeed??280)*(1+sum(d,'speed_rate'))+sum(d,'speed_add')),storedDamage:c.storedDamage||0,shellStacks:c.shellStacks,attack,hp,defence,speed:Math.max(0,c.speed*(1+sum(a,'speed_rate'))+sum(a,'speed_add')),hp_current:hp*c.ownHpPct/100,enemy_hp:enemyHp,enemy_hp_current:current,enemy_defence:enemyDef};
    // Shells act with the owner's current battle attributes. A post-turn buff cannot be applied to an earlier attack.
    const skippedReason=!fullCombo&&current<=0?'目标已倒下，未执行':h.revelation&&!critical?'主段未暴击，未触发':h.condition==='mantisLoss'&&(!enemyHp||heroHpLoss<enemyHp*.4||realHp<=0)?'当前主目标未满足实际扣血或存活条件':h.condition==='outOfTurn'&&!c.outOfTurn?'不是回合外攻击，未触发':h.condition==='previousShellCrit'&&!critical?'未满足暴击条件':'';const suppressed=!!skippedReason;const base=suppressed?0:Math.max(0,expr(h.expr,vars));if(!Number.isFinite(base))throw Error('技能表达式无法计算');
    const isCrit=critical&&!h.noCrit;
    const hitProps=imprintProps('own',vars,isCrit),defProps=imprintProps('enemy',vars,isCrit);for(const p of h.props||[])add(hitProps,p.prop,expr(p.expr,vars));const hitCritDamage=Math.max(1,critDamage+sum(hitProps,'crit_damage_add'));let remaining=ignore*product(hitProps,'ignore_defence_add',true),per=common*(h.indirect?1:directConditions)*product(defProps,'suffer_rate_add')*product(hitProps,'damage_rate_add')*(1+sum(a,'damage_total_rate_add')+sum(hitProps,'damage_total_rate_add'));
    const harvest=!suppressed&&!h.pure&&!isShell&&has(ownSets,15,8)&&enemyHp>0&&realHp>=enemyHp*.5;
    if(harvest)remaining*=.6;
    if(!isShell&&c.shellActive&&c.shell===54251&&c.shellTarget)remaining*=c.shellLevel===2?.4:.5;
    const effective=Math.max(0,enemyDef*remaining+penetrationOffset);
    if(!isShell){per*=Math.max(0,1+(slotProp?sum(a,slotProp):0)+(slotDefProp?sum(d,slotDefProp):0));if(isCrit&&has(ownSets,17,8))per*=1.12;if(has(ownSets,19,8)&&shield>0)per*=1.4;
     if(has(ownSets,34,12))per*=1+([.25,.15,.05][hi+c.damageIndex]||0);if(!c.outOfTurn&&!h.indirect&&has(ownSets,40,12))per*=1+Math.min(2,seetheHits)*.4;
     if(c.shellActive&&c.shell===54521&&c.shellTarget&&!tigerUsed){per*=c.shellLevel===2?1.5:1.4;tigerUsed=true;}hi++;}
    if(has(enemySets,39,12))per*=current<enemyHp*.55?.6:.8;
    if(isCrit)per*=hitCritDamage*(1+sum(a,'crit_damage_total_rate_add')+sum(d,'crit_suffer_total_rate_add'));
    let value=h.pure?base*(isCrit?hitCritDamage:1):base*per/defenseDivisor(effective);
    if(has(enemySets,32,12)){const room=Math.max(0,enemyHp*.2-cumulative);value=Math.min(value,room)+Math.max(0,value-room)*.45;}
    value=Math.max(0,Math.floor(value+.5));cumulative+=value;const absorb=Math.min(shield,value);shield-=absorb;const hpLoss=Math.min(realHp,value-absorb);realHp=Math.max(0,realHp-hpLoss);current=Math.max(fullCombo?1:0,current-(value-absorb));
    if(!isShell){priorHeroDamage+=value;heroHpLoss+=hpLoss;if(!h.indirect&&!suppressed)seetheHits++;}
    rows.push({source:h.source,skippedReason,base,effective,harvest,penetration:1-remaining,hitProps,hitCritDamage,damage:value,hpLoss,defProps,expr:describe(h.expr),pure:h.pure,noCrit:h.noCrit,revelation:!!h.revelation});
   }
   const total=source=>rows.filter(r=>r.source===source).reduce((s,r)=>s+r.damage,0);
   return {rows,hero:total('hero'),shell:total('shell'),total:total('hero')+total('shell'),hpLoss:rows.reduce((s,r)=>s+r.hpLoss,0),revelationTriggers:rows.filter(r=>r.revelation&&!r.skippedReason).length};
  }
  const normal=run(false),critical=run(true);
  if(c.hero===30151)audit.push('审判 · 攻击无视 75% 防御');
  if(c.hero===32901&&c.slot===1)audit.push('守护者壁垒 · 回合开始时按战斗攻击估算 '+Math.round(attack*[2.5,3,3.5,3.5,3.5][c.level-1]));if(!fullCombo&&critical.rows.some(r=>r.skippedReason==='目标已倒下，未执行'))warnings.push('按目标生命模式：全暴击分支中目标已倒下，后续角色攻击及智壳追击均停止，保留未执行行以便核对。');
  return {normal,critical,imprintShield,expected:normal.total*(1-chance)+critical.total*chance,attack,defence,hp,enemyDef,enemyHp,critDamage,chance,attackPercent:sum(a,'attack_rate')*100,flatAttack:sum(a,'attack_add'),shellFlat,shellAtkPct,enemyShellFlat,ignore:1-ignore,warnings:[...new Set(warnings)],audit,shellUnknown:shellEnabled&&shellInfo?.status==='unsupported'&&c.shell!==54461,skill:sk};
 }
 root.GVGDamage={defaults,calculate,skill,describe,findBuff,buffOptions,shellAdapters,defenseDivisor};
})(window);

'use strict';
window.GVGDefenseCurves=(()=>{
  const modes=[
    ['damage','技能伤害'],
    ['damage/penetration','无视防御增伤'],
    ['damage/defense','防御减伤'],
  ];
  const state={
    target:2000,ignore:50,defense:2000,
    xMin:0,xMax:5000,yMin:0,yMax:100,
  };
  const fmt=(v,places=2)=>Number(v.toFixed(places)).toLocaleString('zh-CN',{maximumFractionDigits:places});
  const pct=v=>fmt(v)+'%';
  const factor=d=>1/GVGDamage.defenseDivisor(d);
  const reduction=d=>(1-factor(d))*100;
  const gain=(d,p)=>(factor(d*(1-p/100))/factor(d)-1)*100;
  function nav(route){
    return '<nav class="defense-links" aria-label="伤害计算模块">'+modes.map(([key,name])=>
      `<a href="#${key}" ${key===route?'aria-current="page"':''}>${name}</a>`).join('')+'</nav>';
  }
  function number(key,label,value,min,max){
    return `<label>${label}<input type="number" data-axis="${key}" min="${min}" max="${max}" value="${value}" step="any"></label>`;
  }
  function mount(host,route){
    const pen=route===modes[1][0];
    const xLabel=pen?'无视防御':'目标防御', yLabel=pen?'相对增伤':'减伤率';
    const key=pen?'ignore':'defense';
    host.innerHTML=`<div class="calc-page defense-page ${pen?'penetration':'mitigation'}">${nav(route)}
      <section class="defense-board"><header><h2>${pen?'无视防御增伤曲线':'防御减伤曲线'}</h2>
        <p>${pen?'比较相同攻击打在同一目标上，相对 0% 无视防御多造成多少伤害。':'以进入防御结算前的普通伤害为基准，查看目标防御能减免多少。'}</p></header>
      <div class="defense-metrics"></div>
      <figure class="defense-figure"><figcaption>${yLabel}（%）</figcaption><div class="defense-graph">
        <div class="defense-yticks"></div><svg class="defense-plot" viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label="${yLabel}随${xLabel}变化的曲线">
        <defs><linearGradient id="curve-fill" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="currentColor" stop-opacity=".30"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>
        <path class="curve-grid" d="M0 0H1000 M0 75H1000 M0 150H1000 M0 225H1000 M0 300H1000 M0 0V300 M250 0V300 M500 0V300 M750 0V300 M1000 0V300"/>
        <path class="curve-area" fill="url(#curve-fill)"/><path class="curve-line"/><path class="curve-guide"/></svg>
        <span class="curve-dot" hidden></span></div><div class="defense-xticks"></div><div class="defense-xlabel">${xLabel}${pen?'（%）':''}</div></figure>
      <div class="defense-adjust"><label for="curve-slider">${pen?'无视防御比例':'查看防御值'}</label><output id="curve-at"></output>
        <input id="curve-slider" type="range" step="any"></div>
      <div class="defense-inputs">${pen?number('target','目标防御',state.target,0,1000000)+number('ignore','无视防御（%）',state.ignore,0,100):
        number('xMin','横轴起点 · 防御',state.xMin,0,1000000)+number('xMax','横轴终点 · 防御',state.xMax,0,1000000)+
        number('yMin','纵轴起点 · %',state.yMin,0,100)+number('yMax','纵轴终点 · %',state.yMax,0,100)}</div>
      <p class="curve-error" role="status"></p>
      <details><summary>计算公式</summary><p>有效防御 = 目标防御 ×（1 − 无视比例）<br>伤害保留比例 = 1 ÷（1.05 + 0.001 × 有效防御）<br>${pen?'相对增伤 = 无视后的伤害保留比例 ÷ 原伤害保留比例 − 1':'减伤率 = 1 − 伤害保留比例。有效防御为 0 时，公式仍有约 4.76% 的基础减免。'}</p></details></section></div>`;
    const q=s=>host.querySelector(s),slider=q('#curve-slider'),plot=q('.defense-plot');
    function draw(){
      const xmin=pen?0:state.xMin,xmax=pen?100:state.xMax;
      const ymin=pen?0:state.yMin,ymax=pen?Math.max(1,Math.ceil(gain(state.target,100)/4)*4):state.yMax;
      const x=state[key]=Math.max(xmin,Math.min(xmax,state[key]));
      const yAt=pen?i=>gain(state.target,i):reduction;
      const y=yAt(x),px=1000*(x-xmin)/(xmax-xmin),py=300*(1-(y-ymin)/(ymax-ymin));
      const metric=(label,value)=>`<div><span>${label}</span><strong>${value}</strong></div>`;
      q('.defense-metrics').innerHTML=pen?metric('相对增伤','+'+pct(y))+metric('原始减伤',pct(reduction(state.target)))+
        metric('无视后减伤',pct(reduction(state.target*(1-x/100))))+metric('有效防御',fmt(state.target*(1-x/100))):
        metric('减伤率',pct(y))+metric('当前防御',fmt(x))+metric('伤害保留',pct(100-y));
      const points=Array.from({length:241},(_,i)=>`${(i*1000/240).toFixed(3)},${(300*(1-(yAt(xmin+(xmax-xmin)*i/240)-ymin)/(ymax-ymin))).toFixed(3)}`);
      const d='M'+points.join(' L');
      q('.curve-line').setAttribute('d',d);q('.curve-area').setAttribute('d',d+' L1000,300 H0 Z');
      q('.curve-guide').setAttribute('d',`M${px} 300V${py} H0`);
      const dot=q('.curve-dot');dot.hidden=py<0||py>300;dot.style.left=px/10+'%';dot.style.top=py/3+'%';
      for(const [sel,min,max,reverse] of [['.defense-xticks',xmin,xmax,false],['.defense-yticks',ymin,ymax,true]]){
        q(sel).innerHTML=Array.from({length:5},(_,i)=>'<span>'+fmt(min+(max-min)*(reverse?4-i:i)/4)+'</span>').join('');
      }
      slider.min=xmin;slider.max=xmax;slider.value=x;
      slider.setAttribute('aria-valuetext',pen?pct(x):fmt(x));q('#curve-at').textContent=pen?pct(x):fmt(x);
    }
    const controls=[...host.querySelectorAll('[data-axis]')];
    function read(){
      const values={};
      for(const el of controls){
        if(!Number.isFinite(el.valueAsNumber)||!el.validity.valid){q('.curve-error').textContent='请输入范围内的有效数字。';return;}
        values[el.dataset.axis]=el.valueAsNumber;
      }
      if(!pen&&(values.xMax<=values.xMin||values.yMax<=values.yMin)){
        q('.curve-error').textContent='坐标终点须大于起点。';return;
      }
      Object.assign(state,values);q('.curve-error').textContent='';draw();
    }
    controls.forEach(el=>el.oninput=read);
    function move(value){
      if(q('.curve-error').textContent)return;
      state[key]=value;
      if(pen)q('[data-axis="ignore"]').value=value;
      draw();
    }
    slider.oninput=()=>move(slider.valueAsNumber);
    plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);pick(e);};
    plot.onpointermove=e=>{if(e.pointerType==='mouse'||plot.hasPointerCapture(e.pointerId))pick(e);};
    function pick(e){
      const box=plot.getBoundingClientRect();
      const ratio=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width));
      move(Number((Number(slider.min)+(slider.max-slider.min)*ratio).toFixed(2)));
    }
    draw();
  }
  return {mount,nav};
})();


'use strict';
(function(root){
 const fmt=(n,d=0)=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:d}),x=s=>esc(s??'');
 const input=(key,label,value,min=0,max=1e7)=>`<label>${label}<input data-dmg="${key}" id="damage-${key}" type="number" min="${min}" max="${max}" step="any" value="${x(value)}" required></label>`;
 const choice=(key,label,value)=>`<label class="calc-choice"><input type="checkbox" data-dmg="${key}" id="damage-${key}" ${value?'checked':''}>${label}</label>`;
 const select=(key,label,value,options)=>`<label>${label}<select data-dmg="${key}" id="damage-${key}">${options.map(([v,t])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${x(t)}</option>`).join('')}</select></label>`;
 function buffIcon(b,stacks=1){const src=root.GVG_BUFF_ICONS?.[b?.iconName];return `<span class="damage-buff-icon ${b?.negative?'negative':'positive'} ${b?.special?'special':''}" title="${x(b?.name)}${src?'':' · 图标待补'}">${src?`<img src="${src}" alt="${x(b?.name)}">`:'◇'}${(b?.maxStacks||1)>1?`<b>${stacks}</b>`:''}</span>`;}
 function mount(o){let c=o.state;const Dmg=root.GVGDamage;for(const side of ['own','enemy']){const entries=new Map();for(const e of c[side+'Buffs']){const b=Dmg.findBuff(e.key);entries.set(b?.id||e.key,{...e,key:b?.key||e.key});}c[side+'Buffs']=[...entries.values()];}const h=H[c.hero];const allSkills=h.detail?.skills||[];if(!allSkills.some(s=>s.slot===c.slot))c.slot=allSkills[0]?.slot||1;const selected=allSkills.find(s=>s.slot===c.slot);const levels=selected?.levels.map(l=>l.level)||[1,2,3,4,5];if(!levels.includes(c.level))c.level=levels.at(-1);const sk=Dmg.skill(c);
  const gear=(side)=>{const own=side==='own',key=own?'shell':'enemyShell',id=c[key],sh=D.shells.find(s=>s.id===id),level=own?'shellLevel':'enemyShellLevel',active=own?'shellActive':'enemyShellActive',sets=c[side+'Sets'];return `<div class="damage-gear"><h4>智壳</h4><div class="damage-gear-line"><button type="button" data-shell="${side}" class="damage-icon-button">${sh?`<img src="${sh.icon}" alt="">${x(sh.name)}`:'＋ 选择智壳'}</button>${select(level,'技能等级',c[level],[[1,'LV1'],[2,'LV2']])}${choice(active,'效果生效',c[active])}</div>${sh?`<p class="calc-note">${x(GVG_SHELL_DAMAGE[id]?.levels[c[level]-1]?.text||sh.name)}</p>`:''}${own?`<div class="calc-actions">${choice('shellDamage','执行智壳独立攻击',c.shellDamage)}${choice('shellTarget','命中本次计算的目标 / 标记未消耗',c.shellTarget)}</div>`:''}<div class="calc-controls" style="margin-top:12px">${input(own?'shellPassive':'enemyShellPassive',own?'智壳第三被动 · 独立增伤 %':'智壳第三被动 · 独立减伤 %',c[own?'shellPassive':'enemyShellPassive'],-100,100)}</div>${own&&id===54561?input('shellStacks','此前已叠加次数（0～5）',c.shellStacks,0,5):''}${own&&c.hero===30151?'<button type="button" id="applyMessiahSets">应用优先推荐：8亵渎＋12沸腾＋6暴烈</button><button type="button" id="applyMessiahAlt">备选：8狂怒＋12沸腾＋6暴烈</button>':''}<h4>矩阵 <small>面板属性视为已包含，仅计算战斗特效</small></h4><div class="damage-matrices">${sets.map((s,i)=>{const m=D.matrices.find(m=>m.id===s.id);return `<div class="damage-matrix"><img src="${m?.icon||''}" alt=""><span>${x(m?.name)}<small>${s.tier} 档 · ${x(m?.tiers.find(t=>t.n===s.tier)?.text)}</small></span><label class="calc-choice"><input type="checkbox" data-set-active="${side}:${i}" ${s.active?'checked':''}>生效</label><button type="button" data-remove-set="${side}:${i}" aria-label="移除${x(m?.name)}">×</button></div>`;}).join('')}</div><button type="button" data-add-set="${side}" ${sets.length>=3?'disabled':''}>＋ 添加矩阵</button></div>`;};
  const imprintGear=side=>{const im=I[c[side+'Imprint']],lv=c[side+'ImprintLevel']??5;return `<div class="damage-gear"><h4>刻影</h4><div class="damage-gear-line"><button type="button" data-damage-imprint="${side}" class="damage-icon-button">${im?`<img class="imprint-icon" src="${im.icon}" alt="">${x(im.name)}`:'＋ 选择刻影'}</button>${select(side+'ImprintLevel','刻影等级',lv,[0,1,2,3,4,5].map(n=>[n,n?'LV'+n:'初始']))}${choice(side+'ImprintActive','效果生效',c[side+'ImprintActive']!==false)}</div>${im?`<p class="calc-note">${x(im.levels[lv].text)}${im.id===3?'（脚本边界：生命≥90%）':''}</p>`:''}${im?.id===2?input(side+'ImprintTurn','该角色当前行动回合',c[side+'ImprintTurn']??1,1,100):''}${side==='enemy'&&im?.id===5?input('enemyImprintAttack','天启者施加护盾时的战斗攻击',c.enemyImprintAttack??3000):''}${side==='enemy'&&im?.id===5?'<p class="calc-note">开启表示开场护盾尚未消耗，将另加此护盾；若只剩部分护盾，请关闭刻影生效，改填上方“现有护盾”。</p>':''}</div>`;};
  const components=side=>{const values=c[side+'Components']??{},fields=D.componentFields.filter(f=>side==='own'?!f.negative:f.negative||f.key==='imprintEffect'),field=f=>`<label>${x(f.name)} %<input type="number" data-component="${side}:${f.key}" min="0" max="${f.negative?100:1000}" step="any" value="${x(values[f.key]??0)}"></label>`;return `<div class="damage-gear"><h4>元件 · 属性汇总</h4><div class="calc-controls">${fields.filter(f=>['damage','reduction','insideTurnDamage','outsideTurnDamage','pveDamage'].includes(f.key)).map(field).join('')}</div><details><summary>PVP / 暴击 / 普攻 / 终极技能等</summary><div class="calc-controls">${fields.filter(f=>!['damage','reduction','insideTurnDamage','outsideTurnDamage','pveDamage'].includes(f.key)).map(field).join('')}</div></details><p class="calc-note">无视防御填写各元件的合计百分比。审判、收割会自动独立计算。填写尚未计入面板或其他状态的元件加成。暴击增伤是独立条件乘区；额外暴击伤害为面板暴伤的百分点增量，避免重复填写。PVP与首领加成按全局环境生效。</p></div>`;};
  const statuses=side=>`<div class="damage-statuses"><div class="damage-subhead"><h4>${side==='own'?'我方':'敌方'}状态</h4><div><button type="button" data-add-buff="${side}:positive">＋ 增益</button><button type="button" data-add-buff="${side}:negative">＋ 减益</button></div></div>${c[side+'Buffs'].map((e,i)=>{const b=Dmg.findBuff(e.key);return `<div class="damage-buff ${b?.negative?'negative':'positive'} ${b?.special?'special':''}">${buffIcon(b,e.stacks)}<label class="calc-choice"><input type="checkbox" data-buff-active="${side}:${i}" ${e.active?'checked':''}><strong>${x(b?.name||'未知效果')}</strong></label>${b?.maxStacks>1?`<label class="calc-choice">层数 <input type="number" min="1" max="${b.maxStacks}" step="1" data-buff-stacks="${side}:${i}" value="${e.stacks}" style="width:70px"></label>`:''}<p>${x(b?.text)}${b?.ready?'':' <em>条件待接入；开启时将暂停结算</em>'}</p><button type="button" data-remove-buff="${side}:${i}" aria-label="移除状态">×</button></div>`;}).join('')||'<p class="calc-note">没有附加状态</p>'}</div>`;
  $('#main').innerHTML=`<div class="calc-page damage-page">${GVGDefenseCurves.nav('damage')}<div class="calc-head"><img src="${h.icon}" alt=""><div><span class="eyebrow">DAMAGE LAB / ETHERIA</span><h2>伤害模拟器</h2><p>技能倍率自动读取，增益与减益统一使用最高等级，叠层可调整。</p></div></div><form id="damageForm"><section class="calc-panel"><div class="calc-header-row"><h3>01 / 全局与技能</h3><span class="calc-scope">单目标 · 分段模拟</span></div><div class="calc-skill-form"><button type="button" id="damageHero" class="calc-hero-btn"><img src="${h.icon}" alt="">${x(h.name)}<small>更换 ↗</small></button>${select('slot','技能',c.slot,allSkills.map(s=>[s.slot,'S'+s.slot+' · '+s.name]))}${select('level','技能等级',c.level,levels.map(l=>[l,'LV'+l]))}</div><p class="calc-skill-text">${x(selected?.levels.find(l=>l.level===c.level)?.text)}</p><div class="damage-coefficients">${sk?.status==='ready'?sk.hits.map((hit,i)=>`<span>第 ${i+1} 段：${x(Dmg.describe(hit.expr))}${hit.pure?' · 纯粹伤害':''}${(hit.props||[]).map(p=>' · '+x(({damage_rate_add:'增伤',damage_total_rate_add:'总增伤',ignore_defence_add:'无视防御',crit_damage_add:'额外暴伤'})[p.prop]||p.prop)+' '+x(Dmg.describe(p.expr))).join('')}</span>`).join(''):sk?.status==='noDamage'?'此技能没有已识别的直接伤害段':'暂不能完整计算：'+x((sk?.issues||['技能资料缺失']).join('；'))}</div><div class="calc-controls damage-special-inputs">${input('skillStacks','特殊技能叠层／此前施放次数',c.skillStacks||0,0,100)}${c.hero===32901&&c.slot===3?input('otherTargetDamage','其他目标的合计结算伤害',c.otherTargetDamage||0):''}${c.hero===33151&&c.slot===3?choice('beastPower','持有百兽威',c.beastPower):''}${c.hero===31851&&c.slot===1?choice('punishmentMark','目标已有诛恶',c.punishmentMark):''}${c.hero===32951&&c.slot===3?input('storedDamage','婕克·欧 · 已储存伤害',c.storedDamage||0):''}</div><p class="calc-note">0 代表首次施放。葵诺丝 S3 每次多1段，最多6段；柯洛罗 S3 按技能等级叠加并封顶；安德鲁 S3 使用当前怒震层数（最多10层）；海因里希 S3 使用目标遗言层数（最多4层）。只有已接入的对应技能读取此项。</p><div class="calc-actions">${choice('assumeTargetAlive','假定目标始终存活（计算完整连段）',c.assumeTargetAlive)}${choice('pvp','PVP 环境 · 伤害 ×0.70',c.pvp)}${choice('targetIsBoss','首领目标（仅PVE生效）',c.targetIsBoss)}${select('melee','短兵相接',c.melee,Array.from({length:21},(_,i)=>[i,i?i+' 层 · 增伤 '+i*20+'%':'未触发']))}${select('affinity','相性伤害倍率',c.affinity,[[1,'中性 ×1'],[1.15,'优势 ×1.15'],[.85,'劣势 ×0.85']])}</div><p class="calc-note">短兵相接：全场累计行动20次首次触发，之后每15次叠1层。PVP开关关闭时不应用短兵相接及PVP减伤。暴击率输入按最终有效概率处理。PVP 30% 暂按提供的环境规则设置。</p></section><div class="damage-sides"><section class="calc-panel"><h3>02 / 我方</h3><div class="calc-controls">${input('attack','面板攻击 · 未计战斗BUFF',c.attack)}${input('hp','面板生命上限',c.hp)}${input('defence','面板防御',c.defence)}${input('critDamage','面板暴击伤害 %',c.critDamage,100,2000)}${input('critChance','有效暴击概率 %',c.critChance,0,100)}${input('speed','实际速度',c.speed,1,2000)}${input('ownHpPct','当前生命 %',c.ownHpPct,0,100)}${select('fate','我方命座',c.fate,[0,1,2,3,4,5].map(i=>[i,i+' 命']))}</div><p class="calc-note">输入白字＋绿字。矩阵、命座已有面板属性不重复增加；命座5增减伤单独计算。</p>${imprintGear('own')}${[30801,32451].includes(c.hero)?select('passiveLevel','被动技能等级',c.passiveLevel??5,levels.slice(0,5).map(l=>[l,'LV'+l])):''}${c.hero===30801?input('attackEntryDef','赫同入场防御',c.attackEntryDef??c.defence):''}${choice('outOfTurn','本次为回合外攻击',c.outOfTurn)}${components('own')}${statuses('own')}${gear('own')}</section><section class="calc-panel"><h3>03 / 敌方</h3><button type="button" id="damageEnemy" class="calc-hero-btn"><img src="${H[c.enemyHero]?.icon||''}" alt="">${x(H[c.enemyHero]?.name)}<small>更换 ↗</small></button><div class="calc-controls">${input('enemyDef','面板防御 · 未计战斗BUFF',c.enemyDef)}<details><summary>固定防御修正</summary>${input('enemyFixedDefense','目标额外固定防御（百分比修正后）',c.enemyFixedDefense??0,-100000000,100000000)}${input('penetrationOffset','攻击者固定防御修正（穿透后，有符号）',c.penetrationOffset??0,-100000000,100000000)}<small>仅填写尚未计入面板或所选状态的数值。</small></details>${input('enemyHp','面板生命上限',c.enemyHp)}${input('enemySpeed','目标实际速度',c.enemySpeed??280,0,2000)}${input('enemyHpPct','当前生命 %',c.enemyHpPct,0,100)}${input('shield','现有护盾',c.shield)}${select('enemyFate','敌方命座',c.enemyFate,[0,1,2,3,4,5].map(i=>[i,i+' 命']))}${input('debuffCount','减益与控制种类数',c.debuffCount,0,30)}</div><div class="calc-actions">${choice('controlled','目标处于控制状态（宝剑七）',c.controlled)}</div>${imprintGear('enemy')}${c.enemyHero===30801?select('enemyPassiveLevel','敌方行刑式等级',c.enemyPassiveLevel??5,[1,2,3,4,5].map(l=>[l,'LV'+l]))+input('enemyEntryDef','赫同入场防御',c.enemyEntryDef??c.enemyDef):''}${components('enemy')}${statuses('enemy')}${gear('enemy')}</section></div><section class="calc-panel"><details><summary>本回合累计条件</summary><div class="calc-controls">${input('damageIndex','此前已造成的伤害次数',c.damageIndex,0,100)}${input('turnDamage','目标本回合已承受伤害（浴血）',c.turnDamage)}</div></details><div id="calcError" class="calc-error" role="alert" hidden></div><div class="calc-actions"><button type="submit" class="primary">计算伤害 ↗</button></div></section></form><section class="calc-panel"><h3>04 / 结算与明细</h3><div id="damageResult"></div><details><summary>计算范围</summary><p class="calc-note">各段按当前生命、护盾及累计伤害重新计算条件。按目标生命模式中，目标归零后，角色和智壳的后续攻击均停止；完整连段模式假定目标持续存活，计算用生命最低保留1点，继续展示所有满足条件的攻击及追击。两种模式都将掉血量限制在输入的实际剩余生命内。结果分为角色技能和智壳攻击；选择“命中本次目标”表示智壳确实选中了这个敌人。无敌、分摊、免死、追击召唤、复活以及未接入的角色专属被动不自动回放；敌人仅选名字不会自动加载其所有被动。已配置的状态、命座及矩阵参与计算。95%～105%随机浮动未展开，当前显示名义值。混合暴击的期望为两端加权近似，条件触发可能使实际期望不同。</p></details></section>${o.sharing('damage')}</div>`;
  function read(){for(const el of $$('[data-component]')){const [side,k]=el.dataset.component.split(':');c[side+'Components']??={};c[side+'Components'][k]=Number(el.value);}for(const el of $$('[data-dmg]')){const k=el.dataset.dmg;c[k]=el.type==='checkbox'?el.checked:Number(el.value);}}
  function save(){read();o.persist();}
  function redraw(){o.persist();$$('[data-dmg]').forEach(el=>el.onchange=null);mount(o);}
  function compute(){read();try{const r=Dmg.calculate(c);o.persist();o.error('');const metric=(label,value,note)=>`<div class="calc-metric"><small>${label}</small><strong>${typeof value==='string'?value:fmt(value)}</strong><span>${note}</span></div>`;$('#damageResult').innerHTML=`<div class="calc-metrics">${metric('角色技能 · 全暴击',r.critical.hero,'普通 '+fmt(r.normal.hero))}${metric('智壳伤害 · 角色全暴击时',r.shellUnknown?'待接入':r.critical.shell,'普通 '+fmt(r.normal.shell))}${metric(r.warnings.length?'已计入部分 · 全暴击合计':'全暴击合计',r.critical.total,'扣盾后约 '+fmt(r.critical.hpLoss))}</div><div class="damage-breakdown"><div><span>输入面板攻击</span><b>${fmt(c.attack)}</b></div><div><span>攻击增减比例合计</span><b>${fmt(r.attackPercent,2)}%</b></div><div><span>百分比结算后攻击</span><b>${fmt(c.attack*(1+r.attackPercent/100),2)}</b></div><div><span>固定攻击另加（其中伯爵 ${fmt(r.shellFlat)}）</span><b>+${fmt(r.flatAttack)}</b></div><div class="total"><span>最终战斗攻击</span><b>${fmt(r.attack,2)}</b></div><div><span>战斗暴伤 / 有效暴击概率</span><b>${fmt(r.critDamage*100,2)}% / ${fmt(r.chance*100,2)}%</b></div><div><span>敌方战斗防御（穿透前）</span><b>${fmt(r.enemyDef,2)}</b></div><div><span>基础穿透（含元件合计和已生效被动）</span><b>${fmt(r.ignore*100,2)}%</b></div><div><span>混合暴击近似期望</span><b>${fmt(r.expected)}</b></div></div>${r.warnings.length?'<div class="calc-warning">'+r.warnings.map(x).join('<br>')+'</div>':''}<div class="calc-table-wrap"><table class="calc-table"><thead><tr><th>结算顺序</th><th>基础伤害</th><th>不暴击分支</th><th>全暴击分支</th></tr></thead><tbody>${r.critical.rows.map((row,i)=>`<tr><td>${i+1} · ${row.source==='shell'?(row.revelation?'启示录触发':'智壳'):'角色'}${row.pure?' · 真实':''}${row.noCrit?' · 不可暴击':''}</td><td>${fmt(row.base,2)}</td>${[r.normal.rows[i],row].map(segment=>`<td>${fmt(segment.damage)}<small>${segment.skippedReason?x(segment.skippedReason):segment.pure?'真实伤害':('有效防御 '+fmt(segment.effective,2)+' · 无视 '+fmt(segment.penetration*100,2)+'%'+(segment.harvest?' · 收割':''))}</small></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="calc-note">${c.shell===54461?`启示录实际触发：不暴击分支 ${r.normal.revelationTriggers} 次，全暴击分支 ${r.critical.revelationTriggers} 次；本地配置每回合上限 ${GVG_DAMAGE_EFFECTS.revelation[c.shellLevel-1].roundLimit} 次。<br>`:''}状态与配装：${r.audit.map(x).join('；')||'无额外状态'}。智壳 ${c.shellActive?'开启':'关闭'}；矩阵以逐项开关为准。</p>`;}catch(e){o.error(e.message);$('#damageResult').innerHTML='<p class="calc-note">当前条件尚不能完整结算，请查看上方提示。</p>';}}
  $$('[data-component]').forEach(el=>el.onchange=()=>compute());
  if($('#applyMessiahSets'))$('#applyMessiahSets').onclick=()=>{save();c.ownSets=clone(Dmg.defaults.ownSets);redraw();};
  if($('#applyMessiahAlt'))$('#applyMessiahAlt').onclick=()=>{save();c.ownSets=[{id:17,tier:8,active:true},{id:40,tier:12,active:true},{id:61,tier:6,active:true}];redraw();};
  $('#damageForm').onsubmit=e=>{e.preventDefault();compute();};$$('[data-dmg]').forEach(el=>el.onchange=()=>{save();if(['slot','level','shellLevel','enemyShellLevel','skillStacks','ownImprintLevel','enemyImprintLevel'].includes(el.dataset.dmg))redraw();else compute();});
  $('#damageHero').onclick=()=>{save();o.picker(c.hero,id=>{c.hero=id;c.slot=1;c.skillStacks=0;c.storedDamage=0;redraw();});};$('#damageEnemy').onclick=()=>{save();o.picker(c.enemyHero,id=>{c.enemyHero=id;redraw();});};
  function listPicker(title,items,onPick){const grid=items.some(v=>v.buff);modal(dialogHead(title)+'<input id="damageSearch" type="search" placeholder="搜索名字或效果"><div id="damageChoices" class="damage-choices'+(grid?' damage-status-grid':'')+'"></div>');const fill=()=>{const q=$('#damageSearch').value.trim();$('#damageChoices').innerHTML=items.filter(v=>(v.name+' '+v.text).includes(q)).map(v=>`<button type="button" data-dchoice="${x(v.key)}">${v.buff?buffIcon(v.buff):v.icon?'<img class="'+(v.imprint?'imprint-icon':'')+'" src="'+v.icon+'" alt="">':''}<span><strong>${x(v.name)}</strong>${grid?'':`<small>${x(v.text)}</small>`}</span></button>`).join('');$$('[data-dchoice]').forEach(b=>b.onclick=()=>{$('#dialog').close();onPick(items.find(v=>String(v.key)===b.dataset.dchoice));});};fill();$('#damageSearch').oninput=fill;$('#damageSearch').focus();}
  $$('[data-add-buff]').forEach(b=>b.onclick=()=>{save();const [side,kind]=b.dataset.addBuff.split(':');const items=Dmg.buffOptions().filter(v=>!!v.negative===(kind==='negative')).sort((a,b)=>Number(b.ready)-Number(a.ready)).map(v=>({...v,buff:v,name:v.name,text:(v.ready?'':'[条件待接入] ')+v.text}));listPicker('选择'+(side==='own'?'我方':'敌方')+(kind==='negative'?'减益':'增益'),items,v=>{const real=Dmg.findBuff(v.key),list=c[side+'Buffs'];c[side+'Buffs']=list.filter(e=>Dmg.findBuff(e.key)?.id!==real.id);c[side+'Buffs'].push({key:v.key,active:real.ready,stacks:1});redraw();});});
  $$('[data-buff-stacks]').forEach(e=>e.onchange=()=>{const [s,i]=e.dataset.buffStacks.split(':');c[s+'Buffs'][i].stacks=Number(e.value);const badge=e.closest('.damage-buff').querySelector('.damage-buff-icon b');if(badge)badge.textContent=e.value;compute();});$$('[data-buff-active]').forEach(e=>e.onchange=()=>{const [s,i]=e.dataset.buffActive.split(':');c[s+'Buffs'][i].active=e.checked;compute();});$$('[data-remove-buff]').forEach(e=>e.onclick=()=>{save();const [s,i]=e.dataset.removeBuff.split(':');c[s+'Buffs'].splice(i,1);redraw();});
  $$('[data-damage-imprint]').forEach(b=>b.onclick=()=>{save();const side=b.dataset.damageImprint;listPicker('选择刻影',[{key:0,name:'不带刻影',text:''},...D.imprints.map(i=>({key:i.id,name:i.name,icon:i.icon,imprint:true,text:i.levels[c[side+'ImprintLevel']??5].text}))],v=>{c[side+'Imprint']=Number(v.key);redraw();});});
  $$('[data-shell]').forEach(b=>b.onclick=()=>{save();const own=b.dataset.shell==='own';listPicker('选择智壳',[{key:0,name:'不带智壳',text:''},...D.shells.filter(s=>s.grade>=5).map(s=>({key:s.id,name:s.name,icon:s.icon,text:GVG_SHELL_DAMAGE[s.id]?.levels[1]?.text||''}))],v=>{c[own?'shell':'enemyShell']=Number(v.key);redraw();});});
  $$('[data-add-set]').forEach(b=>b.onclick=()=>{save();const side=b.dataset.addSet;listPicker('选择矩阵与激活档位',D.matrices.filter(m=>m.isShow!==false).filter(m=>!c[side+'Sets'].some(s=>s.id===m.id)).flatMap(m=>m.tiers.map(t=>({key:m.id+':'+t.n,name:m.name+' · '+t.n+'档',text:t.text,icon:m.icon}))),v=>{const [id,tier]=v.key.split(':').map(Number);c[side+'Sets'].push({id,tier,active:true});redraw();});});
  $$('[data-set-active]').forEach(e=>e.onchange=()=>{const [s,i]=e.dataset.setActive.split(':');c[s+'Sets'][i].active=e.checked;compute();});$$('[data-remove-set]').forEach(e=>e.onclick=()=>{save();const [s,i]=e.dataset.removeSet.split(':');c[s+'Sets'].splice(i,1);redraw();});
  o.bindSharing('damage');compute();
 }
 root.GVGDamageUI={mount};
})(window);

(function(){
 const kind="damage", storageKey="etheria-taptap-"+kind+"-v1";
 const defaults=GVGDamage.defaults;
 let state=clone(defaults);
 function error(message){const e=$('#calcError');if(e){e.textContent=message||'';e.hidden=!message;}}
 function picker(current,cb){let affinity=0;const options=[...new Map(D.heroes.filter(h=>h.affinity).map(h=>[h.affinity.id,h.affinity])).values()].sort((a,b)=>a.id-b.id);modal(dialogHead('选择角色')+`<div class="calc-hero-filters"><input id="calcHeroSearch" type="search" placeholder="搜索角色名字" aria-label="搜索角色"><div class="calc-affinity-filters" aria-label="按属性筛选"><button type="button" data-affinity-filter="0" aria-pressed="true">全部</button>${options.map(a=>`<button type="button" class="affinity-${a.id}" data-affinity-filter="${a.id}" aria-pressed="false"><span class="affinity-symbol"><span class="affinity-glyph" style="--affinity-icon:url('${detailIcon(a.icon)}')"></span></span>${esc(a.name)}</button>`).join('')}</div><label class="calc-choice"><input id="calcAdvancedOnly" type="checkbox">仅超链接</label></div><div class="calc-picker-grid" id="calcHeroGrid"></div>`);const fill=()=>{const q=$('#calcHeroSearch').value.trim(),advanced=$('#calcAdvancedOnly').checked;$('#calcHeroGrid').innerHTML=D.heroes.filter(h=>(kind!=='doki'||h.id!==30051)&&h.name.includes(q)&&(!affinity||h.affinity?.id===affinity)&&(!advanced||h.affinity?.advanced)).map(h=>`<button data-ch="${h.id}" aria-pressed="${h.id===current}"><img src="${h.icon}" alt="">${esc(h.name)}</button>`).join('')||'<p class="calc-note">没有符合条件的角色</p>';$$('[data-ch]').forEach(b=>b.onclick=()=>{$('#dialog').close();cb(Number(b.dataset.ch));});};fill();$('#calcHeroSearch').oninput=fill;$('#calcAdvancedOnly').onchange=fill;$$('[data-affinity-filter]').forEach(b=>b.onclick=()=>{affinity=Number(b.dataset.affinityFilter);$$('[data-affinity-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fill();});$('#calcHeroSearch').focus();}

 function validate(value){
  const c={...clone(defaults),...value};
  if(!H[c.hero]||!H[c.enemyHero])throw Error('参数包含不可选角色');
  for(const side of ['own','enemy']){
    if(![0,1,2,3,4,5].includes(c[side+'ImprintLevel']))throw Error('刻影等级无效');
    if(!Array.isArray(c[side+'Buffs'])||c[side+'Buffs'].some(x=>!x||!GVGDamage.findBuff(x.key)))throw Error('状态列表含不可用效果');
    if(!Array.isArray(c[side+'Sets'])||c[side+'Sets'].some(x=>!x||!D.matrices.some(m=>m.id===x.id&&m.isShow!==false&&m.tiers.some(t=>t.n===x.tier))))throw Error('矩阵档位无效');
  }
  if(![1,2].includes(c.shellLevel)||![1,2].includes(c.enemyShellLevel)||!GVG_DAMAGE_CATALOG[c.hero]?.[c.slot]?.levels[c.level-1]||!Number.isInteger(c.level))
    throw Error('技能等级无效');
  GVGDamage.calculate(c);
  return c;
 }
 window.addEventListener('hashchange',render);
 function getState(){return state;}
 function setState(next){state=next;}
 function render(){const route=location.hash.slice(1);if(['damage/penetration','damage/defense'].includes(route)){GVGDefenseCurves.mount($('#main'),route);return;}GVGDamageUI.mount({state,picker,persist,error,sharing,bindSharing});}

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
