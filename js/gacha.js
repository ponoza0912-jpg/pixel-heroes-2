/* ===== หน้ากาชาแนวตั้ง + ลำดับการอัญเชิญ (ชาร์จ → แฟลช → เปิดการ์ด → ยืนยัน) =====
   โหลดหลัง gameui.js · ผลการสุ่มถูกตัดสินและบันทึกทันทีตอนกด (ปิดแอปกลางอนิเมชันก็ไม่เสีย/ไม่สุ่มใหม่) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const RARN={R:'R',SR:'SR',SSR:'SSR',SSRP:'SSR+'};
const fxm=k=>MANIFEST.fx[k];
const cv=$('gCv'),x=cv.getContext('2d');
let raf=0,last=0,tm=0,seq=null; // seq: {res, n, ph:'charge'|'reveal'|'done', t, shown}
const CHARGE=2.5,FLASH=.25;
/* แถบเอฟเฟกต์เป็นพื้นหลัง CSS แบบ steps() */
(function stripCss(){let c='';[['gacha_sparkle','gspk',1.1,'infinite'],['gacha_ring','gring',.5,'1 forwards']].forEach(([k,cls,dur,it])=>{const m=fxm(k);if(!m)return;
  c+=`.gc .${cls}{aspect-ratio:${m.w}/${m.h};background-image:url(${m.src});background-size:${m.frames*100}% 100%;animation:${cls}a ${dur}s steps(${m.frames-1},jump-none) ${it}}`+
     `@keyframes ${cls}a{0%{background-position-x:0;opacity:1}100%{background-position-x:100%;opacity:${cls==='gring'?0:1}}}`});
  const st=document.createElement('style');st.textContent=c;document.head.appendChild(st)})();
function fit(){const r=cv.getBoundingClientRect();if(!r.width)return;const h=Math.round(540*r.height/r.width);if(cv.height!==h){cv.width=540;cv.height=h}}
/* ---------- วาดแบนเนอร์ ---------- */
function cover(im,W,H){const s=Math.max(W/im.width,H/im.height);x.drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s)}
function draw(dt){const W=cv.width,H=cv.height;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.imageSmoothingEnabled=true;
  const bb=IMG[uiSrc('bamboo')],mn=IMG[uiSrc('machine')],mg=IMG[uiSrc('machine_glow')];
  if(bb)cover(bb,W,H);x.fillStyle='rgba(6,10,20,.28)';x.fillRect(0,0,W,H);
  const s=seq,ct=s?Math.min(1,s.t/CHARGE):0,charging=s&&s.ph==='charge';
  if(s){x.fillStyle='rgba(0,0,0,'+(Math.min(.55,s.t*.6))+')';x.fillRect(0,0,W,H)}
  // แท่นหิน
  const sy=H*.8;const gr=x.createLinearGradient(0,sy-20,0,H);gr.addColorStop(0,'#77748a');gr.addColorStop(.25,'#4d4960');gr.addColorStop(1,'#25222f');
  x.fillStyle=gr;x.beginPath();x.moveTo(W*.04,H);x.lineTo(W*.12,sy);x.lineTo(W*.88,sy);x.lineTo(W*.96,H);x.closePath();x.fill();
  x.strokeStyle='rgba(20,16,30,.55)';x.lineWidth=2;for(let i=1;i<4;i++){const yy=sy+(H-sy)*i/4;x.beginPath();x.moveTo(W*(.12-.08*i/4),yy);x.lineTo(W*(.88+.08*i/4),yy);x.stroke()}
  for(let i=0;i<7;i++){const xx=W*(.16+i*.115);x.beginPath();x.moveTo(xx,sy);x.lineTo(xx+(xx-W/2)*.12,H);x.stroke()}
  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(W*.12,sy,W*.76,3);
  // เครื่องกาชา (สลับเป็นภาพเรืองแสงระหว่างชาร์จ)
  const mw=Math.min(W*.82,(sy-H*.04)*854/843),mh=mw*843/854,mx=(W-mw)/2,my=sy-mh*.97;
  const cx=W/2,cy=my+mh*.47;
  if(mn){x.globalAlpha=1;x.drawImage(mn,mx,my,mw,mh)}
  if(mg&&s){x.globalAlpha=Math.min(1,s.t/.8);x.drawImage(mg,mx,my,mw,mh);x.globalAlpha=1}
  if(s&&(charging||s.ph==='reveal')){
    const rm=fxm('gacha_rays'),f=Math.min(rm.frames-1,Math.floor(ct*rm.frames));const g=(.6+ct*1.2)*mw/rm.w*.9;
    drawFx(x,'gacha_rays',f,cx,cy+mh*.08,g,{alpha:Math.min(1,s.t*1.5)*(s.ph==='reveal'?.6:1)});
    const sm=fxm('gacha_sparkle');drawFx(x,'gacha_sparkle',Math.floor(tm*10)%sm.frames,cx,cy,mw/sm.w*.62,{alpha:Math.min(1,s.t*2)})}
  // ฮีโร่ 4 ตัวยืนหน้าเครื่อง (จางหายเมื่อเริ่มอัญเชิญ)
  const a=s?Math.max(0,1-s.t/.4):1;
  if(a>0){x.globalAlpha=a;const n=CH.length,gap=W*.86/n,sc=Math.min(gap*1.28/150,(H*.3)/BODY_H);
    CH.forEach((c,i)=>{const px=W*.07+gap*(i+.5),py=H*.965-(i%2)*H*.012;
      x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(px,py,BODY_H*sc*.24,BODY_H*sc*.05,0,0,7);x.fill();
      drawChar(x,c,'idle',tm+i*.31,px,py,sc,i>=n/2)});x.globalAlpha=1}
  return {cx:cx/W,cy:cy/H}}
let crystal={cx:.5,cy:.45};
function loop(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;tm+=dt;
  if(seq&&seq.ph!=='done'){seq.t+=dt;step()}
  crystal=draw(dt);raf=requestAnimationFrame(loop)}
function run(){if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
/* ---------- สถานะปุ่ม ---------- */
function refresh(){$('gGem').textContent=(S.gems||0).toLocaleString('en-US');$('gP1').disabled=!!seq||S.gems<COST1;$('gP10').disabled=!!seq||S.gems<COST10;
  $('gP1').querySelector('b').textContent=COST1;$('gP10').querySelector('b').textContent=COST10;$('gPity').textContent='การันตี SSR+ ใน '+(PITY-S.pity)+' ครั้ง';$('stage').classList.toggle('gbusy',!!seq)}
function open(){fit();refresh();run()}
/* ---------- ลำดับการอัญเชิญ ---------- */
function summon(n){
  if(seq)return;                                              // กันกดซ้ำ
  const cost=n==10?COST10:COST1;if(!(S.gems>=cost)){window.Snd&&Snd.sfx('deny');toast('💎 เพชรไม่พอ! ต้องใช้ '+cost+' เพชร');return}
  const res=pull(n,window.DEBUG_FORCE);if(!res)return;        // หักเพชร + ตัดสินผล + บันทึกทันที
  seq={res,n,ph:'charge',t:0,shown:0,next:0};
  $('gUI').classList.add('busy');$('gSeq').classList.remove('hidden');$('gOk').classList.add('hidden');$('gSkip').classList.remove('hidden');
  const g=$('gCards');g.innerHTML='';g.className='gcards '+(n==10?'n10':'n1');refresh();run();if(window.Snd)Snd.sfx('charge')}
function step(){const s=seq;
  if(s.ph==='charge'){$('gBan').classList.toggle('shake',s.t>CHARGE-.6&&s.t<CHARGE);
    if(s.t>=CHARGE){$('gBan').classList.remove('shake');flash();s.ph='reveal';s.t=CHARGE;s.rt=0}}
  else if(s.ph==='reveal'){s.rt+=0;const gap=s.n==10?.45:.6,el=s.t-CHARGE-FLASH;
    while(s.shown<s.res.length&&el>=s.shown*gap){addCard(s.res[s.shown],s.shown,0);s.shown++}
    if(s.shown>=s.res.length&&el>=(s.res.length-1)*gap+.6)finish()}}
function flash(){window.Snd&&Snd.sfx('flash');const f=$('gFlash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
function addCard(r,i,delay){const c=r.c,d=document.createElement('div');d.className='gc r-'+c.r;d.style.setProperty('--d',delay+'s');
  d.innerHTML='<div class="gspk"></div><div class="gport"><img alt=""><img class="gglow" alt=""></div><div class="gplate"><span></span></div><div class="gring"></div><b class="gnm"></b><small class="gtag"></small>';
  const im=d.querySelectorAll('img');im[0].src=portraitURL(c,seq&&seq.n==1);im[1].src=uiSrc('glow_frame_'+c.r);
  d.querySelector('.gplate').style.backgroundImage='url('+uiSrc('plate_'+c.r)+')';d.querySelector('.gplate span').textContent=RARN[c.r];
  d.querySelector('.gnm').textContent=c.n;d.querySelector('.gtag').textContent=r.isNew?'':r.tag;
  if(r.isNew){const nw=document.createElement('div');nw.className='gnew';nw.innerHTML='<img alt=""><span>NEW</span>';nw.querySelector('img').src=uiSrc('ribbon_new');d.appendChild(nw)}
  const g=$('gCards');g.appendChild(d);if(window.Snd&&!g.classList.contains('instant')){Snd.sfx('card_'+c.r);if(r.isNew)setTimeout(()=>Snd.sfx('new'),120)}
  // พุ่งออกมาจากเครื่อง: ระยะจากตำแหน่งการ์ดไปยังลูกแก้ว
  const br=$('gBan').getBoundingClientRect(),cr=d.getBoundingClientRect();
  d.style.setProperty('--fx',(br.left+br.width*crystal.cx-(cr.left+cr.width/2))+'px');d.style.setProperty('--fy',(br.top+br.height*crystal.cy-(cr.top+cr.height/2))+'px')}
/* ข้าม: ไปสถานะสุดท้ายทันที (การ์ดครบ ไม่มีดีเลย์) */
function skip(){const s=seq;if(!s||s.ph==='done')return;window.Snd&&Snd.sfx('flash');$('gBan').classList.remove('shake');
  const g=$('gCards');g.classList.add('instant');while(s.shown<s.res.length){addCard(s.res[s.shown],s.shown,0);s.shown++}
  s.ph='reveal';s.t=Math.max(s.t,CHARGE);finish()}
function finish(){const s=seq;if(!s)return;s.ph='done';$('gSkip').classList.add('hidden');$('gOk').classList.remove('hidden')}
function confirm(){if(!seq||seq.ph!=='done')return;seq=null;$('gSeq').classList.add('hidden');$('gCards').innerHTML='';$('gCards').className='gcards';
  $('gUI').classList.remove('busy');$('gFlash').classList.remove('on');refresh();if(window.hud)hud();if(window.tut)window.tut()}
/* แอปไปอยู่เบื้องหลัง/สลับแท็บกลางอนิเมชัน → จบผลทันทีเมื่อกลับมา */
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(seq&&seq.ph!=='done')skip();stop()}else if($('scGacha').classList.contains('on'))run()});
addEventListener('resize',()=>{if($('scGacha').classList.contains('on'))fit()});
$('gSkip').onclick=skip;$('gOk').onclick=confirm;
document.querySelectorAll('#scGacha .gtb').forEach(b=>b.onclick=()=>{if(seq)return;if(b.dataset.t!=='0'){toast('เร็วๆ นี้');return}});
$('gPlus').onclick=()=>toast('ร้านเพชรเร็วๆ นี้ · ผ่านด่านเพื่อรับเพชร');
window.Gacha={open,summon,skip,refresh,stop,get busy(){return !!seq},get state(){return seq&&{ph:seq.ph,shown:seq.shown,n:seq.n}}};
})();
