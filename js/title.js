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
function paintSound(){const l=soundOn?'เสียง: เปิด':'เสียง: ปิด';$('soundIcon').textContent=soundOn?'🔊':'🔇';$('soundText').textContent=l;const s=$('setSound');if(s)s.textContent=l}
function toggleSound(){soundOn=!soundOn;try{localStorage.setItem(PREF,soundOn?'1':'0')}catch(e){}paintSound();if(soundOn)blip()}
/* ---------- ฉาก (พิกัดเกม 800x450 วาดบน Canvas 1200x675) ---------- */
const cvs=$('sceneCanvas'),ctx=cvs.getContext('2d');
const petals=[],sparks=[];
for(let i=0;i<46;i++)petals.push({x:Math.random()*800,y:Math.random()*450,vx:-.3-Math.random()*.4,vy:.3+Math.random()*.45,s:Math.random()*6.28,z:Math.random()>.7?3:2});
for(let i=0;i<26;i++)sparks.push({x:Math.random()*800,y:300+Math.random()*120,vy:-.25-Math.random()*.35,c:i%2?'#8fe0ff':'#ffe27a',p:Math.random()*6.28});
const COLS=['#4aa8ff','#ffc83a','#93c5fd','#ff9ac0'];
function drawHeroes(){
  if(typeof spr!=='function'||typeof CH==='undefined')return;
  const title=mode==='title',ids=lineup.length?lineup:[0,10,1,2],n=ids.length,k=title?1.15:1.1,feet=title?256:330,gap=title?84:86,jump=cheer?Math.abs(Math.sin(frame*.3))*10:0;
  const x0=400-(n-1)*gap/2;
  ids.forEach((id,i)=>{const c=CH[id];if(!c)return;const s=spr(c,4),W=s.width*k,H=s.height*k,x=x0+i*gap,b=Math.abs(Math.sin(frame*.07+i*1.3))*2+jump,flip=title&&i>=n/2;
    ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(x,feet,W*.34,5,0,0,6.28);ctx.fill();
    const col=COLS[i%4];ctx.save();ctx.globalAlpha=.22+.08*Math.sin(frame*.1+i);ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,feet-H*.5,W*.5,H*.55,0,0,6.28);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(x,feet-b);if(flip)ctx.scale(-1,1);ctx.drawImage(s,-W/2,-H,W,H);ctx.restore();
    const ox=x+(flip?-W*.34:W*.34),oy=feet-H*.42-b,r=3.5+Math.sin(frame*.2+i)*1.2;ctx.save();ctx.globalAlpha=.35;ctx.fillStyle=col;ctx.beginPath();ctx.arc(ox,oy,r*2.4,0,6.28);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ox,oy,r*.8,0,6.28);ctx.fill();ctx.restore()})}
function loop(){
  if(mode==='off'||document.hidden){raf=0;return}
  frame++;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1200,675);ctx.setTransform(1.5,0,0,1.5,0,0);ctx.imageSmoothingEnabled=false;
  drawHeroes();
  sparks.forEach(p=>{p.y+=p.vy*(cheer?2.2:1);p.p+=.09;if(p.y<250){p.y=420;p.x=Math.random()*800}ctx.fillStyle=p.c;ctx.fillRect(Math.floor(p.x+Math.sin(p.p)*3),Math.floor(p.y),2,3)});
  petals.forEach(p=>{p.s+=.04;p.x+=p.vx+Math.sin(p.s)*.3;p.y+=p.vy;if(p.y>455){p.y=-4;p.x=Math.random()*820}if(p.x<-4)p.x=804;ctx.fillStyle='#ffa6d8';ctx.fillRect(Math.floor(p.x),Math.floor(p.y),p.z,p.z)});
  raf=requestAnimationFrame(loop)}
function play(){if(!raf&&mode!=='off')raf=requestAnimationFrame(loop)}
function setMode(m){mode=m;cvs.style.display=m==='off'?'none':'block';if(m==='off'){if(raf){cancelAnimationFrame(raf);raf=0}ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1200,675)}else play()}
function setLineup(ids){lineup=ids.slice()}
function showScreen(id){document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===id))}
function show(){showScreen('scTitle');$('stage').dataset.scr='title';$('cv').style.display='none';cheer=false;lineup=[0,10,1,2];setMode('title');$('startBtn').disabled=false}
function hide(){if(raf){cancelAnimationFrame(raf);raf=0}}  // หยุดอนิเมชันระหว่างโหลด (หน้าจะถูกสลับเมื่อเข้าเมนู)
function flash(){const f=$('startFlash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
function init(){
  if(inited)return;inited=true;
  try{soundOn=localStorage.getItem(PREF)==='1'}catch(e){}paintSound();
  $('soundBtn').addEventListener('click',toggleSound);
  $('startBtn').addEventListener('click',()=>GameFlow.start());
  $('startBtn').addEventListener('mouseenter',blip);
  addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&GameFlow.state==='title'&&$('scTitle').classList.contains('on')&&window.Auth&&Auth.state==='in'&&!/INPUT|TEXTAREA|BUTTON|SELECT/.test((document.activeElement||{}).tagName||'')&&['settingsModal','authModal','forgotModal','dlg'].every(i=>$(i).classList.contains('hidden'))){e.preventDefault();GameFlow.start()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)play()});
}
window.Title={init,show,hide,flash,chime,blip,toggleSound,paintSound,setMode,setLineup,play,showScreen,setCheer:v=>{cheer=!!v}};
})();
