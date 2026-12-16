/* ===== Game UI: เมนูหลัก · ต่อสู้ · จัดทีม 3 ทีม · กระเป๋าตัวละคร · กาชา =====
   โหลดหลัง game.js: เขียนทับเฉพาะฟังก์ชัน "หน้าจอ" ของเดิม (hud, draw_team, tut, toast, render, loop, startGame, detail, idx)
   ส่วนระบบเกม (ต่อสู้ ศัตรู บอส กาชา ตัวละคร ด่าน เซฟ) ใช้ของเดิมทั้งหมด */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const ROLE={w:'⚔️',a:'🏹',t:'🛡️',m:'🔮',h:'💚'},RARN={R:'R',SR:'SR',SSR:'SSR',SSRP:'SSR+'};
const nm=c=>c.n.replace(/^[^\p{L}\p{N}]+/u,'');
const owned=()=>CH.filter(c=>S.own[c.id]).sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id);
const hasTeam=()=>S.team.some(x=>x!=null);
const PC={},BIG={};
const portrait=c=>portraitURL(c),bigImg=c=>portraitURL(c,true);
let screen='title',inited=false,bound=false;
function ensureTeams(){const e=()=>[null,null,null,null];if(!S.teams||typeof S.teams!=='object'||Array.isArray(S.teams)){S.teams={"1":(S.team||e()).slice(),"2":e(),"3":e()};S.activeTeam=1}
  for(const k of['1','2','3'])if(!Array.isArray(S.teams[k]))S.teams[k]=e();if(!(S.activeTeam>=1&&S.activeTeam<=3))S.activeTeam=1}
/* ป้ายอาชีพ: ใช้ไอคอนภาพ (assets3/ui/class_*.png) ถ้าไม่มีภาพใช้อีโมจิแทน */
function roleIco(el,r){const src=uiSrc('class_'+r);if(src){el.textContent='';el.classList.add('ico');el.style.backgroundImage='url('+src+')'}else{el.classList.remove('ico');el.style.backgroundImage='';el.textContent=ROLE[r]}}
function card(c,o){o=o||{};const d=document.createElement('div');d.className='cc r-'+c.r+(o.cls?' '+o.cls:'');
  const rb=document.createElement('i');rb.className='rb';roleIco(rb,c.role);d.appendChild(rb);
  const im=document.createElement('img');im.src=portrait(c);im.alt='';d.appendChild(im);
  const n=document.createElement('b');n.className='nm';n.textContent=nm(c);d.appendChild(n);
  const st=document.createElement('em');st.className='st';st.textContent=o.rar?RARN[c.r]:starTxt(starsOf(c.id));d.appendChild(st);
  if(!o.rar&&c.id in S.own){const lv=document.createElement('i');lv.className='lvb';lv.textContent=lvOf(c.id);lv.style.backgroundImage='url('+uiSrc('lvbadge_'+c.r)+')';lv.title='เลเวล';d.appendChild(lv)}
  if(o.mark){const u=document.createElement('u');u.className='mk';u.textContent='✔';d.appendChild(u)}
  if(o.tag){const t=document.createElement('i');t.className='rt';t.textContent=o.tag;d.appendChild(t)}
  return d}
/* ---------- สลับหน้า ---------- */
const MAP={title:'scTitle',menu:'scMenu',battle:'scBattle',team:'scTeam',bag:'scBag',gacha:'scGacha'};
function go(name){{const bi=$('bgImg');if(bi){const R=window.getRun?getRun():{},bb=R.mode==='boss'?uiSrc('bg_boss_'+R.cls):R.mode==='cave'?uiSrc('bg_cave'):'',want=name==='battle'&&bb?bb:name==='battle'&&uiSrc('battle_bg')?uiSrc('battle_bg'):(name==='menu'||name==='team'||name==='bag')&&uiSrc('menu_bg')?uiSrc('menu_bg'):'assets1/bg.webp';if(bi.getAttribute('src')!==want)bi.setAttribute('src',want);$('stage').classList.toggle('bbg',name==='battle')}}if(window.Snd)Snd.bgm(name==='battle'?'battle':'menu');
  screen=name;ensureTeams();
  document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===MAP[name]));
  $('stage').dataset.scr=name;$('cv').style.display=name==='battle'?'block':'none';
  ['mDetail','mResult','mIndex','mProfile','mStage','mRun','mMail','mAdmin','mQuest'].forEach(i=>{const e=$(i);if(e)e.classList.remove('on')});{const md=$('mDefeat');if(md&&name!=='battle'){md.classList.remove('on');md._arm=null}}if(name!=='menu'&&!$('mNick').dataset.first)$('mNick').classList.remove('on');$('picker').classList.add('hidden');
  if(name==='menu'){const ids=S.team.filter(x=>x!=null);Title.setLineup(ids);Title.setMode('menu');buildMenu();if(window.Mail)Mail.refresh();if(window.Quest)Quest.dot()}
  else if(name==='title'){Title.setMode('title')}else Title.setMode('off');
  if(name!=='gacha'&&window.Gacha)Gacha.stop();
  if(name==='team')openTeam();if(name==='bag')openBag();if(name==='gacha')openGacha();if(name==='battle')enterBattle();
  hudUI();window.tut()}
const avatarChar=()=>(S.avatar!=null&&S.own[S.avatar]&&CH[S.avatar])||CH[S.team.find(x=>x!=null)]||owned()[0];
function buildMenu(){const av=avatarChar();$('mAv').style.backgroundImage=av?'url('+portrait(av)+')':'none';
  $('mName').textContent=S.name||'ผู้เล่น';
  if(!S.name&&!window.__noNamePrompt&&!$('mNick').classList.contains('on'))setTimeout(()=>{if(!S.name&&screen==='menu')openNameDlg(true)},300)}
/* ===== ตั้งชื่อ / เปลี่ยนชื่อ (ครั้งแรกตอนเข้าเกม = บังคับ ฟรี · เปลี่ยนครั้งแรกฟรี · ครั้งต่อไป 5,000 เพชร) ===== */
function openNameDlg(first){const m=$('mNick'),cost=first||!(S.nameN>0)?0:RENAME_COST;m.dataset.first=first?'1':'';
  m.innerHTML='<div class="res nick"><h3>'+(first?'ตั้งชื่อในเกม':'เปลี่ยนชื่อ')+'</h3><p class="nkHint">'+(first?'ตั้งชื่อที่จะแสดงในเกม (2–12 ตัวอักษร)':'ชื่อใหม่ 2–12 ตัวอักษร')+'</p>'+
   '<input id="nkIn" type="text" maxlength="24" autocomplete="off" spellcheck="false"><p class="nkCost"></p><p class="nkErr"></p>'+
   '<div class="nkBtns"><button id="nkOk" class="lbtn gold" type="button">ยืนยัน</button>'+(first?'':'<button id="nkNo" class="lbtn purple" type="button">ยกเลิก</button>')+'</div></div>';
  const inp=$('nkIn'),err=m.querySelector('.nkErr');inp.value=first?'':(S.name||'');
  m.querySelector('.nkCost').innerHTML=first?'':(cost?'ค่าเปลี่ยนชื่อ <b>💎 '+cost.toLocaleString()+'</b> (คุณมี '+S.gems.toLocaleString()+')':'เปลี่ยนชื่อครั้งแรก <b>ฟรี</b> · ครั้งต่อไปใช้ 💎 '+RENAME_COST.toLocaleString());
  const ok=()=>{const n=cleanName(inp.value);if(!nameOk(n)){err.textContent='ชื่อต้องยาว 2–12 ตัวอักษร';window.Snd&&Snd.sfx('deny');return}
    if(!first&&n===S.name){m.classList.remove('on');return}
    if(cost&&S.gems<cost){err.textContent='💎 เพชรไม่พอ ต้องใช้ '+cost.toLocaleString()+' เพชร';window.Snd&&Snd.sfx('deny');return}
    if(cost)S.gems-=cost;if(!first&&S.name)S.nameN=(S.nameN||0)+1;S.name=n;commit();hud();buildMenu();m.classList.remove('on');m.dataset.first='';
    toast(first?'ยินดีต้อนรับ '+n+'!':'เปลี่ยนชื่อเป็น '+n+' แล้ว'+(cost?' (−💎'+cost.toLocaleString()+')':''));if($('mProfile').classList.contains('on'))renderProfile()};
  $('nkOk').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter')ok()};if($('nkNo'))$('nkNo').onclick=()=>m.classList.remove('on');
  m.classList.add('on');setTimeout(()=>inp.focus(),50)}
window.openNameDlg=openNameDlg;
/* ===== โปรไฟล์: รูป (เลือกจากตัวละครที่มี) · ชื่อ (แตะเพื่อเปลี่ยน) · เวฟไกลสุด · ทีมปัจจุบัน ===== */
let PF_RAF=0;
function selectText(el){try{const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}}
function renderProfile(){const m=$('mProfile'),av=avatarChar(),cost=S.nameN>0?RENAME_COST:0;
  m.innerHTML='<div class="res prof2"><h3>โปรไฟล์</h3><div class="pfTop"><div class="pfAv"></div><div class="pfInfo">'+
   '<button class="pfName" type="button" title="แตะเพื่อเปลี่ยนชื่อ"><span></span><i>✎</i></button><small class="pfCost"></small>'+
   '<div class="pfBest"><div class="pfBadge"><b></b></div><span>เวฟไกลสุด</span></div></div></div>'+
   '<div class="pfUid"><span>UID</span><code></code><button class="pfCopy" type="button">คัดลอก</button></div>'+
   '<div class="pfSec">ทีมปัจจุบัน (ทีม '+S.activeTeam+')</div><canvas class="pfTeam" width="540" height="300"></canvas>'+
   '<div class="pfSec">รูปโปรไฟล์ <small>(ใช้ได้เฉพาะตัวละครที่มีแล้ว)</small></div><div class="pfGrid"></div>'+
   '<button class="lbtn purple pfClose" type="button">ปิด</button></div>';
  m.querySelector('.pfAv').style.backgroundImage=av?'url('+bigImg(av)+')':'none';
  m.querySelector('.pfName span').textContent=S.name||'ผู้เล่น';m.querySelector('.pfBest b').textContent=S.best;
  m.querySelector('.pfCost').textContent=cost?'เปลี่ยนชื่อ 💎 '+cost.toLocaleString():'เปลี่ยนชื่อครั้งแรกฟรี';
  {const u=window.__FB&&__FB.currentUser&&__FB.currentUser(),id=u?u.uid:'-',cd=m.querySelector('.pfUid code');cd.textContent=id;
   m.querySelector('.pfCopy').onclick=()=>{const done=()=>{window.Snd&&Snd.sfx('confirm');toast('คัดลอก UID แล้ว')};
     if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(id).then(done,()=>{selectText(cd);toast('กดค้างที่รหัสเพื่อคัดลอก')});else{selectText(cd);toast('กดค้างที่รหัสเพื่อคัดลอก')}}}
  m.querySelector('.pfName').onclick=()=>openNameDlg(false);m.querySelector('.pfClose').onclick=closeProfile;
  const g=m.querySelector('.pfGrid');
  CH.slice().sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id).forEach(c=>{const own=!!S.own[c.id],b=document.createElement('button');b.type='button';
    b.className='pfPick r-'+c.r+(own?'':' lock')+(av&&av.id===c.id?' on':'');b.innerHTML='<img alt=""><i></i>';b.querySelector('img').src=portrait(c);b.title=nm(c)+(own?'':' (ยังไม่มี)');
    if(!own)b.querySelector('i').style.backgroundImage='url('+uiSrc('lock')+')';
    b.onclick=()=>{if(!own){window.Snd&&Snd.sfx('deny');toast('🔒 ยังไม่มี '+c.n+' — สุ่มให้ได้ก่อนถึงจะใช้เป็นรูปโปรไฟล์ได้');return}S.avatar=c.id;commit();buildMenu();renderProfile()};g.appendChild(b)});
  const cv=m.querySelector('.pfTeam'),x=cv.getContext('2d'),ids=S.team.slice(),t0=performance.now();cancelAnimationFrame(PF_RAF);
  const draw=now=>{if(!m.classList.contains('on')||!cv.isConnected)return;const t=(now-t0)/1000;x.clearRect(0,0,cv.width,cv.height);
    const n=ids.length,sc=Math.min(.95,190/BODY_H);
    if(!ids.some(i=>i!=null)){x.fillStyle='#cbb8ff';x.font='bold 26px sans-serif';x.textAlign='center';x.fillText('ยังไม่ได้จัดทีม',cv.width/2,cv.height/2)}
    ids.forEach((id,i)=>{const px=cv.width*(.08+.84*(i+.5)/n),py=cv.height-84;x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(px,py,40,9,0,0,7);x.fill();
      if(id!=null&&CH[id])drawCalm(x,CH[id],t+i*1.1,px,py,sc,false)});
    PF_RAF=requestAnimationFrame(draw)};
  m.classList.add('on');PF_RAF=requestAnimationFrame(draw)}
function closeProfile(){$('mProfile').classList.remove('on');cancelAnimationFrame(PF_RAF)}
window.openProfile=()=>{renderProfile();window.Snd&&Snd.sfx('popup')};
function hudUI(){if(!inited)return;const gm=(S.gems||0).toLocaleString('en-US');$('mGem').textContent=gm;$('gGem').textContent=gm;
  const R=window.getRun?getRun():{mode:'main'};if(R.mode==='boss'){$('bWave').textContent=BOSS_NAME[R.cls];$('bBoss').textContent='BOSS Lv'+R.lv;$('bBoss').classList.remove('hidden')}
  else if(R.mode==='cave'){$('bWave').textContent='ถ้ำหิน Lv'+R.lv;$('bBoss').textContent='เวฟ '+R.w+'/5';$('bBoss').classList.remove('hidden')}
  else{$('bWave').textContent='WAVE '+S.wave;$('bBoss').textContent='BOSS WAVE!';$('bBoss').classList.toggle('hidden',S.wave%5!==0)}$('mBest').textContent='ด่านสูงสุด '+S.best;
  if(window.Items){$('mCP').innerHTML='<i class="ic cp"></i>พลังทีม '+Items.teamCP().toLocaleString('en-US');const B=Items.badges();
    document.querySelector('.nav .nb.bag').classList.toggle('dot',B.bag);document.querySelector('.nav .nb.battle').classList.toggle('dot',B.battle);
    const ti=document.querySelector('#bagPanel .btab[data-t="i"]'),tc=document.querySelector('#bagPanel .btab[data-t="c"]');if(ti)ti.classList.toggle('dot',B.items);if(tc)tc.classList.toggle('dot',B.chars)}}
/* ---------- ต่อสู้ ---------- */
/* 8.5 จำความเร็วเกม (x1/x2/x4) ไว้ในเครื่อง — เข้าด่านใหม่ใช้ค่าเดิม ไม่ต้องกดใหม่ */
const savedSpd=()=>{try{const v=+localStorage.getItem('ph_spd');return v===2||v===4?v:1}catch(e){return 1}};
function enterBattle(){pause=false;spd=savedSpd();$('spdTx').textContent='x'+spd;$('pa').classList.remove('pulse');startWave()}
window.draw_team=function(){const t=$('team');if(!t)return;t.innerHTML='';
  U.filter(u=>u.side==0).sort((a,b)=>a.slot-b.slot).forEach(u=>{const c=u.d,d=document.createElement('div');d.className='bc r-'+c.r;
    d.innerHTML='<i class="rb"></i><img alt=""><div class="bi"><b class="hpt"></b><div class="bar"><i></i><u class="shb"></u></div><b class="mpt"></b><div class="bar mp"><i></i></div><em class="st"></em></div>';
    roleIco(d.querySelector('.rb'),c.role);d.querySelector('img').src=portrait(c);d.querySelector('.st').textContent='Lv'+lvOf(u.tid)+' '+'★'.repeat(starsOf(u.tid));
    u.bar=d.querySelector('.bar i');u.shb=d.querySelector('.shb');u.ht=d.querySelector('.hpt');u.sgb=d.querySelector('.bar.mp i');u.sgt=d.querySelector('.mpt');u.card=d;t.appendChild(d)})};
function updCards(){U.forEach(u=>{if(u.side==0&&u.bar){const tot=Math.max(u.mh,u.hp+(u.shield||0));u.bar.style.width=(100*Math.max(0,u.hp/tot))+'%';
  if(u.shb){u.shb.style.left=(100*Math.max(0,u.hp/tot))+'%';u.shb.style.width=(100*(u.shield||0)/tot)+'%'}u.ht.textContent='HP '+Math.ceil(u.hp)+(u.shield>0?' +'+Math.ceil(u.shield):'');const k=u.sg||0;u.sgb.style.width=(100*k/8)+'%';u.sgb.classList.toggle('full',k>=8);u.sgt.textContent=k>=8?'SKILL!':'MP '+k+'/8';u.card.classList.toggle('dead',u.hp<=0)}})}
let lt=0;
window.loop=function(ts){const dt=Math.min(.05,(ts-lt)/1000||0);lt=ts;if(screen==='battle'){if(!pause)tick(dt*spd);window.render();updCards()}requestAnimationFrame(window.loop)};
/* ---------- จัดทีม (3 ทีม × 4 ตัว) ---------- */
const TF={tab:1,draft:null,sel:-1,swap:false,ss:-1};
function openTeam(){ensureTeams();TF.draft={};for(const k of['1','2','3'])TF.draft[k]=S.teams[k].slice();TF.tab=S.activeTeam||1;TF.swap=false;TF.ss=-1;renderTeam()}
function renderTeam(){
  for(let i=1;i<=3;i++){const b=$('tTab'+i);b.classList.toggle('on',TF.tab===i);b.textContent='ทีม '+i+(S.activeTeam===i?' ⚔':'')}
  const t=TF.draft[String(TF.tab)];
  for(let i=0;i<4;i++){const el=$('tSlot'+i);el.innerHTML='';const id=t[i];
    if(id!=null&&CH[id])el.appendChild(card(CH[id],{mark:false}));else{const p=document.createElement('span');p.className='plus';p.textContent='+';el.appendChild(p)}
    el.classList.toggle('swp',TF.ss===i)}
  $('tSwap').classList.toggle('on',TF.swap);
  if(window.Items){$('tCP').textContent=Items.teamCP(t).toLocaleString('en-US');$('tAuto').classList.toggle('dot',t.some(Items.canUpgrade))}}
function openPicker(i){TF.sel=i;const gr=$('pkGrid');gr.innerHTML='';const cur=TF.draft[String(TF.tab)],list=owned();
  if(!list.length){const p=document.createElement('p');p.style.cssText='grid-column:1/-1;text-align:center;font-weight:700';p.textContent='ยังไม่มีตัวละคร ไปสุ่มที่กาชาก่อนนะ';gr.appendChild(p)}
  list.forEach(c=>{const el=card(c,{mark:cur.includes(c.id)});el.onclick=()=>pick(c.id);gr.appendChild(el)});
  $('pkT').textContent='เลือกตัวละครลงช่อง '+(i+1);$('pkRm').classList.toggle('hidden',cur[i]==null);$('picker').classList.remove('hidden')}
function pick(id){const t=TF.draft[String(TF.tab)],j=t.indexOf(id);if(j>=0&&j!==TF.sel)t[j]=null;t[TF.sel]=id;$('picker').classList.add('hidden');renderTeam();window.tut()}
function slotTap(i){const t=TF.draft[String(TF.tab)];
  if(TF.swap){if(TF.ss<0){if(t[i]!=null)TF.ss=i}else{const a=TF.ss;[t[a],t[i]]=[t[i],t[a]];TF.ss=-1}renderTeam();return}
  openPicker(i)}
function confirmTeam(){const t=TF.draft[String(TF.tab)];if(!t.some(x=>x!=null)){toast('ทีมนี้ยังว่าง ใส่ตัวละครอย่างน้อย 1 ตัวก่อนนะ');return}
  const T2={};for(const k of['1','2','3'])T2[k]=TF.draft[k].slice();S.teams=T2;S.activeTeam=TF.tab;S.team=T2[String(TF.tab)].slice();
  if(S.tut==1||S.tut==2)S.tut=3;commit();toast('✔ บันทึกทีม '+TF.tab+' เป็นทีมต่อสู้แล้ว');go('menu')}
/* ---------- กระเป๋าตัวละคร ---------- */
const BG={f:0,sel:null,t:'c'};
const FILT=[()=>true,...ROLES.map(r=>c=>c.role===r)];   // ทั้งหมด · นักรบ · นักยิง · แทงค์ · นักเวท · ซัพพอร์ต
function openBag(){BG.sel=null;renderBag()}
/* กระเป๋า: แท็บ ตัวละคร / ไอเทม / เศษตัวละคร · ใช้เศษอัพดาวได้จากแผงรายละเอียด */
const PUZ='<svg class="puz" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="pzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".55" stop-color="#f6c12e"/><stop offset="1" stop-color="#c77a0a"/></linearGradient></defs><path d="M3.5 7.5h4.2a2.6 2.6 0 1 1 5.1 0h4.2v4.2a2.6 2.6 0 1 1 0 5.1v4.2h-4.2a2.6 2.6 0 1 0-5.1 0H3.5v-4.2a2.6 2.6 0 1 0 0-5.1z" fill="url(#pzg)" stroke="#5a2a00" stroke-width="1.3" stroke-linejoin="round"/></svg>';
function shardCard(c){const d=document.createElement('div'),n=S.shards[c.id]||0,s=starsOf(c.id),need=STAR_COST[s];
  d.className='shc r-'+c.r+(BG.sel===c.id?' sel':'')+(need&&n>=need?' can':'');
  d.innerHTML='<div class="pf"><img alt=""></div><img class="puz" alt=""><b class="cnt"></b><small class="pg"></small>';d.querySelector('.pf').style.backgroundImage='url('+uiSrc('slot_'+c.r)+')';d.querySelector('.puz').src=uiSrc('puzzle');
  d.querySelector('img').src=portrait(c);d.querySelector('.cnt').textContent=n;
  d.querySelector('.pg').textContent=need?(n+'/'+need):'ดาวเต็ม';d.title=c.n;return d}
function renderBag(){setTimeout(hudUI,0);
  document.querySelectorAll('#bagPanel .btab').forEach(b=>b.classList.toggle('on',b.dataset.t===BG.t));
  $('bagPanel').dataset.tab=BG.t;
  const list=owned(),gr=$('bGrid'),pv=$('bPrev');gr.innerHTML='';pv.innerHTML='';
  document.querySelectorAll('#bagPanel .flt').forEach(b=>b.classList.toggle('on',+b.dataset.f===BG.f));
  const msg=t=>{const p=document.createElement('p');p.className='bempty';p.textContent=t;gr.appendChild(p)};
  if(BG.t==='m'){if(window.Items){Items.renderMat(gr,pv,$('bCap'));return}msg('ยังไม่มีวัตถุดิบ');return}
  if(BG.t==='i'){if(window.Items){Items.renderTab(gr,pv,$('bCap'),BG.f);return}msg('ยังไม่มีไอเทม');$('bCap').textContent='ไอเทม 0';return}
  if(BG.t==='s'){const sl=CH.filter(c=>(S.shards[c.id]||0)>0||c.id in S.own).filter(FILT[BG.f]);
    sl.forEach(c=>{const el=shardCard(c);el.onclick=()=>{BG.sel=c.id;renderBag()};gr.appendChild(el)});
    if(!sl.length)msg('ยังไม่มีเศษตัวละคร — สุ่มได้ตัวซ้ำจะได้เศษ +'+SHARD_DUP);
    $('bCap').textContent='เศษรวม '+Object.values(S.shards).reduce((a,b)=>a+b,0)}
  else{const shown=list.filter(FILT[BG.f]);
    shown.forEach(c=>{const el=card(c,{mark:S.team.includes(c.id),cls:BG.sel===c.id?'sel':''});el.onclick=()=>{BG.sel=c.id;renderBag()};gr.appendChild(el)});
    if(!shown.length)msg(list.length?'ไม่มีตัวละครในหมวดนี้':'ยังไม่มีตัวละคร ไปสุ่มที่กาชาได้เลย');
    $('bCap').textContent='ตัวละคร '+list.length+' / '+CH.length}
  const c=CH[BG.sel]&&(BG.sel in S.own||(S.shards[BG.sel]||0)>0)?CH[BG.sel]:(gr.querySelector('.cc,.shc')?list.filter(FILT[BG.f])[0]:null);
  if(!c){pv.textContent='เลือกตัวละครเพื่อดูรายละเอียด';return}
  const own=c.id in S.own,st=starsOf(c.id),L=lvOf(c.id),s=stat(c,S.own[c.id]||1,L),n=S.shards[c.id]||0,need=STAR_COST[st],sp=skillParams(c,st);
  pv.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  pv.innerHTML='<img class="big" alt=""><h4></h4><div class="rr"></div><div class="stt"></div><div class="stars"></div><div class="lvx"><img class="xo" alt=""><b></b><div class="xb"><i></i></div><small></small></div><div class="up"><div class="bar"><i></i><span></span></div><button class="upb" type="button"><span></span></button></div><div class="sk"></div>';
  pv.querySelector('img').src=bigImg(c);pv.querySelector('h4').textContent=nm(c);
  pv.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+(own?'':' · ยังไม่มีตัวละคร');
  {const sw=pv.querySelector('.stars');for(let i=0;i<MAX_STAR;i++){const im=document.createElement('img');im.alt='';im.src=uiSrc(i<st?'star_on':'star_off');sw.appendChild(im)}if(!own)sw.style.display='none'}
  {const ic=k=>'<img class="si" alt="" src="'+uiSrc('ic_stat_'+k)+'">';const e=own&&typeof eqBonus==='function'?eqBonus(c.id):{hp:0,atk:0,spd:0},pl=v=>v?'<em class="eqp">+'+v+'</em>':'';
   pv.querySelector('.stt').innerHTML=ic('hp')+s.hp+pl(e.hp)+' '+ic('atk')+s.atk+pl(e.atk)+' '+ic('spd')+(s.spd*(1+e.spd)/1.4).toFixed(2)+'/วิ'}
  const bar=pv.querySelector('.bar'),btn=pv.querySelector('.upb');if(btn)btn.dataset.sfx='none';   // เสียงของปุ่มนี้ = ui_starup (เล่นเมื่ออัพสำเร็จ)
  if(!own||!need){bar.querySelector('i').style.width='100%';bar.querySelector('span').textContent=own?'🧩 '+n+' · ดาวเต็มแล้ว':'🧩 '+n+' · ต้องมีตัวละครก่อน';btn.disabled=true;btn.querySelector('span').textContent=own?'ดาวเต็ม':'ยังไม่มีตัวละคร'}
  else{bar.querySelector('i').style.width=Math.min(100,n/need*100)+'%';bar.querySelector('span').textContent='🧩 '+n+' / '+need;
    btn.disabled=n<need;btn.querySelector('span').textContent='อัพเป็น '+(st+1)+' ดาว · '+need+' เศษ';
    btn.onclick=()=>{if(starUp(c.id)){toast('⭐ '+c.n+' ขึ้นเป็น '+(st+1)+' ดาว!');window.Snd&&Snd.sfx('starup');renderBag()}}}
  {const lx=pv.querySelector('.lvx'),nd=xpNeed(L),x=(S.xp&&S.xp[c.id])||0;lx.querySelector('b').textContent='Lv '+L;lx.querySelector('.xo').src=uiSrc('exp_orb');{const xb=lx.querySelector('.xb');requestAnimationFrame(()=>xb.style.setProperty('--xbw',xb.clientWidth+'px'))}lx.querySelector('i').style.width=(L>=LV_CAP?100:Math.min(100,x/nd*100))+'%';lx.querySelector('small').textContent=L>=LV_CAP?'เลเวลสูงสุด':'XP '+x+' / '+nd;if(!own)lx.style.display='none'}
  {const u=c.skill.up||{},sk=pv.querySelector('.sk');sk.innerHTML='';
   const a=document.createElement('div');a.className='skh';a.innerHTML='<img class="si" alt="">';a.querySelector('img').src=uiSrc('skill_scroll');a.appendChild(document.createTextNode(c.skill.name+' (พลังสกิล '+Math.round(sp.pow*100)+'%) — '+c.skill.desc));sk.appendChild(a);
   [3,6].forEach(k=>{if(!u[k])return;const e=document.createElement('div');e.className='ms'+(st>=k?' on':'');e.innerHTML='<img class="si" alt="">';e.querySelector('img').src=uiSrc(st>=k?'unlock':'lock');e.appendChild(document.createTextNode(k+'★: '+u[k].txt));sk.appendChild(e)})}
  if(own&&window.Items)Items.renderSlots(pv,c)}
/* ---------- กาชา ---------- */
function openGacha(){if(window.Gacha)Gacha.open()}
window.idx=function(){const m=$('mIndex');m.innerHTML='<div class="res"><h3>📖 ตัวละครทั้งหมดในตู้</h3><p style="margin:0;text-align:center;font-size:max(11px,3cqw);color:#e6dcff;line-height:1.5">อัตรา: SSR+ '+RATES.SSRP+'% · SSR '+RATES.SSR+'% · SR '+RATES.SR+'% · R '+RATES.R+'%<br>ถ้าสุ่มได้ระดับที่ยังไม่มีตัวละครในตู้ ระบบจะให้ตัวละครระดับรองลงมา · การันตี SSR+ ทุก '+PITY+' ครั้ง</p><div class="grid gall"></div><button class="lbtn purple" type="button">ปิด</button></div>';
  const gr=m.querySelector('.grid');CH.slice().sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id).forEach(c=>{const el=card(c,{rar:true,mark:!!S.own[c.id]});el.onclick=()=>window.detail(c.id);gr.appendChild(el)});
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
window.detail=function(id){const c=CH[id],o=S.own[id]||0,s=stat(c,o||1,lvOf(id)),m=$('mDetail');
  m.innerHTML='<div class="dt"><img alt=""><div class="in"><h3></h3><div class="rr"></div><div class="a"></div><div class="b"></div><div class="sk"></div><button class="lbtn purple" type="button">ปิด</button></div></div>';
  const dt=m.querySelector('.dt');dt.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  m.querySelector('img').src=bigImg(c);m.querySelector('h3').textContent=nm(c);m.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+' · '+(o?'Lv'+lvOf(id)+' · '+starTxt(starsOf(id)):'ยังไม่มี');
  m.querySelector('.a').textContent='เลือด '+s.hp+' · ดาเมจ '+s.atk+' · ความไว '+(s.spd/1.4).toFixed(2)+'/วิ · โจมตีปกติ: '+c.normal;
  m.querySelector('.sk').textContent='สกิล: '+c.skill.name+' — '+c.skill.desc+' (ปล่อยเมื่อโจมตีครบ 8 ครั้ง)';
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
/* ---------- ข้อความ / บทสอน ---------- */
/* แผงรางวัลผ่านด่าน + แบนเนอร์ LEVEL UP */
window.rewardToast=function(h,ups){window.toast(h,'rw');if(ups&&ups.length){let b=$('lvBanner');if(!b){b=document.createElement('div');b.id='lvBanner';b.innerHTML='<div class="in"><b>LEVEL UP!</b><small></small></div>';$('stage').appendChild(b)}
  b.style.backgroundImage='url('+uiSrc('lvup_banner')+')';b.querySelector('small').textContent=ups.join(' · ');b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}};
window.toast=function(h,cls){const t=$('uiToast');if(!t)return;t.innerHTML=h;t.classList.toggle('rw',cls==='rw');if(cls==='rw')t.style.backgroundImage='url('+uiSrc('reward_panel')+')';else t.style.backgroundImage='';t.classList.add('on');clearTimeout(window.toast._t);window.toast._t=setTimeout(()=>t.classList.remove('on'),2400)};
/* ระบบสอนเล่นถูกนำออก: ซ่อนกล่องข้อความและไฟกะพริบแนะนำทั้งหมด */
window.tut=function(){const t=$('uiTut');if(t)t.classList.add('hidden');document.querySelectorAll('.nb.pulse,.lbtn.pulse,.gsum.pulse').forEach(e=>e.classList.remove('pulse'))};
window.hud=function(){hudUI()};
/* สรุปผลเมื่อแพ้: แสดงเวฟที่ไปถึง/สถิติสูงสุด แล้วเริ่มเวฟ 1 ใหม่ (ค่า best ไม่หาย) */
/* ป้ายใหญ่กลางจอ (VICTORY / BOSS) แสดงชั่วครู่ ไม่บังการกด */
window.showBanner=function(kind){const src=uiSrc('ban_'+kind);if(!src||screen!=='battle')return;let b=$('bnr');
  if(!b){b=document.createElement('div');b.id='bnr';b.innerHTML='<img alt="">';$('stage').appendChild(b)}
  b.className='';void b.offsetWidth;b.querySelector('img').src=src;b.querySelector('img').alt=kind.toUpperCase();b.className='show '+kind;
  clearTimeout(b._t);b._t=setTimeout(()=>{b.className=''},kind==='boss'?1800:1300);if(kind==='boss')window.Snd&&Snd.sfx('sk_dragon_wave')};
/* ปุ่ม AUTO: เปิด = แพ้แล้วเริ่มสู้ใหม่เองหลังนับถอยหลัง 3 วิ · ปิด = รอผู้เล่นกด "สู้ต่อ" (จำค่าไว้ในเครื่อง) */
let AUTO=true;try{AUTO=localStorage.getItem('ph_auto')!=='0'}catch(e){}
function paintAuto(){const b=$('autoBtn');if(!b)return;b.classList.toggle('off',!AUTO);b.setAttribute('aria-pressed',AUTO?'true':'false');b.querySelector('small').textContent=AUTO?'AUTO ON':'AUTO OFF'}
function toggleAuto(){AUTO=!AUTO;try{localStorage.setItem('ph_auto',AUTO?'1':'0')}catch(e){}paintAuto();window.Snd&&Snd.sfx('click');
  toast(AUTO?'ออโต้: เปิด — แพ้แล้วจะเริ่มสู้ใหม่ให้เอง':'ออโต้: ปิด — แพ้แล้วจะรอให้กด "สู้ต่อ"');const m=$('mDefeat');if(m&&m.classList.contains('on')&&m._arm)m._arm()}
window.isAuto=()=>AUTO;
window.showDefeat=function(reached,best,next){{const b=$('bnr');if(b){clearTimeout(b._t);b.className=''}}let m=$('mDefeat');if(!m){m=document.createElement('div');m.id='mDefeat';m.className='mdl';$('stage').appendChild(m)}
  m.innerHTML='<div class="res" style="max-width:86cqw">'+(uiSrc('ban_defeat')?'<img class="dfBan" alt="DEFEAT" src="'+uiSrc('ban_defeat')+'">':'')+'<h3>💀 พ่ายแพ้</h3><p style="margin:0;text-align:center;font-size:max(13px,4cqw);line-height:1.7">ไปได้ถึง <b style="color:#ffd84a">เวฟ '+reached+'</b><br>สถิติสูงสุด: เวฟ '+best+'<br><small style="color:#cdbbff">กลับไปเริ่มเวฟ 1 ใหม่ · สุ่มตัวละครมาเสริมทีมได้</small></p><button class="lbtn gold" type="button">สู้ต่อ</button></div>';
  let done=false,tm=0,iv=0;const btn=m.querySelector('button');
  const go2=()=>{if(done)return;done=true;clearInterval(iv);m.classList.remove('on');m._arm=null;next&&next()};
  const arm=()=>{clearInterval(iv);if(!AUTO){btn.textContent='สู้ต่อ';return}let n=3;btn.textContent='สู้ต่อ (ออโต้ '+n+')';
    iv=setInterval(()=>{if(done){clearInterval(iv);return}if(pause)return;n--;if(n<=0)go2();else btn.textContent='สู้ต่อ (ออโต้ '+n+')'},1000)};
  m._arm=arm;btn.onclick=go2;m.classList.add('on');arm();setTimeout(()=>{if(screen!=='battle')go2()},100)};
window.refreshGame=function(){hudUI();if(inited)go(screen==='battle'||screen==='title'?'menu':screen);if(typeof warnBar==='function')warnBar()};
/* ---------- ผูกปุ่ม (ครั้งเดียว) ---------- */
function bind(){if(bound)return;bound=true;
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const w=b.dataset.go;if(w==='battle'&&!hasTeam()){toast('ยังไม่มีทีม ไปที่ "จัดทีม" ก่อนนะ');return}if(w==='battle'&&window.Items){Items.openStages();return}go(w)}));
  document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>go('menu')));
  $('sp').onclick=()=>{spd=spd==1?2:spd==2?4:1;$('spdTx').textContent='x'+spd;try{localStorage.setItem('ph_spd',String(spd))}catch(e){}};
  $('pa').onclick=()=>{pause=!pause;$('pa').classList.toggle('pulse',pause)};
  $('bExit').onclick=()=>go('menu');$('autoBtn').onclick=toggleAuto;paintAuto();
  for(let i=1;i<=3;i++)$('tTab'+i).onclick=()=>{TF.tab=i;TF.ss=-1;renderTeam()};
  for(let i=0;i<4;i++)$('tSlot'+i).onclick=()=>slotTap(i);
  $('tSwap').onclick=()=>{TF.swap=!TF.swap;TF.ss=-1;renderTeam();if(TF.swap)toast('โหมดสลับตำแหน่ง: แตะ 2 ช่องเพื่อสลับกัน')};
  $('mMailBtn').onclick=()=>{if(window.Mail)Mail.open()};$('mQuestBtn').onclick=()=>{if(window.Quest)Quest.open()};
  $('tOk').onclick=confirmTeam;$('tAuto').onclick=()=>{if(window.Items){Items.autoEquip(TF.draft[String(TF.tab)]);renderTeam()}};$('pkX').onclick=()=>$('picker').classList.add('hidden');
  $('pkRm').onclick=()=>{TF.draft[String(TF.tab)][TF.sel]=null;$('picker').classList.add('hidden');renderTeam()};
  document.querySelectorAll('#bagPanel .flt').forEach(b=>b.addEventListener('click',()=>{BG.f=+b.dataset.f;renderBag()}));
  document.querySelectorAll('#bagPanel .btab').forEach(b=>b.addEventListener('click',()=>{BG.t=b.dataset.t;renderBag()}));
  $('gP1').onclick=()=>window.Gacha&&Gacha.summon(1);$('gP10').onclick=()=>window.Gacha&&Gacha.summon(10);$('gIdx').onclick=()=>window.idx();
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).addEventListener('click',e=>{if(e.target.id===i)$(i).classList.remove('on')}));
  $('mProfile').addEventListener('click',e=>{if(e.target.id==='mProfile')closeProfile()});
  $('mNick').addEventListener('click',e=>{if(e.target.id==='mNick'&&!$('mNick').dataset.first)$('mNick').classList.remove('on')});
  const pr=document.querySelector('#scMenu .prof');pr.setAttribute('role','button');pr.tabIndex=0;pr.onclick=window.openProfile;pr.onkeydown=e=>{if(e.key==='Enter')window.openProfile()}}
window.startGame=function(){if(ACTIVE)return;ACTIVE=true;inited=true;ensureTeams();bind();go('menu');requestAnimationFrame(window.loop)};
window.UI={go,get screen(){return screen},refresh:()=>window.refreshGame(),renderBag:()=>renderBag()};
})();
