/* ===== Game UI: เมนูหลัก · ต่อสู้ · จัดทีม 3 ทีม · กระเป๋าตัวละคร · กาชา =====
   โหลดหลัง game.js: เขียนทับเฉพาะฟังก์ชัน "หน้าจอ" ของเดิม (hud, draw_team, tut, toast, render, loop, startGame, detail, idx)
   ส่วนระบบเกม (ต่อสู้ ศัตรู บอส กาชา ตัวละคร ด่าน เซฟ) ใช้ของเดิมทั้งหมด */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const ROLE={w:'⚔️',a:'🏹',m:'🔮',h:'💚',s:'🗡️'},RARN={R:'R',SR:'SR',SSR:'SSR',SSRP:'SSR+'};
const nm=c=>c.n.replace(/^[^\p{L}\p{N}]+/u,'');
const owned=()=>CH.filter(c=>S.own[c.id]).sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id);
const hasTeam=()=>S.team.some(x=>x!=null);
const PC={},BIG={};
function portrait(c){if(PC[c.id])return PC[c.id];const s=spr(c,4),k=document.createElement('canvas');k.width=56;k.height=52;k.getContext('2d').drawImage(s,12,0,56,52,0,0,56,52);return PC[c.id]=k.toDataURL()}
function bigImg(c){if(BIG[c.id])return BIG[c.id];return BIG[c.id]=spr(c,8).toDataURL()}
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
function go(name){
  screen=name;ensureTeams();
  document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===MAP[name]));
  $('stage').dataset.scr=name;$('cv').style.display=name==='battle'?'block':'none';
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).classList.remove('on'));$('picker').classList.add('hidden');
  if(name==='menu'){const ids=S.team.filter(x=>x!=null);Title.setLineup(ids);Title.setMode('menu');buildMenu()}
  else if(name==='title'){Title.setMode('title')}else Title.setMode('off');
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
window.render=function(){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1200,675);g.save();g.scale(1.5,1.5);g.imageSmoothingEnabled=false;
  if(SH>0)g.translate((Math.random()-.5)*SH*20,(Math.random()-.5)*SH*20);
  U.slice().sort((a,b)=>a.y-b.y).forEach(u=>{if(u.fade<=0)return;const c=spr(u.d,u.sc),W=c.width,H=c.height,bob=Math.sin(T*5+u.x)*2;
    g.save();g.globalAlpha=Math.max(0,Math.min(1,u.fade));g.translate(u.x+u.ox,u.y+bob);
    if(u.skT>0){const z=1+.1*Math.sin(Math.min(1,u.skT/.7)*3.14);g.scale(z,z)}
    g.scale(1,1+Math.sin(T*3+u.x)*.015);if(u.atkT>0)g.scale(1+.08*u.atkT/.35,1-.05*u.atkT/.35);
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(0,0,W*.3,6,0,0,7);g.fill();
    if(u.d.r=='SSRP'){g.fillStyle='rgba(255,210,80,'+(.18+.1*Math.sin(T*6))+')';g.beginPath();g.ellipse(0,-H*.4,W*.45,H*.55,0,0,7);g.fill()}
    if((u.sg||0)>=8){g.fillStyle='rgba(255,220,80,'+(.3+.2*Math.sin(T*12))+')';g.beginPath();g.ellipse(0,0,W*.42,9,0,0,7);g.fill()}
    if(u.side)g.scale(-1,1);g.drawImage(c,-W/2,-H);
    if(u.fl>0){g.globalCompositeOperation='lighter';g.globalAlpha=.7;g.drawImage(c,-W/2,-H)}
    g.restore();
    if(u.hp>0){g.save();const bw=u.boss?100:48,y=u.y-H-8;g.fillStyle='rgba(0,0,0,.65)';g.fillRect(u.x-bw/2-1,y-1,bw+2,7);g.fillStyle=u.side?'#e33':'#4d4';g.fillRect(u.x-bw/2,y,bw*u.hp/u.mh,5);
      const sg=u.sg||0,sw=bw/8;for(let i=0;i<8;i++){g.fillStyle=i<sg?(sg>=8&&Math.sin(T*14)>0?'#fff':'#fc3'):'#3a2a10';g.fillRect(u.x-bw/2+i*sw,y+6,sw-1,3)}
      if(u.boss){g.fillStyle='#f55';g.font='10px "Press Start 2P"';g.textAlign='center';g.fillText('BOSS',u.x,y-6)}g.restore()}});
  FX.forEach(f=>{g.strokeStyle=f.col;g.lineWidth=f.w||3;g.beginPath();g.moveTo(f.a,f.b);g.lineTo(f.c,f.d);g.stroke()});
  U.forEach(u=>{if(u.atkT>0&&u.d.id===0){const k=u.atkT/.35,x=u.x+u.ox+(u.side?-48:48),y=u.y-37;g.save();g.shadowColor='#4cf';g.shadowBlur=14;g.fillStyle='#bff';g.beginPath();g.arc(x,y,6+(1-k)*8,0,7);g.fill();g.strokeStyle='#4cf';g.lineWidth=3;g.beginPath();g.arc(x,y,10+(1-k)*10,0,7);g.stroke();g.restore()}});
  BF.forEach(b=>{const p=1-b.t/b.T;g.save();
    if(b.k=='orb'){const q=Math.min(1,p),x=b.x+(b.tx-b.x)*q,y=b.y+(b.ty-b.y)*q;g.shadowColor=b.col;g.shadowBlur=20;g.fillStyle='#fff';g.beginPath();g.arc(x,y,9+q*5,0,7);g.fill();g.strokeStyle=b.col;g.lineWidth=4;g.beginPath();g.arc(x,y,15+q*6,0,7);g.stroke()}
    else if(b.k=='ring'){g.globalAlpha=1-p;g.strokeStyle=b.col;g.lineWidth=5;g.shadowColor=b.col;g.shadowBlur=12;g.beginPath();g.arc(b.x,b.y,8+p*55,0,7);g.stroke()}
    else if(b.k=='bolt'){g.globalAlpha=Math.min(1,b.t/b.T*2);g.shadowColor='#8cf';g.shadowBlur=18;[['#8cf',7],['#fff',3]].forEach(c=>{g.strokeStyle=c[0];g.lineWidth=c[1];g.beginPath();b.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()})}
    else if(b.k=='slash'){g.globalAlpha=1-p;g.strokeStyle=b.col;g.lineWidth=6;g.shadowColor='#fff';g.shadowBlur=10;g.beginPath();g.arc(b.x-20,b.y+20,60,-1.2+p*.6,-.2+p*.6);g.stroke()}
    g.restore()});
  PT.forEach(p=>{g.globalAlpha=Math.min(1,p.t*2);g.fillStyle=p.col;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)});g.globalAlpha=1;
  g.font='15px "Press Start 2P"';g.textAlign='center';TX.forEach(t=>{g.globalAlpha=Math.max(0,t.a);g.lineWidth=4;g.strokeStyle='#000';g.lineJoin='round';g.strokeText(t.t,t.x,t.y);g.fillStyle=t.col;g.fillText(t.t,t.x,t.y)});g.globalAlpha=1;
  if(FL>0){g.fillStyle='rgba(255,255,255,'+FL*.6+')';g.fillRect(0,0,800,450)}
  g.restore()};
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
const FILT=[()=>true,c=>'wsa'.includes(c.role),c=>c.role==='m',c=>c.role==='h'];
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
  const s=stat(c,S.own[c.id]||1),sk=(SD[c.id]||SK[c.role]);pv.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  pv.innerHTML='<img class="big" alt=""><h4></h4><div class="rr"></div><div class="stt"></div><div class="sk"></div>';
  pv.querySelector('img').src=bigImg(c);pv.querySelector('h4').textContent=nm(c);pv.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+' · '+'★'.repeat(S.own[c.id]);
  pv.querySelector('.stt').textContent='เลือด '+s.hp+' · ดาเมจ '+s.atk+' · ความไว '+(s.spd/1.4).toFixed(2)+'/วิ';
  pv.querySelector('.sk').textContent='สกิล: '+(SN[c.id]||'สกิล')+' — '+sk}
/* ---------- กาชา ---------- */
function openGacha(){const f=CH.find(c=>c.r==='SSRP')||CH[0];$('gArt').src=bigImg(f);$('gPity').textContent='การันตี SSR+ ใน '+(60-S.pity)+' ครั้ง';hudUI()}
function doPull(n){const rs=$('rs');if(rs)rs.innerHTML='';pull(n);if(!rs||rs.children.length!==n)return;
  const list=[...rs.children].map(t=>{const m=t.innerHTML.match(/<br>([^<]*)<br>/),c=CH.find(x=>x.n===(m&&m[1])),tg=t.querySelector('.tag');return{c,tag:tg?tg.textContent:''}}).filter(x=>x.c);
  $('gPity').textContent='การันตี SSR+ ใน '+(60-S.pity)+' ครั้ง';showResult(list)}
function showResult(list){const m=$('mResult');m.innerHTML='<div class="res"><h3>✦ ผลการสุ่ม ✦</h3><div class="grid"></div><button class="lbtn gold" type="button">ตกลง</button></div>';
  const gr=m.querySelector('.grid');gr.className='grid '+(list.length===1?'g1':'g10');
  list.forEach((x,i)=>{const el=card(x.c,{tag:x.tag,rar:false});el.style.animationDelay=(i*.09)+'s';el.onclick=()=>window.detail(x.c.id);gr.appendChild(el)});
  m.querySelector('button').onclick=()=>{m.classList.remove('on');hudUI();window.tut()};m.classList.add('on')}
window.idx=function(){const m=$('mIndex');m.innerHTML='<div class="res"><h3>📖 ตัวละครทั้งหมดในตู้</h3><div class="grid gall"></div><button class="lbtn purple" type="button">ปิด</button></div>';
  const gr=m.querySelector('.grid');CH.slice().sort((a,b)=>RO[a.r]-RO[b.r]||a.id-b.id).forEach(c=>{const el=card(c,{rar:true,mark:!!S.own[c.id]});el.onclick=()=>window.detail(c.id);gr.appendChild(el)});
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
window.detail=function(id){const c=CH[id],o=S.own[id]||0,s=stat(c,o||1),m=$('mDetail');
  m.innerHTML='<div class="dt"><img alt=""><div class="in"><h3></h3><div class="rr"></div><div class="a"></div><div class="b"></div><div class="sk"></div><button class="lbtn purple" type="button">ปิด</button></div></div>';
  const dt=m.querySelector('.dt');dt.style.setProperty('--rc',({R:'#4aa8ff',SR:'#c68bff',SSR:'#ffc83a',SSRP:'#ff7ad0'})[c.r]);
  m.querySelector('img').src=bigImg(c);m.querySelector('h3').textContent=nm(c);m.querySelector('.rr').textContent=RARN[c.r]+' · '+RN[c.role]+' · '+(o?'★'.repeat(o):'ยังไม่มี');
  m.querySelector('.a').textContent='เลือด '+s.hp+' · ดาเมจ '+s.atk+' · ความไว '+(s.spd/1.4).toFixed(2)+'/วิ · โจมตีปกติ: '+RD[c.role];
  m.querySelector('.sk').textContent='สกิล: '+(SN[id]||'สกิล')+' — '+(SD[id]||SK[c.role])+' (ปล่อยเมื่อโจมตีครบ 8 ครั้ง)';
  m.querySelector('button').onclick=()=>m.classList.remove('on');m.classList.add('on')};
/* ---------- ข้อความ / บทสอน ---------- */
window.toast=function(h){const t=$('uiToast');if(!t)return;t.innerHTML=h;t.classList.add('on');clearTimeout(window.toast._t);window.toast._t=setTimeout(()=>t.classList.remove('on'),2400)};
window.tut=function(){const t=$('uiTut');if(!t)return;document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));
  const k=(window.S&&S.tut)||0;let m='',el=null;
  if(k===0){if(screen==='menu'){m='👆 ยินดีต้อนรับ! กด "กาชา" เพื่อสุ่มตัวละครตัวแรก (แจกเพชร 200 ให้แล้ว)';el=document.querySelector('.nb.gacha')}else if(screen==='gacha'){m='กดปุ่ม "1 ครั้ง" เพื่อสุ่มตัวละคร';el=$('gP1')}}
  else if(k<3){if(screen==='gacha')m='ได้ตัวละครแล้ว! กดปุ่ม ✕ ด้านซ้ายเพื่อกลับ แล้วไปที่ "จัดทีม"';else if(screen==='menu'){m='👆 กด "จัดทีม" เพื่อใส่ตัวละครเข้าทีม';el=document.querySelector('.nb.team')}else if(screen==='team')m='แตะช่อง "+" เพื่อเลือกตัวละคร แล้วกดปุ่ม ✔ สีทองเพื่อยืนยันทีม'}
  t.classList.toggle('hidden',!m);t.textContent=m;if(el)el.classList.add('pulse')};
window.hud=function(){hudUI()};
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
  $('gP1').onclick=()=>doPull(1);$('gP10').onclick=()=>doPull(10);$('gIdx').onclick=()=>window.idx();
  ['mDetail','mResult','mIndex'].forEach(i=>$(i).addEventListener('click',e=>{if(e.target.id===i)$(i).classList.remove('on')}))}
window.startGame=function(){if(ACTIVE)return;ACTIVE=true;inited=true;ensureTeams();bind();go('menu');requestAnimationFrame(window.loop)};
window.UI={go,get screen(){return screen},refresh:()=>window.refreshGame()};
})();
