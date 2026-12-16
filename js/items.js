/* PIXEL HEROES — หน้าเลือกด่าน · ถ้ำหินตีบวก · บอสอาชีพ · ของประจำอาชีพ (อาวุธ/ชุด/เครื่องประดับ) · ตีบวก · ย่อย (8.0)
   ข้อมูลตัวเลขอยู่ใน chars.js (EQ_*, REF_*, DAILY, caveReward …) · การต่อสู้อยู่ใน game.js (RUN, dungeonWave, dungeonWin) */
(function(){
const $=id=>document.getElementById(id);
const sfx=n=>window.Snd&&Snd.sfx(n);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/* ---------- สิทธิ์รายวัน (รีเซ็ตเที่ยงคืนตามเวลาเครื่อง) ---------- */
function daily(){if(!S.daily||S.daily.d!==today())S.daily={d:today(),c:0,b:{}};return S.daily}   // ใช้ตอน "นับสิทธิ์" เท่านั้น (เขียนลงเซฟ)
/* 8.3 อ่านอย่างเดียว: ห้ามแก้เซฟตอนแค่แสดงผล (จุดแดง/หน้าเลือกด่าน) — ไม่งั้นเข้าเกมแล้วเซฟถูกเขียนทันที */
function dailyView(){return S.daily&&S.daily.d===today()?S.daily:{d:today(),c:0,b:{}}}
const caveLeft=()=>Math.max(0,DAILY.cave-dailyView().c),bossLeft=cls=>Math.max(0,DAILY.boss-(dailyView().b[cls]||0));
/* ---------- คลังของ ---------- */
const stones=()=>S.stones||{};   // อ่านอย่างเดียว (ไม่สร้างช่องว่างในเซฟ)
function addStones(r){const s=S.stones||(S.stones={});for(const k in r)if(r[k]>0)s[k]=(s[k]||0)+r[k]}
function useStone(k,n){const s=S.stones||{};if((s[k]||0)<n)return false;s[k]-=n;if(!s[k])delete s[k];return true}
const inv=()=>S.inv||[];   // อ่านอย่างเดียว
function newItem(c,sl,t){const it={i:S.nid||1,c,s:sl,t,p:0};S.nid=it.i+1;
  if(inv().length>=INV_CAP){addStones(salvageOf(it));return{it,auto:true}}(S.inv||(S.inv=[])).push(it);return{it}}
const whoWears=id=>{for(const k in S.eq||{})for(const sl of EQ_SLOTS)if(S.eq[k][sl]===id)return +k;return null};
const itemName=it=>EQ_NAME[it.c][it.s]+(it.p?' +'+it.p:'');
function icon(it,small){const d=document.createElement('div');d.className='eqi t'+it.t+(small?' sm':'');d.style.setProperty('--tc',EQ_TC[it.t]);
  const fr=uiSrc('eqf_'+it.t);if(fr){d.classList.add('fr');d.style.backgroundImage='url('+fr+')'}
  const src=uiSrc('eq_'+it.c+'_'+it.s+'_'+it.t);
  d.innerHTML=(src?'<img alt="" src="'+src+'">':'<i>'+({wpn:'⚔️',arm:'🥋',acc:'💍'})[it.s]+'</i>')+'<em></em>'+(it.p?'<b>+'+it.p+'</b>':'')+'<s></s>';
  const ci=uiSrc('class_'+it.c);d.querySelector('s').style.backgroundImage=ci?'url('+ci+')':'none';d.querySelector('em').textContent='T'+it.t;return d}
function stoneIcon(k){const src=uiSrc('stone_'+k);return src?'<img class="sti" alt="" src="'+src+'">':'<span class="sti '+k+'"></span>'}
/* ---------- หน้าเลือกด่าน ---------- */
/* หน้าเลือกด่าน 3 ขั้น: เลือกโหมด → (ถ้ำหิน) เลือกระดับ / (บอสอาวุธ) เลือกบอส → เลือกระดับ 1-10
   8.3: ระดับปลดทีละขั้น (ต้องผ่าน Lv ก่อนหน้า) · กดระดับ = เลือก แล้วกด "เริ่มต่อสู้" เพื่อยืนยัน */
const prog=()=>S.prog||{};
const caveMax=()=>prog().c||0,bossMax=k=>(prog().b||{})[k]||0;
const caveOpen=L=>L<=caveMax()+1,bossOpen=(k,L)=>L<=bossMax(k)+1;
function clearLv(run){S.prog=S.prog||{};if(run.mode==='cave'){if(run.lv>(S.prog.c||0))S.prog.c=run.lv}
  else{S.prog.b=S.prog.b||{};if(run.lv>(S.prog.b[run.cls]||0))S.prog.b[run.cls]=run.lv}}
let STSEL=null;   // {mode,lv,cls} ที่เลือกไว้ รอยืนยัน
const banSt=k=>{const u=uiSrc('ban_stage_'+k);return u};
function openStages(page,cls,sel){const m=$('mStage');page=page||'top';STSEL=sel||null;
  const back='<button class="lbtn purple stBack" type="button">◀ ย้อนกลับ</button>',close='<button class="lbtn purple stClose" type="button">ปิด</button>';
  const go=(txt,ok,why)=>'<div class="stgo"><span>'+txt+'</span><button class="lbtn gold stStart" type="button"'+(ok?'':' disabled')+'>'+(ok?'⚔️ เริ่มต่อสู้':why)+'</button></div>';
  let h='<div class="res stg">';
  if(page==='top'){const on=STSEL&&STSEL.mode==='main';
    h+='<h3>เลือกด่าน</h3>'+
    '<button type="button" class="stc st-main'+(on?' sel':'')+'" id="stMain"><i>⚔️</i><span><b>ด่านปกติ</b><small>ฟาร์มเพชร · เวฟ '+S.wave+' · สูงสุด '+S.best+'</small></span></button>'+
    '<button type="button" class="stc st-cave" data-stg="cave"><i>⛏️</i><span><b>ถ้ำหินตีบวก</b><small>ฟาร์มหินตีบวก · ผ่านแล้ว '+caveMax()+'/'+CAVE_LV+' · เหลือวันนี้ '+caveLeft()+'/'+DAILY.cave+'</small></span><em>▶</em></button>'+
    '<button type="button" class="stc st-boss" data-stg="boss"><i>👑</i><span><b>บอสอาวุธ</b><small>บอส 5 อาชีพ ดรอปของประจำอาชีพ · 10 ระดับ · วันละ '+DAILY.boss+' ครั้ง/บอส</small></span><em>▶</em></button>'+
    (on?go('ด่านปกติ · เวฟ '+S.wave,true):'')+close}
  else if(page==='cave'){
    h+='<h3>⛏️ ถ้ำหินตีบวก</h3><p class="stn">5 เวฟ · เหลือวันนี้ '+caveLeft()+'/'+DAILY.cave+' ครั้ง · ผ่านระดับนี้ก่อนถึงจะเล่นระดับถัดไปได้</p><div class="lvgrid">';
    for(let i=1;i<=CAVE_LV;i++){const ok=caveOpen(i),r=caveReward(i),done=i<=caveMax(),on=STSEL&&STSEL.lv===i;
      h+='<button type="button" class="lvc'+(ok?'':' lock')+(on?' sel':'')+(done?' done':'')+'" data-cave="'+i+'"><b>'+(ok?'Lv'+i:'Lv'+i)+''+'</b><span>'+
        STONES.filter(([k])=>r[k]).map(([k])=>stoneIcon(k)+'×'+r[k]).join(' ')+'</span></button>'}
    h+='</div>';
    if(STSEL){const r=caveReward(STSEL.lv);h+=go('ถ้ำหิน Lv'+STSEL.lv+' · ได้ '+STONES.filter(([k])=>r[k]).map(([k])=>stoneIcon(k)+'×'+r[k]).join(' '),caveLeft()>0,'ครบสิทธิ์วันนี้')}
    h+=back}
  else if(page==='boss'){
    h+='<h3>👑 เลือกบอส</h3><p class="stn">ชนะได้ของอาชีพนั้น 1 ชิ้น (สุ่ม อาวุธ/ชุด/เครื่องประดับ)</p>';
    ROLES.forEach(k=>{h+='<button type="button" class="bsr" data-pick="'+k+'"><span class="bcl'+(bossPf(k)?' pf':'')+'" style="background-image:url('+(bossPf(k)||uiSrc('class_'+k)||'')+')"><i style="background-image:url('+(uiSrc('class_'+k)||'')+')"></i></span><span class="bnm">'+BOSS_NAME[k]+
      '<small>'+RN[k]+' · ผ่านแล้ว '+bossMax(k)+'/'+BOSS_LV+' · เหลือวันนี้ '+bossLeft(k)+'/'+DAILY.boss+'</small><small class="bsk">✦ '+BOSS_SK[k].n+' — '+BOSS_SK[k].d+'</small></span><em>▶</em></button>'});
    h+=back}
  else{const k=cls;
    h+='<div class="bhd"><span class="bcl big'+(bossPf(k)?' pf':'')+'" style="background-image:url('+(bossPf(k)||uiSrc('class_'+k)||'')+')"></span><span class="bnm">'+BOSS_NAME[k]+'<small>'+RN[k]+' · เหลือวันนี้ '+bossLeft(k)+'/'+DAILY.boss+'</small><small class="bsk">✦ '+BOSS_SK[k].n+' — '+BOSS_SK[k].d+'</small></span></div><div class="lvgrid">';
    for(let i=1;i<=BOSS_LV;i++){const ok=bossOpen(k,i),done=i<=bossMax(k),on=STSEL&&STSEL.lv===i;
      h+='<button type="button" class="lvc'+(ok?'':' lock')+(on?' sel':'')+(done?' done':'')+'" data-boss="'+k+'" data-lv="'+i+'"><b>Lv'+i+'</b><span>ดรอป '+bossDropShort(i)+'</span></button>'}
    h+='</div>';
    if(STSEL){h+=go(BOSS_NAME[k]+' Lv'+STSEL.lv+' · ดรอป '+bossDropTxt(STSEL.lv,true),bossLeft(k)>0,'ครบสิทธิ์วันนี้')}
    h+=back}
  h+='</div>';m.innerHTML=h;m.dataset.page=page;if(!m.classList.contains('on'))sfx('popup');m.classList.add('on');
  const q=s=>m.querySelectorAll(s);
  q('.stc').forEach(b=>{const k=['main','cave','boss'].find(x=>b.classList.contains('st-'+x)),u=k&&banSt(k);if(u){b.classList.add('ban');b.style.backgroundImage='url('+u+')'}});
  q('#stMain').forEach(b=>b.onclick=()=>{sfx('click');openStages('top',null,{mode:'main'})});q('.stClose').forEach(b=>b.onclick=()=>m.classList.remove('on'));
  q('.stBack').forEach(b=>b.onclick=()=>{sfx('back');openStages(page==='lv'?'boss':'top')});
  q('[data-stg]').forEach(b=>b.onclick=()=>{sfx('click');openStages(b.dataset.stg)});
  q('[data-pick]').forEach(b=>b.onclick=()=>{sfx('click');openStages('lv',b.dataset.pick)});
  q('[data-cave]').forEach(b=>b.onclick=()=>{const lv=+b.dataset.cave;
    if(!caveOpen(lv)){sfx('deny');toast('🔒 ต้องผ่านถ้ำหิน Lv'+(lv-1)+' ก่อน');return}sfx('click');openStages('cave',null,{mode:'cave',lv})});
  q('[data-boss]').forEach(b=>b.onclick=()=>{const k=b.dataset.boss,lv=+b.dataset.lv;
    if(!bossOpen(k,lv)){sfx('deny');toast('🔒 ต้องผ่าน '+BOSS_NAME[k]+' Lv'+(lv-1)+' ก่อน');return}sfx('click');openStages('lv',k,{mode:'boss',cls:k,lv})});
  q('.stStart').forEach(b=>b.onclick=()=>{const o=STSEL;if(!o)return;
    if(o.mode==='cave'&&!caveLeft()){sfx('deny');toast('วันนี้เข้าถ้ำหินครบ '+DAILY.cave+' ครั้งแล้ว — พรุ่งนี้มาใหม่นะ');return}
    if(o.mode==='boss'&&!bossLeft(o.cls)){sfx('deny');toast('วันนี้สู้ '+BOSS_NAME[o.cls]+' ครบ '+DAILY.boss+' ครั้งแล้ว');return}
    sfx('confirm');start(o)});
  const st=m.querySelector('.stgo');if(st)st.scrollIntoView({block:'nearest'})}
const bossPf=k=>{const p=(window.MANIFEST&&MANIFEST.portraits||{})['boss_'+k];return p?p['256']:''};
async function start(o){if(o.mode!=='main'&&window.loadList){const L=o.mode==='boss'?BOSS_ASSETS(o.cls).concat(uiSrc('bg_boss_'+o.cls)||[]):MOB_ASSETS().concat(uiSrc('bg_cave')||[]);if(L.length)await Promise.race([loadList(L),new Promise(r=>setTimeout(r,8000))])}
  $('mStage').classList.remove('on');$('mRun').classList.remove('on');setRun(o);UI.go('battle')}
/* ---------- ผลด่านฟาร์ม ---------- */
function runWon(run,xg,ups){const d=daily();let rows='',title='';const was=run.mode==='cave'?caveMax():bossMax(run.cls);clearLv(run);
  const mx=run.mode==='cave'?CAVE_LV:BOSS_LV,unl=run.lv>was&&run.lv<mx?'<p class="rwu">🔓 ปลดล็อก Lv'+(run.lv+1)+' แล้ว!</p>':'';
  if(run.mode==='cave'){d.c++;const r=caveReward(run.lv);addStones(r);title='⛏️ ผ่านถ้ำหิน Lv'+run.lv+'!';
    rows=STONES.filter(([k])=>r[k]).map(([k,n])=>'<div class="rw">'+stoneIcon(k)+'<span>'+n+'</span><b>×'+r[k]+'</b></div>').join('')}
  else{d.b[run.cls]=(d.b[run.cls]||0)+1;const sl=EQ_SLOTS[Math.floor(Math.random()*3)];
    const t=bossRoll(run.lv);
    const g=newItem(run.cls,sl,t);title='👑 ชนะ '+BOSS_NAME[run.cls]+' Lv'+run.lv+'!';
    rows='<div class="rw big" data-it="1"></div><p class="rwn">'+esc(itemName(g.it))+' · <span style="color:'+EQ_TC[t]+'">T'+t+' '+EQ_TN[t]+'</span> · '+RN[run.cls]+'<br>'+eqTxt(eqVal(g.it))+(g.auto?'<br><small>กระเป๋าเต็ม — ย่อยเป็นหินให้อัตโนมัติ</small>':'')+'</p>';
    sfx('drop_item');run._it=g.it}
  window.Quest&&Quest.ev(run.mode,1);save();showResult(run,title,rows+unl+(xg?'<p class="rwx">⭐ XP ทีม +'+xg+(ups.length?' · LEVEL UP: '+esc(ups.join(', ')):'')+'</p>':''),true)}
function runLost(run){showResult(run,'💀 แพ้แล้ว…','<p class="rwx">แพ้ไม่เสียสิทธิ์รายวัน · ลองจัดทีมหรือตีบวกของแล้วมาใหม่</p>',false)}
function showResult(run,title,body,won){const m=$('mRun'),left=run.mode==='cave'?caveLeft():bossLeft(run.cls),again=left>0;
  m.innerHTML='<div class="res runr"><h3>'+title+'</h3>'+body+'<p class="rwl">'+(run.mode==='cave'?'ถ้ำหิน':'บอส '+BOSS_NAME[run.cls])+' · เหลือวันนี้ '+left+'/'+(run.mode==='cave'?DAILY.cave:DAILY.boss)+'</p>'+
   '<div class="rbtns">'+(again?'<button class="lbtn gold rAgain" type="button">'+(won?'อีกครั้ง':'ลองใหม่')+'</button>':'')+'<button class="lbtn purple rBack" type="button" data-back>เลือกด่าน</button></div></div>';
  const ib=m.querySelector('[data-it]');if(ib&&run._it)ib.appendChild(icon(run._it));
  m.classList.add('on');const ag=m.querySelector('.rAgain'),bk=m.querySelector('.rBack');let iv=0,done=false;
  const again2=()=>{if(done)return;done=true;clearInterval(iv);start({mode:run.mode,lv:run.lv,cls:run.cls})};
  bk.onclick=()=>{done=true;clearInterval(iv);m.classList.remove('on');UI.go('menu');const mx=run.mode==='cave'?CAVE_LV:BOSS_LV,op=run.mode==='cave'?caveOpen:L=>bossOpen(run.cls,L),nx=won&&run.lv<mx&&op(run.lv+1)?run.lv+1:run.lv;
    openStages(run.mode==='cave'?'cave':run.mode==='boss'?'lv':'top',run.cls,run.mode==='main'?null:{mode:run.mode,cls:run.cls,lv:nx})};
  if(ag){ag.onclick=again2;if(window.isAuto&&isAuto()){let n=4;ag.textContent=(won?'อีกครั้ง':'ลองใหม่')+' (ออโต้ '+n+')';
    iv=setInterval(()=>{if(done||!m.classList.contains('on')){clearInterval(iv);return}n--;if(n<=0)again2();else ag.textContent=(won?'อีกครั้ง':'ลองใหม่')+' (ออโต้ '+n+')'},1000)}}}
/* ---------- แท็บไอเทมในกระเป๋า ---------- */
let ISEL=null;
function renderTab(gr,pv,cap,f){const s=stones(),fc=f?ROLES[f-1]:null,all=inv(),list=all.filter(x=>!fc||x.c===fc).slice().sort((a,b)=>b.t-a.t||b.p-a.p||ROLES.indexOf(a.c)-ROLES.indexOf(b.c)||EQ_SLOTS.indexOf(a.s)-EQ_SLOTS.indexOf(b.s));
  list.forEach(it=>{const el=icon(it);el.classList.add('cell');if(ISEL===it.i)el.classList.add('sel');if(whoWears(it.i)!=null)el.classList.add('worn');el.onclick=()=>{ISEL=it.i;UI.renderBag()};gr.appendChild(el)});
  if(!list.length){const p=document.createElement('p');p.className='bempty';p.textContent=fc&&all.length?'ยังไม่มีของสาย'+RN[fc]+' — ลุยบอส '+BOSS_NAME[fc]+' เพื่อรับของสายนี้':'ยังไม่มีของ — ไปสู้บอสอาชีพที่ปุ่ม "ต่อสู้" เพื่อรับอาวุธ ชุด และเครื่องประดับ';gr.appendChild(p)}
  cap.textContent=(fc?RN[fc]+' '+list.length+' · ':'')+'ของ '+all.length+' / '+INV_CAP;markSeen();
  const it=list.find(x=>x.i===ISEL)||list[0];if(!it){pv.innerHTML='<p class="bempty">ถ้ำหินให้หินตีบวก · บอสอาชีพให้ของประจำอาชีพ</p>';return}ISEL=it.i;itemPanel(pv,it)}
/* แท็บวัตถุดิบ: หินตีบวก 3 ชนิด (ต่อไปเพิ่มวัตถุดิบอื่นได้ที่ MATS) */
const MATS=[['s1','ใช้ตีบวก +1 ถึง +4','ถ้ำหินตีบวกทุกระดับ · ย่อยของทุก tier'],['s2','ใช้ตีบวก +5 ถึง +7','ถ้ำหินตีบวก Lv4 ขึ้นไป · ย่อยของ T3 ขึ้นไป'],['s3','ใช้ตีบวก +8 ถึง +10','ถ้ำหินตีบวก Lv8 ขึ้นไป · ย่อยของ T5']];
let MSEL='s1';
function renderMat(gr,pv,cap){const s=stones();let tot=0;
  MATS.forEach(([k])=>{const n=s[k]||0;tot+=n;const el=document.createElement('button');el.type='button';el.className='mcell '+k+(MSEL===k?' sel':'')+(n?'':' zero');
    el.innerHTML=stoneIcon(k)+'<b>'+n.toLocaleString('en-US')+'</b>';el.onclick=()=>{MSEL=k;UI.renderBag()};gr.appendChild(el)});
  cap.textContent='วัตถุดิบ '+tot.toLocaleString('en-US')+' ชิ้น';
  const m=MATS.find(x=>x[0]===MSEL)||MATS[0],nm=STONES.find(x=>x[0]===m[0])[1],n=s[m[0]]||0,T=['','ธรรมดา','หายาก','ตำนาน'][+m[0][1]];
  pv.innerHTML='<div class="ip mp"><div class="ipi"><div class="mbig">'+stoneIcon(m[0])+'</div></div><div class="ipt"><h4>'+nm+'</h4><div class="rr">วัตถุดิบ · '+T+'</div><div class="ipv">มีอยู่ ×'+n.toLocaleString('en-US')+'</div><div class="ipw">'+m[1]+'</div></div></div>'+
    '<div class="iref"><span>📍 หาได้จาก: '+m[2]+'</span><button class="lbtn gold mGo" type="button">ไปถ้ำหิน</button></div>';
  pv.querySelector('.mGo').onclick=()=>{UI.go('menu');openStages('cave')}}
function itemPanel(pv,it){const w=whoWears(it.i),v=eqVal(it),can=it.p<EQ_MAXP,[sk,sn]=can?refCost(it.p):['',0],rate=can?REF_RATE[it.p]:0,have=(stones()[sk]||0);
  const sv=salvageOf(it),stn=k=>STONES.find(x=>x[0]===k)[1];
  pv.innerHTML='<div class="ip"><div class="ipi"></div><div class="ipt"><h4>'+esc(itemName(it))+'</h4><div class="rr"><span style="color:'+EQ_TC[it.t]+'">T'+it.t+' '+EQ_TN[it.t]+'</span> · '+EQ_SLN[it.s]+' · '+RN[it.c]+'</div><div class="ipv">'+eqTxt(v)+'</div>'+
   '<div class="ipw">'+(w!=null?'สวมใส่โดย '+esc(CH[w].n):'ยังไม่มีใครสวมใส่')+'</div></div></div>'+
   '<div class="iref">'+(can?'<span>ตีบวก +'+(it.p+1)+' · ใช้ '+stoneIcon(sk)+' '+stn(sk)+' ×'+sn+' (มี '+have+') · สำเร็จ '+Math.round(rate*100)+'%</span><button class="lbtn gold iRef" type="button" data-sfx="none"'+(have<sn?' disabled':'')+'>ตีบวก</button>':'<span>ตีบวกสูงสุดแล้ว (+'+EQ_MAXP+')</span>')+'</div>'+
   '<div class="isal"><span>ย่อยได้ '+STONES.filter(([k])=>sv[k]).map(([k])=>stoneIcon(k)+'×'+sv[k]).join(' ')+'</span><button class="lbtn purple iSal" type="button" data-sfx="none">ย่อย</button></div>';
  pv.querySelector('.ipi').appendChild(icon(it));
  const rb=pv.querySelector('.iRef');if(rb)rb.onclick=()=>refine(it);
  pv.querySelector('.iSal').onclick=()=>salvage(it)}
function refine(it){if(it.p>=EQ_MAXP)return;const[sk,sn]=refCost(it.p);if(!useStone(sk,sn)){sfx('deny');toast('หินไม่พอ');return}
  window.Quest&&Quest.ev('refine',1);const ok=Math.random()<REF_RATE[it.p];if(ok){it.p++;sfx('refine_ok');toast('✨ ตีบวกสำเร็จ! '+esc(itemName(it)))}else{sfx('refine_fail');toast('💥 ตีบวกไม่สำเร็จ — เสียหิน แต่ของยังอยู่')}
  save();UI.renderBag();playFx(document.querySelector('#bPrev .ipi'),ok?'rfx_ok':'rfx_fail',ok?.9:.7)}
/* เล่นสไปรต์เอฟเฟกต์ (manifest fx) ทับบนกล่อง DOM ด้วย CSS steps() */
function playFx(host,key,dur){const m=(window.MANIFEST&&MANIFEST.fx||{})[key];if(!host||!m)return;const el=document.createElement('span');el.className='dfx';
  el.style.cssText='background-image:url('+m.src+');aspect-ratio:'+m.w+'/'+m.h+';background-size:'+(m.frames*100)+'% 100%;animation:dfx '+dur+'s steps('+m.frames+',jump-none) forwards';
  host.appendChild(el);setTimeout(()=>el.remove(),dur*1000+80)}
function salvage(it){const w=whoWears(it.i);const go=()=>{if(w!=null){delete S.eq[w][it.s];if(!Object.keys(S.eq[w]).length)delete S.eq[w]}
    S.inv=inv().filter(x=>x.i!==it.i);if(!S.inv.length)delete S.inv;addStones(salvageOf(it));ISEL=null;window.Quest&&Quest.ev('salvage',1);sfx('salvage');toast('ย่อยแล้ว ได้หินตีบวก');save();UI.renderBag()};
  if(it.t>=3||it.p>0||w!=null){confirmBox('ย่อย '+esc(itemName(it))+' (T'+it.t+')'+(w!=null?' ที่ '+esc(CH[w].n)+' ใส่อยู่':'')+' ?',go)}else go()}
function confirmBox(txt,ok){const m=$('mRun');m.innerHTML='<div class="res runr"><h3>ยืนยัน</h3><p class="rwx">'+txt+'</p><div class="rbtns"><button class="lbtn gold cOk" type="button">ยืนยัน</button><button class="lbtn purple cNo" type="button" data-back>ยกเลิก</button></div></div>';
  m.classList.add('on');m.querySelector('.cOk').onclick=()=>{m.classList.remove('on');ok()};m.querySelector('.cNo').onclick=()=>m.classList.remove('on')}
/* ---------- ช่องสวมใส่ในหน้ารายละเอียดตัวละคร ---------- */
function renderSlots(pv,c){const box=document.createElement('div');box.className='eqs';const e=(S.eq&&S.eq[c.id])||{};
  const rr=pv.querySelector('.rr');if(rr){const cp=document.createElement('b');cp.className='cpv';cp.innerHTML=' · <i class="ic cp"></i>พลัง '+cpOf(c.id).toLocaleString('en-US');rr.appendChild(cp)}
  EQ_SLOTS.forEach(sl=>{const it=inv().find(x=>x.i===e[sl]),b=document.createElement('button');b.type='button';b.className='eqslot'+(it?' has':'');b.dataset.sfx='popup';
    if(it){b.appendChild(icon(it,true))}else{const e=uiSrc('eqe_'+sl);b.innerHTML=e?'<i class="ee"><img alt="" src="'+e+'"></i>':'<i>'+({wpn:'⚔️',arm:'🥋',acc:'💍'})[sl]+'</i>'}
    const l=document.createElement('small');l.textContent=it?eqTxt(eqVal(it)):EQ_SLN[sl]+' ว่าง';b.appendChild(l);b.onclick=()=>pick(c,sl);box.appendChild(b)});
  const au=document.createElement('button');au.type='button';au.className='eqauto'+(canUpgrade(c.id)?' dot':'');au.dataset.sfx='none';au.innerHTML='<i class="ic auto"></i><small>ใส่ของ<br>ดีสุด</small>';
  au.onclick=()=>{autoEquip([c.id]);UI.renderBag()};box.appendChild(au);
  const sk=pv.querySelector('.sk');pv.insertBefore(box,sk)}
function pick(c,sl){const m=$('mRun'),cur=(S.eq&&S.eq[c.id]||{})[sl],list=inv().filter(x=>x.c===c.role&&x.s===sl).sort((a,b)=>b.t-a.t||b.p-a.p);
  m.innerHTML='<div class="res runr pk"><h3>'+EQ_SLN[sl]+' · '+esc(c.n)+'</h3><p class="rwl">ใส่ได้เฉพาะของอาชีพ'+RN[c.role]+'</p><div class="pkl"></div><div class="rbtns">'+(cur?'<button class="lbtn purple pkOff" type="button">ถอดออก</button>':'')+'<button class="lbtn purple pkX" type="button" data-back>ปิด</button></div></div>';
  const L=m.querySelector('.pkl');
  list.forEach(it=>{const w=whoWears(it.i),r=document.createElement('button');r.type='button';r.className='pkr'+(it.i===cur?' on':'');r.appendChild(icon(it,true));
    const t=document.createElement('span');t.innerHTML='<b>'+esc(itemName(it))+'</b><small>T'+it.t+' '+EQ_TN[it.t]+' · '+eqTxt(eqVal(it))+(w!=null&&w!==c.id?' · ใส่อยู่ที่ '+esc(CH[w].n):'')+'</small>';r.appendChild(t);
    r.onclick=()=>{equip(c.id,sl,it.i);m.classList.remove('on')};L.appendChild(r)});
  if(!list.length)L.innerHTML='<p class="bempty">ยังไม่มี'+EQ_SLN[sl]+'ของอาชีพ'+RN[c.role]+' — ได้จากบอส '+BOSS_NAME[c.role]+'</p>';
  const off=m.querySelector('.pkOff');if(off)off.onclick=()=>{equip(c.id,sl,null);m.classList.remove('on')};m.querySelector('.pkX').onclick=()=>m.classList.remove('on');m.classList.add('on')}
function equip(cid,sl,itemId){S.eq=S.eq||{};if(itemId!=null){const w=whoWears(itemId);if(w!=null&&S.eq[w]){delete S.eq[w][sl];if(!Object.keys(S.eq[w]).length)delete S.eq[w]}}
  const e=S.eq[cid]||(S.eq[cid]={});if(itemId==null)delete e[sl];else e[sl]=itemId;if(!Object.keys(e).length)delete S.eq[cid];if(!Object.keys(S.eq).length)delete S.eq;
  sfx(itemId==null?'back':'confirm');save();UI.renderBag()}
/* ---------- 8.2 พลังรวม (CP) · ใส่ของดีที่สุดอัตโนมัติ · จุดแดงแจ้งเตือน ---------- */
const eqScore=it=>it?EQ_TMUL[it.t]*(1+EQ_PLUS*it.p):0;
function cpOf(id){const c=CH[id];if(!c||!(id in S.own))return 0;const s=stat(c,S.own[id]||1,lvOf(id)),e=eqBonus(id);
  const atk=(s.atk+e.atk)*s.spd*(1+e.spd)*(1+.5*Math.min(.6,e.gx)),hp=(s.hp+e.hp)/(1-Math.min(.5,e.dr));
  return Math.round(atk*20+hp*1.5+starsOf(id)*60)}
const teamCP=t=>(t||S.team||[]).reduce((a,id)=>a+(id!=null?cpOf(id):0),0);
function bestFor(id,sl){const c=CH[id];let b=null;inv().forEach(it=>{if(it.c!==c.role||it.s!==sl)return;const w=whoWears(it.i);if(w!=null&&w!==id)return;if(!b||eqScore(it)>eqScore(b))b=it});return b}
function curOf(id,sl){const e=S.eq&&S.eq[id];return e?inv().find(x=>x.i===e[sl]):null}
function canUpgrade(id){return id!=null&&id in S.own&&EQ_SLOTS.some(sl=>{const b=bestFor(id,sl),c=curOf(id,sl);return b&&eqScore(b)>eqScore(c)})}
function autoEquip(ids){let n=0;(ids||[]).forEach(id=>{if(id==null||!(id in S.own))return;EQ_SLOTS.forEach(sl=>{const b=bestFor(id,sl),c=curOf(id,sl);
  if(b&&eqScore(b)>eqScore(c)){S.eq=S.eq||{};S.eq[id]=S.eq[id]||{};S.eq[id][sl]=b.i;n++}})});
  if(n){sfx('confirm');save()}else sfx('deny');toast(n?'⚡ ใส่ของที่ดีกว่าให้แล้ว '+n+' ชิ้น':'ใส่ของดีที่สุดอยู่แล้ว');return n}
const SEENK=()=>'ph_seenItem_'+(window.PH_SAVE_KEY||'');
function newItems(){let s=0;try{s=+localStorage.getItem(SEENK())||0}catch(e){}return inv().filter(x=>x.i>s).length}
function markSeen(){const m=inv().reduce((a,x)=>Math.max(a,x.i),0);try{if(m)localStorage.setItem(SEENK(),String(m))}catch(e){}}
/* จุดแดง: กระเป๋า = ของใหม่ / ทีมมีของดีกว่าให้ใส่ / อัพดาวได้ · ต่อสู้ = ยังมีสิทธิ์ถ้ำหินหรือบอสวันนี้ (ที่ปลดแล้ว) */
function badges(){const team=(S.team||[]).filter(x=>x!=null),star=Object.keys(S.own).some(k=>{const st=starsOf(+k);return st<MAX_STAR&&(S.shards[k]||0)>=STAR_COST[st]});
  const up=team.some(canUpgrade),nw=newItems()>0,fight=caveLeft()>0||ROLES.some(k=>bossLeft(k)>0);
  return{bag:nw||up||star,items:nw,chars:up||star,battle:fight}}
window.Items={cpOf,teamCP,autoEquip,canUpgrade,badges,markSeen,newItems,playFx,openStages,start,runWon,runLost,renderTab,renderMat,renderSlots,daily,_newItem:newItem,_addStones:addStones,_refine:refine,_salvage:salvage,_equip:equip};
})();
