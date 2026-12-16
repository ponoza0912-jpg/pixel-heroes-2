/* ===== Title/Menu scene: ตัวละครต้นฉบับยืนบนฉาก + กลีบซากุระ + แสงพลังงาน + เสียง + ตัวช่วยสลับหน้า ===== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let inited=false,raf=0,mode='title',frame=0,cheer=false,soundOn=false,actx=null,lineup=[0,10,1,2];
const PREF='ph_sound';
function tone(f,d,type,delay,vol){if(!soundOn)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!actx&&AC)actx=new AC();if(!actx)return;if(actx.state==='suspended')actx.resume();
  const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+(delay||0);o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol||.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+d)}catch(e){}}
const blip=()=>tone(760,.05,'square',0,.025);
function chime(){tone(523.25,.09,'square',0,.05);tone(659.25,.09,'square',.08,.05);tone(783.99,.09,'square',.16,.05);tone(1046.5,.28,'square',.24,.06)}
/* ไอคอนเสียง/เพลง: ใช้ภาพ assets3/ui/snd_*, mus_* (ถ้าไม่มี manifest ใช้อีโมจิเดิม) */
const icoSrc=k=>window.MANIFEST&&MANIFEST.ui&&MANIFEST.ui[k]?MANIFEST.ui[k].src:'';
function setBtn(el,key,label){if(!el)return;const src=icoSrc(key);el.textContent='';if(src){const im=document.createElement('img');im.className='sico';im.alt='';im.src=src;el.appendChild(im)}el.appendChild(document.createTextNode(label))}
function paintSound(){const l=soundOn?'เสียง: เปิด':'เสียง: ปิด',ic=$('soundIcon'),src=icoSrc(soundOn?'snd_on':'snd_off');
  if(src){ic.textContent='';ic.classList.add('img');ic.style.backgroundImage='url('+src+')'}else ic.textContent=soundOn?'🔊':'🔇';
  $('soundText').textContent=l;setBtn($('setSound'),soundOn?'snd_on':'snd_off',l);const mo=window.Snd?Snd.musicOn:true;if($('setMusic')&&window.Snd)setBtn($('setMusic'),mo?'mus_on':'mus_off','เพลง: '+(mo?'เปิด':'ปิด'))}
function toggleSound(){soundOn=!soundOn;if(window.Snd)Snd.setSfx(soundOn);else try{localStorage.setItem(PREF,soundOn?'1':'0')}catch(e){}paintSound()}
function toggleMusic(){if(window.Snd)Snd.setMusic(!Snd.musicOn);paintSound()}
/* ---------- ฉาก (พิกัดเกม 540xCH_ แนวตั้ง 9:16 วาดบน Canvas ขนาดเดียวกัน) ---------- */
const cvs=$('sceneCanvas'),ctx=cvs.getContext('2d');
const petals=[],sparks=[];
for(let i=0;i<46;i++)petals.push({x:Math.random()*CW,y:Math.random()*CH_,vx:-.3-Math.random()*.4,vy:.3+Math.random()*.45,s:Math.random()*6.28,z:Math.random()>.7?3:2});
for(let i=0;i<26;i++)sparks.push({x:Math.random()*CW,y:CH_*.6+Math.random()*CH_*.25,vy:-.25-Math.random()*.35,c:i%2?'#8fe0ff':'#ffe27a',p:Math.random()*6.28});
const COLS=['#4aa8ff','#ffc83a','#93c5fd','#ff9ac0'];
function drawHeroes(){
  if(typeof drawChar!=='function'||typeof CH==='undefined'||mode==='title')return; // หน้า Title/Login ไม่มีตัวละครยืน
  const title=mode==='title',ids=(lineup.length?lineup:[0,1,2,3]).filter(id=>CH[id]),n=ids.length,feet=Math.round(CH_*(title?.56:.705)),
    sc=CH_*(title?.17:.185)/BODY_H,gap=Math.min(122,(CW-40)/Math.max(1,n)),jump=0;   // ไม่กระโดด (เดิมโหมดฉลองทำให้ตัวละครเด้งค้างในหน้าเมนู)
  const x0=CW/2-(n-1)*gap/2;ctx.imageSmoothingEnabled=true;
  ids.forEach((id,i)=>{const c=CH[id],H=BODY_H*sc,x=x0+i*gap,b=jump,flip=title&&i>=n/2;
    {const g=ctx.createRadialGradient(x,feet,2,x,feet,H*.3);g.addColorStop(0,'rgba(10,0,30,.55)');g.addColorStop(1,'rgba(10,0,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,feet,H*.3,H*.075,0,0,6.28);ctx.fill()}
    drawCalm(ctx,c,frame/60+i*1.1,x,feet-b,sc,flip)})}
function loop(){
  if(mode==='off'||document.hidden){raf=0;return}
  frame++;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cvs.width,cvs.height);ctx.imageSmoothingEnabled=false;
  drawHeroes();
  sparks.forEach(p=>{p.y+=p.vy*(cheer?2.2:1);p.p+=.09;if(p.y<CH_*.4){p.y=CH_*.85;p.x=Math.random()*CW}ctx.fillStyle=p.c;ctx.fillRect(Math.floor(p.x+Math.sin(p.p)*3),Math.floor(p.y),2,3)});
  petals.forEach(p=>{p.s+=.04;p.x+=p.vx+Math.sin(p.s)*.3;p.y+=p.vy;if(p.y>CH_+5){p.y=-4;p.x=Math.random()*(CW+20)}if(p.x<-4)p.x=CW+4;ctx.fillStyle='#ffa6d8';ctx.fillRect(Math.floor(p.x),Math.floor(p.y),p.z,p.z)});
  raf=requestAnimationFrame(loop)}
function play(){if(!raf&&mode!=='off')raf=requestAnimationFrame(loop)}
function setMode(m){if(m==='title'&&window.Snd)Snd.bgm('menu');mode=m;cvs.style.display=m==='off'?'none':'block';if(m==='off'){if(raf){cancelAnimationFrame(raf);raf=0}ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cvs.width,cvs.height)}else play()}
function setLineup(ids){lineup=ids.slice()}
function showScreen(id){document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===id))}
function show(){showScreen('scTitle');$('stage').dataset.scr='title';$('cv').style.display='none';cheer=false;lineup=[0,10,1,2];setMode('title');$('startBtn').disabled=false}
function hide(){if(raf){cancelAnimationFrame(raf);raf=0}}  // หยุดอนิเมชันระหว่างโหลด (หน้าจะถูกสลับเมื่อเข้าเมนู)
function flash(){const f=$('startFlash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
function fit(){const st=$('stage');if(!st||!st.clientWidth)return;const h=Math.max(960,Math.min(1200,Math.round(CW*st.clientHeight/st.clientWidth)));
  if(h===CH_&&cvs.height===h&&$('cv').height===h)return;CH_=h;cvs.width=CW;cvs.height=h;const b=$('cv');b.width=CW;b.height=h;
  const sk=()=>{for(const p of sparks)if(p.y>h)p.y=h*.8};sk();if(typeof relayout==='function'&&window.U&&U.length)relayout()}
function init(){
  if(inited)return;inited=true;fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,200));
  soundOn=window.Snd?Snd.sfxOn:false;paintSound();const mb=$('setMusic');if(mb)mb.addEventListener('click',toggleMusic);
  $('soundBtn').addEventListener('click',toggleSound);
  $('startBtn').addEventListener('click',()=>GameFlow.start());
  $('startBtn').addEventListener('mouseenter',blip);
  addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&GameFlow.state==='title'&&$('scTitle').classList.contains('on')&&window.Auth&&Auth.state==='in'&&!/INPUT|TEXTAREA|BUTTON|SELECT/.test((document.activeElement||{}).tagName||'')&&['settingsModal','authModal','forgotModal','dlg'].every(i=>$(i).classList.contains('hidden'))){e.preventDefault();GameFlow.start()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)play()});
}
window.Title={init,show,hide,flash,chime,blip,toggleSound,paintSound,setMode,setLineup,play,fit,showScreen,setCheer:v=>{cheer=!!v;clearTimeout(window.__cheerT);if(cheer)window.__cheerT=setTimeout(()=>{cheer=false},1500)}};
})();
