/* ===== Title Screen: ฉากหลัง Canvas + เสียง + ปุ่มเริ่มเกม =====
   พอร์ตจากต้นแบบ Title Screen (โลโก้ทอง ดาวและพระจันทร์ เมฆ เกาะลอยฟ้า+Torii วิหาร Portal กลีบซากุระ แฟลช)
   ตัวละคร 4 ตัวใช้สไปรต์ต้นฉบับของเกม (sprites.js) · init() ผูก Event ครั้งเดียว · วนอนิเมชันได้ทีละลูปเท่านั้น */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let inited=false,raf=0,showing=false,cheer=false,frame=0,soundOn=false,actx=null;
const PREF='ph_sound'; // ค่ากำหนดเสียงเก็บแยกจากเซฟ (ไม่แตะ phero4)
/* ---------- เสียง 8-bit ---------- */
function tone(f,d,type,delay,vol){if(!soundOn)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!actx&&AC)actx=new AC();if(!actx)return;if(actx.state==='suspended')actx.resume();
  const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+(delay||0);o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol||.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+d)}catch(e){}}
const blip=()=>tone(760,.05,'square',0,.025);
function chime(){tone(523.25,.09,'square',0,.05);tone(659.25,.09,'square',.08,.05);tone(783.99,.09,'square',.16,.05);tone(1046.5,.28,'square',.24,.06)}
function paintSound(){const l=soundOn?'เสียง: เปิด':'เสียง: ปิด';$('soundIcon').textContent=soundOn?'🔊':'🔇';$('soundText').textContent=l;const s=$('setSound');if(s)s.textContent=l}
function toggleSound(){soundOn=!soundOn;try{localStorage.setItem(PREF,soundOn?'1':'0')}catch(e){}paintSound();if(soundOn)blip()}
/* ---------- ฉากหลัง ---------- */
const canvas=$('titleCanvas'),ctx=canvas.getContext('2d');
const PS=3;let W=0,H=0,stars=[],clouds=[],petals=[],sparks=[];
function resize(){W=Math.ceil(innerWidth/PS);H=Math.ceil(innerHeight/PS);canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false;particles()}
function particles(){stars=[];const n=Math.floor(W*H/760);for(let i=0;i<n;i++)stars.push({x:Math.floor(Math.random()*W),y:Math.floor(Math.random()*H*.62),size:Math.random()>.85?2:1,phase:Math.random()*6.28,speed:.025+Math.random()*.035});
  clouds=[];for(let i=0;i<5;i++)clouds.push({x:Math.random()*W,y:Math.floor(H*(.12+i*.07)),w:36+Math.floor(Math.random()*26),speed:.05+Math.random()*.05});
  petals=[];for(let i=0;i<36;i++)petals.push({x:Math.random()*W,y:Math.random()*H,vx:-.35-Math.random()*.3,vy:.25+Math.random()*.35,sway:Math.random()*6.28});
  sparks=[];for(let i=0;i<34;i++)sparks.push({x:Math.random()*W,y:H-20-Math.random()*75,vy:-.25-Math.random()*.35,color:i%2?'#38bdf8':'#fde047',phase:Math.random()*6.28})}
const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h))};
function pagoda(bx,gy,flip){const tx=flip?bx-34:bx;R(tx+6,gy-68,22,68,'#3b0d18');R(tx+9,gy-68,16,68,'#581323');
  [gy-24,gy-46,gy-68].forEach((ty,i)=>{const s=i*2;R(tx+11+s/2,ty+4,12-s,12,'#f59e0b');R(tx+13+s/2,ty+6,8-s,8,'#fef08a');R(tx+16,ty+4,1,12,'#451a03');
    R(tx-2+s,ty,38-s*2,3,'#1e1024');R(tx+2+s,ty-2,30-s*2,2,'#2e1636');R(tx-4+s,ty-1,2,2,'#f59e0b');R(tx+36-s,ty-1,2,2,'#f59e0b')});
  R(tx+16,gy-78,2,10,'#fbbf24');
  const lx=flip?tx-3:tx+35,ly=gy-20,gs=Math.sin(frame*.08)>0?8:6;ctx.fillStyle='rgba(251,191,36,.24)';ctx.fillRect(lx-2,ly-1,gs,gs);R(lx,ly,4,6,'#ef4444');R(lx+1,ly+1,2,4,'#fef08a')}
function shrine(cx,cy,bob){const y=cy+bob;R(cx-24,y,48,4,'#271a47');R(cx-18,y+4,36,4,'#1b1133');R(cx-10,y+8,20,4,'#130b26');R(cx-4,y+12,8,3,'#0c071a');R(cx-25,y-2,50,2,'#10b981');
  R(cx-8,y-15,2,13,'#e11d48');R(cx+6,y-15,2,13,'#e11d48');R(cx-12,y-17,24,2,'#f43f5e');R(cx-10,y-13,20,2,'#be123c')}
function portal(cx,cy){const p=Math.sin(frame*.06)*3.5,b=cheer?14:0;
  [[42+p+b,'rgba(139,92,246,.15)'],[30-p*.5+b*.7,'rgba(56,189,248,.20)'],[18+p*.4+b*.4,'rgba(253,224,71,.24)']].forEach(a=>{ctx.fillStyle=a[1];ctx.beginPath();ctx.arc(cx,cy,Math.max(6,a[0]),0,6.28);ctx.fill()})}
const HEROES=[{id:0,flip:false,col:'#38bdf8'},{id:10,flip:false,col:'#fbbf24'},{id:1,flip:true,col:'#93c5fd'},{id:2,flip:true,col:'#ff9ac0'}];
function heroes(gy){
  if(typeof spr!=='function'||typeof CH==='undefined')return;
  const jump=cheer?Math.abs(Math.sin(frame*.3))*6:0,cx=Math.floor(W*.5),sp=Math.min(68,Math.floor(W*.22));
  const xs=[cx-sp-12,cx-Math.floor(sp*.38),cx+Math.floor(sp*.38),cx+sp+12];
  HEROES.forEach((h,i)=>{const s=spr(CH[h.id],2),b=Math.floor(Math.abs(Math.sin(frame*.08+i*1.4))*2+jump),x=xs[i],y=gy-s.height+2-b;
    R(x-9,gy-1,18,2,'rgba(0,0,0,.55)');
    ctx.save();ctx.translate(x,0);if(h.flip)ctx.scale(-1,1);ctx.drawImage(s,-Math.floor(s.width/2),y);ctx.restore();
    const ox=x+(h.flip?-15:15),oy=y+24,r=Math.sin(frame*.22+i)>0?5:4; // เอฟเฟกต์พลังงานที่มือ
    ctx.fillStyle=h.col;ctx.globalAlpha=.28;ctx.fillRect(ox-r-2,oy-r-2,r*2+4,r*2+4);ctx.globalAlpha=1;R(ox-r/2,oy-r/2,r,r,h.col);R(ox-1,oy-1,2,2,'#fff');
    if(cheer){const sy=gy-30-((frame*2+i*7)%18);R(x-7,sy,2,2,'#fde047');R(x+6,sy+4,2,2,'#38bdf8')}})}
function loop(){
  if(!showing){raf=0;return}
  frame++;ctx.imageSmoothingEnabled=false;
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#070514');g.addColorStop(.5,'#170f36');g.addColorStop(.84,'#2d133b');g.addColorStop(1,'#1a0c26');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  stars.forEach(s=>{s.phase+=s.speed;ctx.fillStyle='rgba(254,249,195,'+(.28+Math.abs(Math.sin(s.phase))*.72)+')';ctx.fillRect(s.x,s.y,s.size,s.size)});
  const mx=Math.floor(W*.22),my=Math.floor(H*.2);ctx.fillStyle='rgba(253,224,71,.08)';ctx.beginPath();ctx.arc(mx,my,26,0,6.28);ctx.fill();ctx.fillStyle='#fef9c3';ctx.beginPath();ctx.arc(mx,my,12,0,6.28);ctx.fill();
  clouds.forEach(c=>{c.x+=c.speed;if(c.x>W+10)c.x=-c.w-10;ctx.fillStyle='rgba(49,34,89,.45)';ctx.fillRect(Math.floor(c.x),c.y,c.w,4);ctx.fillRect(Math.floor(c.x+6),c.y-2,c.w-12,2)});
  if(W>130)shrine(Math.floor(W*.79),Math.floor(H*.25),Math.round(Math.sin(frame*.03)*2));
  const gy=H-24;ctx.fillStyle='#0e0a24';ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(0,H*.58);ctx.lineTo(W*.24,H*.46);ctx.lineTo(W*.5,H*.56);ctx.lineTo(W*.76,H*.45);ctx.lineTo(W,H*.55);ctx.lineTo(W,gy);ctx.fill();
  if(W>180){pagoda(6,gy,false);pagoda(W-6,gy,true)}
  portal(Math.floor(W*.5),gy-26);
  R(0,gy,W,24,'#24141d');R(0,gy,W,2,'#f59e0b');R(0,gy+2,W,1,'#be123c');ctx.fillStyle='rgba(251,191,36,.14)';for(let x=0;x<W;x+=16)ctx.fillRect(x,gy+3,1,21);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(0,gy+12,W,1);
  heroes(gy);
  sparks.forEach(sp=>{sp.y+=sp.vy*(cheer?2.2:1);sp.phase+=.09;if(sp.y<gy-75){sp.y=gy-2;sp.x=Math.random()*W}ctx.fillStyle=sp.color;ctx.fillRect(Math.floor(sp.x+Math.sin(sp.phase)*2),Math.floor(sp.y),1,2)});
  petals.forEach(p=>{p.sway+=.04;p.x+=p.vx+Math.sin(p.sway)*.25;p.y+=p.vy;if(p.y>H){p.y=-3;p.x=Math.random()*W}if(p.x<0)p.x=W;R(p.x,p.y,2,2,'#f472b6')});
  raf=requestAnimationFrame(loop)}
function play(){if(raf||!showing)return;raf=requestAnimationFrame(loop)}
function show(){$('titleRoot').classList.remove('hidden');document.body.classList.add('title-mode');showing=true;cheer=false;$('startBtn').disabled=false;resize();play()}
function hide(){showing=false;if(raf){cancelAnimationFrame(raf);raf=0}$('titleRoot').classList.add('hidden')}
function flash(){const f=$('startFlash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
function init(){
  if(inited)return;inited=true;
  try{soundOn=localStorage.getItem(PREF)==='1'}catch(e){}paintSound();
  $('soundBtn').addEventListener('click',toggleSound);
  $('startBtn').addEventListener('click',()=>GameFlow.start());
  $('startBtn').addEventListener('mouseenter',blip);
  addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&showing&&GameFlow.state==='title'&&window.Auth&&Auth.state==='in'&&!/INPUT|TEXTAREA|BUTTON|SELECT/.test((document.activeElement||{}).tagName||'')&&$('settingsModal').classList.contains('hidden')){e.preventDefault();GameFlow.start()}});
  addEventListener('resize',()=>{if(showing)resize()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else play()});
}
window.Title={init,show,hide,flash,chime,toggleSound,paintSound,setCheer:v=>{cheer=!!v}};
})();
