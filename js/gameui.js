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
  const st=document.createElement('em');st.className='st';st.textContent=o.rar?RARN[c.r]:starTxt(starsOf(c.id));d.appendChild(st);
  if(!o.rar&&c.id in S.own){const lv=document.createElement('i');lv.className='lvb';lv.textContent=lvOf(c.id);lv.style.backgroundImage='url('+uiSrc('lvbadge_'+c.r)+')';lv.title='เลเวล';d.appendChild(lv)}
  if(o.mark){const u=document.createElement('u');u.className='mk';u.textContent='✔';d.appendChild(u)}
  if(o.tag){const t=document.createElement('i');t.className='rt';t.textContent=o.tag;d.appendChild(t)}
  return d}
/* ---------- สลับหน้า ---------- */
const MAP={title:'scTitle',menu:'scMenu',battle:'scBattle',team:'scTeam',bag:'scBag',gacha:'scGacha'};
function go(name){{const bi=$('bgImg');if(bi){const want=name==='battle'&&uiSrc('battle_bg')?uiSrc('battle_bg'):'assets1/bg.webp';if(bi.getAttribute('src')!==want)bi.setAttribute('src',want);$('stage').classList.toggle('bbg',name==='battle')}}if(window.Snd)Snd.bgm(name==='battle'?'battle':name==='gacha'?'gacha':name==='title'?'title':'menu');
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
    d.querySelector('.rb').textContent=ROLE[c.role];d.querySelector('img').src=portrait(c);d.querySelector('.st').textContent='Lv'+lvOf(u.tid)+' '+'★'.repeat(starsOf(u.tid));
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
const BG={f:0,sel:null,t:'c'};
const FILT=[()=>true,c=>'wsa'.includes(c.role),c=>c.role==='m',c=>c.role==='h',c=>c.role==='t'];
function openBag(){BG.sel=null;renderBag()}
/* กระเป๋า: แท็บ ตัวละคร / ไอเทม / เศษตัวละคร · ใช้เศษอัพดาวได้จากแผงรายละเอียด */
const PUZ='<svg class="puz" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="pzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".55" stop-color="#f6c12e"/><stop offset="1" stop-color="#c77a0a"/></linearGradient></defs><path d="M3.5 7.5h4.2a2.6 2.6 0 1 1 5.1 0h4.2v4.2a2.6 2.6 0 1 1 0 5.1v4.2h-4.2a2.6 2.6 0 1 0-5.1 0H3.5v-4.2a2.6 2.6 0 1 0 0-5.1z" fill="url(#pzg)" stroke="#5a2a00" stroke-width="1.3" stroke-linejoin="round"/></svg>';
function shardCard(c){const d=document.createElement('div'),n=S.shards[c.id]||0,s=starsOf(c.id),need=STAR_COST[s];
  d.className='shc r-'+c.r+(BG.sel===c.id?' sel':'')+(need&&n>=need?' can':'');
  d.innerHTML='<div class="pf"><img alt=""></div><img class="puz" alt=""><b class="cnt"></b><small class="pg"></small>';d.querySelector('.pf').style.backgroundImage='url('+uiSrc('slot_'+c.r)+')';d.querySelector('.puz').src=uiSrc('puzzle');
  d.querySelector('img').src=portrait(c);d.querySelector('.cnt').textContent=n;
  d.querySelector('.pg').textContent=need?(n+'/'+need):'ดาวเต็ม';d.title=c.n;return d}
function renderBag(){
  document.querySelectorAll('#bagPanel .btab').forEach(b=>b.classList.toggle('on',b.dataset.t===BG.t));
  $('bagPanel').dataset.tab=BG.t;
  const list=owned(),gr=$('bGrid'),pv=$('bPrev');gr.innerHTML='';pv.innerHTML='';
  document.querySelectorAll('#bagPanel .flt').forEach(b=>b.classList.toggle('on',+b.dataset.f===BG.f));
  const msg=t=>{const p=document.createElement('p');p.className='bempty';p.textContent=t;gr.appendChild(p)};
  if(BG.t==='i'){msg('ยังไม่มีไอเทม — ระบบไอเทมจะมาในอัปเดตถัดไป');$('bCap').textContent='ไอเทม 0';pv.innerHTML='<p class="bempty">ไอเทมที่ได้จากการต่อสู้และกิจกรรมจะเก็บไว้ที่นี่</p>';return}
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
  {const ic=k=>'<img class="si" alt="" src="'+uiSrc('ic_stat_'+k)+'">';pv.querySelector('.stt').innerHTML=ic('hp')+s.hp+' '+ic('atk')+s.atk+' '+ic('spd')+(s.spd/1.4).toFixed(2)+'/วิ'}
  const bar=pv.querySelector('.bar'),btn=pv.querySelector('.upb');
  if(!own||!need){bar.querySelector('i').style.width='100%';bar.querySelector('span').textContent=own?'🧩 '+n+' · ดาวเต็มแล้ว':'🧩 '+n+' · ต้องมีตัวละครก่อน';btn.disabled=true;btn.querySelector('span').textContent=own?'ดาวเต็ม':'ยังไม่มีตัวละคร'}
  else{bar.querySelector('i').style.width=Math.min(100,n/need*100)+'%';bar.querySelector('span').textContent='🧩 '+n+' / '+need;
    btn.disabled=n<need;btn.querySelector('span').textContent='อัพเป็น '+(st+1)+' ดาว · '+need+' เศษ';
    btn.onclick=()=>{if(starUp(c.id)){toast('⭐ '+c.n+' ขึ้นเป็น '+(st+1)+' ดาว!');window.Snd&&Snd.sfx('card_SSR');renderBag()}}}
  {const lx=pv.querySelector('.lvx'),nd=xpNeed(L),x=(S.xp&&S.xp[c.id])||0;lx.querySelector('b').textContent='Lv '+L;lx.querySelector('.xo').src=uiSrc('exp_orb');{const xb=lx.querySelector('.xb');requestAnimationFrame(()=>xb.style.setProperty('--xbw',xb.clientWidth+'px'))}lx.querySelector('i').style.width=(L>=LV_CAP?100:Math.min(100,x/nd*100))+'%';lx.querySelector('small').textContent=L>=LV_CAP?'เลเวลสูงสุด':'XP '+x+' / '+nd;if(!own)lx.style.display='none'}
  {const u=c.skill.up||{},sk=pv.querySelector('.sk');sk.innerHTML='';
   const a=document.createElement('div');a.className='skh';a.innerHTML='<img class="si" alt="">';a.querySelector('img').src=uiSrc('skill_scroll');a.appendChild(document.createTextNode(c.skill.name+' (พลังสกิล '+Math.round(sp.pow*100)+'%) — '+c.skill.desc));sk.appendChild(a);
   [3,5].forEach(k=>{if(!u[k])return;const e=document.createElement('div');e.className='ms'+(st>=k?' on':'');e.innerHTML='<img class="si" alt="">';e.querySelector('img').src=uiSrc(st>=k?'unlock':'lock');e.appendChild(document.createTextNode(k+'★: '+u[k].txt));sk.appendChild(e)})}}
/* ---------- กาชา ---------- */
function openGacha(){if(window.Gacha)Gacha.open()}
window.idx=function(){const m=$('mIndex');m.innerHTML='<div class="res"><h3>📖 ตัวละครทั้งหมดในตู้</h3><p style="margin:0;text-align:center;font-size:max(11px,3cqw);color:#e6dcff;line-height:1.5">อัตรา: SSR+ '+RATES.SSRP+'% · SSR '+RATES.SSR+'% · SR '+RATES.SR+'% · R '+RATES.R+'%<br>ตอนนี้ในตู้มีเฉพาะระดับ R (ถ้าสุ่มได้ระดับที่ยังไม่มีตัวละคร ระบบจะให้ตัวละครระดับรองลงมา) · การันตี SSR+ ทุก '+PITY+' ครั้ง</p><div class="grid gall"></div><button class="lbtn purple" type="button">ปิด</button></div>';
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
  document.querySelectorAll('#bagPanel .btab').forEach(b=>b.addEventListener('click',()=>{BG.t=b.dataset.t;renderBag()}));
  $('gP1').onclick=()=>window.Gacha&&Gacha.summon(1);$('gP10').onclick=()=>window.Gacha&&Gacha.summon(10);$('gIdx').onclick=()=>window.idx();
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).addEventListener('click',e=>{if(e.target.id===i)$(i).classList.remove('on')}))}
window.startGame=function(){if(ACTIVE)return;ACTIVE=true;inited=true;ensureTeams();bind();go('menu');requestAnimationFrame(window.loop)};
window.UI={go,get screen(){return screen},refresh:()=>window.refreshGame()};
})();
