/* ===== Game UI: เมนูหลัก · ต่อสู้ · จัดทีม 3 ทีม · กระเป๋าตัวละคร · กาชา =====
   โหลดหลัง game.js: เขียนทับเฉพาะฟังก์ชัน "หน้าจอ" ของเดิม (hud, draw_team, tut, toast, render, loop, startGame, detail, idx)
   ส่วนระบบเกม (ต่อสู้ ศัตรู บอส กาชา ตัวละคร ด่าน เซฟ) ใช้ของเดิมทั้งหมด */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const ROLE={w:'⚔️',a:'🏹',m:'🔮',h:'💚',s:'🗡️',t:'🛡️'},RARN={R:'R',SR:'SR',SSR:'SSR',SSRP:'SSR+'};
const nm=c=>c.n.replace(/^[^\p{L}\p{N}]+/u,'');
const owned=()=>CH.filter(c=>S.own[c.id]).sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id);
const hasTeam=()=>S.team.some(x=>x!=null);
const PC={},BIG={};
const portrait=c=>portraitURL(c),bigImg=c=>portraitURL(c,true);
let screen='title',inited=false,bound=false;
function ensureTeams(){const e=()=>[null,null,null,null];if(!S.teams||typeof S.teams!=='object'||Array.isArray(S.teams)){S.teams={"1":(S.team||e()).slice(),"2":e(),"3":e()};S.activeTeam=1}
  for(const k of['1','2','3'])if(!Array.isArray(S.teams[k]))S.teams[k]=e();if(!(S.activeTeam>=1&&S.activeTeam<=3))S.activeTeam=1}
function card(c,o){o=o||{};const d=document.createElement('div');d.className='cc r-'+c.r+(o.cls?' '+o.cls:'');
  const rb=document.createElement('i');rb.className='rb';rb.textContent=ROLE[c.role];d.appendChild(rb);
  const im=document.createElement('img');im.src=portrait(c);im.alt='';d.appendChild(im);
  const n=document.createElement('b');n.className='nm';n.textContent=nm(c);d.appendChild(n);
  const st=document.createElement('em');st.className='st';st.textContent=o.rar?RARN[c.r]:'★'.repeat(Math.max(1,S.own[c.id]||1));d.appendChild(st);
  if(o.mark){const u=document.createElement('u');u.className='mk';u.textContent='✔';d.appendChild(u)}
  if(o.tag){const t=document.createElement('i');t.className='rt';t.textContent=o.tag;d.appendChild(t)}
  return d}
/* ---------- สลับหน้า ---------- */
const MAP={title:'scTitle',menu:'scMenu',battle:'scBattle',team:'scTeam',bag:'scBag',gacha:'scGacha'};
function go(name){if(window.Snd)Snd.bgm(name==='battle'?'battle':name==='gacha'?'gacha':name==='title'?'title':'menu');
  screen=name;ensureTeams();
  document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===MAP[name]));
  $('stage').dataset.scr=name;$('cv').style.display=name==='battle'?'block':'none';
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).classList.remove('on'));$('picker').classList.add('hidden');
  if(name==='menu'){const ids=S.team.filter(x=>x!=null);Title.setLineup(ids);Title.setMode('menu');buildMenu()}
  else if(name==='title'){Title.setMode('title')}else Title.setMode('off');
  if(name!=='gacha'&&window.Gacha)Gacha.stop();
  if(name==='team')openTeam();if(name==='bag')openBag();if(name==='gacha')openGacha();if(name==='battle')enterBattle();
  hudUI();window.tut()}
function buildMenu(){const first=CH[S.team.find(x=>x!=null)]||owned()[0];$('mAv').style.backgroundImage=first?'url('+portrait(first)+')':'none';
  $('mName').textContent=String((window.Auth&&Auth.label)||'ผู้เล่น').split('@')[0]}
function hudUI(){if(!inited)return;const gm=(S.gems||0).toLocaleString('en-US');$('mGem').textContent=gm;$('gGem').textContent=gm;
  $('bWave').textContent='WAVE '+S.wave;$('bBoss').classList.toggle('hidden',S.wave%5!==0);$('mBest').textContent='ด่านสูงสุด '+S.best}
/* ---------- ต่อสู้ ---------- */
function enterBattle(){pause=false;spd=1;$('spdTx').textContent='x1';$('pa').classList.remove('pulse');startWave()}
window.draw_team=function(){const t=$('team');if(!t)return;t.innerHTML='';
  U.filter(u=>u.side==0).sort((a,b)=>a.slot-b.slot).forEach(u=>{const c=u.d,d=document.createElement('div');d.className='bc r-'+c.r;
    d.innerHTML='<i class="rb"></i><img alt=""><div class="bi"><b class="hpt"></b><div class="bar"><i></i></div><b class="mpt"></b><div class="bar mp"><i></i></div><em class="st"></em></div>';
    d.querySelector('.rb').textContent=ROLE[c.role];d.querySelector('img').src=portrait(c);d.querySelector('.st').textContent='★'.repeat(S.own[u.tid]||1);
    u.bar=d.querySelector('.bar i');u.ht=d.querySelector('.hpt');u.sgb=d.querySelector('.bar.mp i');u.sgt=d.querySelector('.mpt');u.card=d;t.appendChild(d)})};
function updCards(){U.forEach(u=>{if(u.side==0&&u.bar){u.bar.style.width=(100*Math.max(0,u.hp/u.mh))+'%';u.ht.textContent='HP '+Math.ceil(u.hp);const k=u.sg||0;u.sgb.style.width=(100*k/8)+'%';u.sgb.classList.toggle('full',k>=8);u.sgt.textContent=k>=8?'SKILL!':'MP '+k+'/8';u.card.classList.toggle('dead',u.hp<=0)}})}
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
  $('tSwap').classList.toggle('on',TF.swap)}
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
const BG={f:0,sel:null};
const FILT=[()=>true,c=>'wsa'.includes(c.role),c=>c.role==='m',c=>c.role==='h',c=>c.role==='t'];
function openBag(){BG.sel=null;renderBag()}
function renderBag(){
  const list=owned(),shown=list.filter(FILT[BG.f]);
  document.querySelectorAll('#bagPanel .flt').forEach(b=>b.classList.toggle('on',+b.dataset.f===BG.f));
  const gr=$('bGrid');gr.innerHTML='';
  shown.forEach(c=>{const el=card(c,{mark:S.team.includes(c.id),cls:BG.sel===c.id?'sel':''});el.onclick=()=>{BG.sel=c.id;renderBag()};gr.appendChild(el)});
  if(!shown.length){const p=document.createElement('p');p.style.cssText='grid-column:1/-1;text-align:center;font-weight:700;padding:2cqw';p.textContent=list.length?'ไม่มีตัวละครในหมวดนี้':'ยังไม่มีตัวละคร ไปสุ่มที่กาชาได้เลย';gr.appendChild(p)}
  $('bCap').textContent='ตัวละคร '+list.length+' / '+CH.length;
  const pv=$('bPrev');pv.innerHTML='';const c=CH[BG.sel]||shown[0];
  if(!c){pv.textContent='เลือกตัวละครเพื่อดูรายละเอียด';return}
  const s=stat(c,S.own[c.id]||1),sk=c.skill.desc;pv.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  pv.innerHTML='<img class="big" alt=""><h4></h4><div class="rr"></div><div class="stt"></div><div class="sk"></div>';
  pv.querySelector('img').src=bigImg(c);pv.querySelector('h4').textContent=nm(c);pv.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+' · '+'★'.repeat(S.own[c.id]);
  pv.querySelector('.stt').textContent='เลือด '+s.hp+' · ดาเมจ '+s.atk+' · ความไว '+(s.spd/1.4).toFixed(2)+'/วิ';
  pv.querySelector('.sk').textContent='สกิล: '+c.skill.name+' — '+sk}
/* ---------- กาชา ---------- */
function openGacha(){if(window.Gacha)Gacha.open()}
window.idx=function(){const m=$('mIndex');m.innerHTML='<div class="res"><h3>📖 ตัวละครทั้งหมดในตู้</h3><p style="margin:0;text-align:center;font-size:max(11px,3cqw);color:#e6dcff;line-height:1.5">อัตรา: SSR+ '+RATES.SSRP+'% · SSR '+RATES.SSR+'% · SR '+RATES.SR+'% · R '+RATES.R+'%<br>ตอนนี้ในตู้มีเฉพาะระดับ R (ถ้าสุ่มได้ระดับที่ยังไม่มีตัวละคร ระบบจะให้ตัวละครระดับรองลงมา) · การันตี SSR+ ทุก '+PITY+' ครั้ง</p><div class="grid gall"></div><button class="lbtn purple" type="button">ปิด</button></div>';
  const gr=m.querySelector('.grid');CH.slice().sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id).forEach(c=>{const el=card(c,{rar:true,mark:!!S.own[c.id]});el.onclick=()=>window.detail(c.id);gr.appendChild(el)});
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
window.detail=function(id){const c=CH[id],o=S.own[id]||0,s=stat(c,o||1),m=$('mDetail');
  m.innerHTML='<div class="dt"><img alt=""><div class="in"><h3></h3><div class="rr"></div><div class="a"></div><div class="b"></div><div class="sk"></div><button class="lbtn purple" type="button">ปิด</button></div></div>';
  const dt=m.querySelector('.dt');dt.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  m.querySelector('img').src=bigImg(c);m.querySelector('h3').textContent=nm(c);m.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+' · '+(o?'★'.repeat(o):'ยังไม่มี');
  m.querySelector('.a').textContent='เลือด '+s.hp+' · ดาเมจ '+s.atk+' · ความไว '+(s.spd/1.4).toFixed(2)+'/วิ · โจมตีปกติ: '+c.normal;
  m.querySelector('.sk').textContent='สกิล: '+c.skill.name+' — '+c.skill.desc+' (ปล่อยเมื่อโจมตีครบ 8 ครั้ง)';
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
/* ---------- ข้อความ / บทสอน ---------- */
window.toast=function(h){const t=$('uiToast');if(!t)return;t.innerHTML=h;t.classList.add('on');clearTimeout(window.toast._t);window.toast._t=setTimeout(()=>t.classList.remove('on'),2400)};
window.tut=function(){const t=$('uiTut');if(!t)return;document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));
  const k=(window.S&&S.tut)||0;let m='',el=null;
  if(k===0){if(screen==='menu'){m='👆 ยินดีต้อนรับ! กด "กาชา" เพื่อสุ่มตัวละครตัวแรก (แจกเพชรเริ่มต้นให้แล้ว · มีฮีโร่ 4 คน: คาเสะ สึกิ ฮานะ เท็ตสึ)';el=document.querySelector('.nb.gacha')}else if(screen==='gacha'){m='กดปุ่ม "อัญเชิญ x1" เพื่อสุ่มตัวละคร';el=$('gP1')}}
  else if(k<3){if(screen==='gacha')m='ได้ตัวละครแล้ว! กดปุ่ม ✕ ด้านซ้ายเพื่อกลับ แล้วไปที่ "จัดทีม"';else if(screen==='menu'){m='👆 กด "จัดทีม" เพื่อใส่ตัวละครเข้าทีม';el=document.querySelector('.nb.team')}else if(screen==='team')m='แตะช่อง "+" เพื่อเลือกตัวละคร แล้วกดปุ่ม ✔ สีทองเพื่อยืนยันทีม'}
  t.classList.toggle('hidden',!m);t.textContent=m;if(el)el.classList.add('pulse')};
window.hud=function(){hudUI()};
/* สรุปผลเมื่อแพ้: แสดงเวฟที่ไปถึง/สถิติสูงสุด แล้วเริ่มเวฟ 1 ใหม่ (ค่า best ไม่หาย) */
window.showDefeat=function(reached,best,next){let m=$('mDefeat');if(!m){m=document.createElement('div');m.id='mDefeat';m.className='mdl';$('stage').appendChild(m)}
  m.innerHTML='<div class="res" style="max-width:86cqw"><h3>💀 พ่ายแพ้</h3><p style="margin:0;text-align:center;font-size:max(13px,4cqw);line-height:1.7">ไปได้ถึง <b style="color:#ffd84a">เวฟ '+reached+'</b><br>สถิติสูงสุด: เวฟ '+best+'<br><small style="color:#cdbbff">กลับไปเริ่มเวฟ 1 ใหม่ · สุ่มตัวละครมาเสริมทีมได้</small></p><button class="lbtn gold" type="button">สู้ต่อ</button></div>';
  let done=false;const go2=()=>{if(done)return;done=true;m.classList.remove('on');next&&next()};
  m.querySelector('button').onclick=go2;m.classList.add('on');setTimeout(()=>{if(screen!=='battle')go2()},100);setTimeout(go2,6000)};
window.refreshGame=function(){hudUI();if(inited)go(screen==='battle'||screen==='title'?'menu':screen);if(typeof warnBar==='function')warnBar()};
/* ---------- ผูกปุ่ม (ครั้งเดียว) ---------- */
function bind(){if(bound)return;bound=true;
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const w=b.dataset.go;if(w==='battle'&&!hasTeam()){toast('ยังไม่มีทีม ไปที่ "จัดทีม" ก่อนนะ');return}go(w)}));
  document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>go('menu')));
  $('sp').onclick=()=>{spd=spd==1?2:spd==2?4:1;$('spdTx').textContent='x'+spd};
  $('pa').onclick=()=>{pause=!pause;$('pa').classList.toggle('pulse',pause)};
  $('bExit').onclick=()=>go('menu');
  for(let i=1;i<=3;i++)$('tTab'+i).onclick=()=>{TF.tab=i;TF.ss=-1;renderTeam()};
  for(let i=0;i<4;i++)$('tSlot'+i).onclick=()=>slotTap(i);
  $('tSwap').onclick=()=>{TF.swap=!TF.swap;TF.ss=-1;renderTeam();if(TF.swap)toast('โหมดสลับตำแหน่ง: แตะ 2 ช่องเพื่อสลับกัน')};
  $('tOk').onclick=confirmTeam;$('pkX').onclick=()=>$('picker').classList.add('hidden');
  $('pkRm').onclick=()=>{TF.draft[String(TF.tab)][TF.sel]=null;$('picker').classList.add('hidden');renderTeam()};
  document.querySelectorAll('#bagPanel .flt').forEach(b=>b.addEventListener('click',()=>{BG.f=+b.dataset.f;renderBag()}));
  $('gP1').onclick=()=>window.Gacha&&Gacha.summon(1);$('gP10').onclick=()=>window.Gacha&&Gacha.summon(10);$('gIdx').onclick=()=>window.idx();
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).addEventListener('click',e=>{if(e.target.id===i)$(i).classList.remove('on')}))}
window.startGame=function(){if(ACTIVE)return;ACTIVE=true;inited=true;ensureTeams();bind();go('menu');requestAnimationFrame(window.loop)};
window.UI={go,get screen(){return screen},refresh:()=>window.refreshGame()};
})();
