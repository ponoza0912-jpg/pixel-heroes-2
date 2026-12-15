/* PIXEL HEROES — เสียงประกอบ + เพลงพื้นหลังแบบชิปทูน สังเคราะห์สดด้วย WebAudio (ไม่ใช้ไฟล์เสียง)
   Snd.sfx(name)  เล่นเอฟเฟกต์ · Snd.bgm('title'|'menu'|'battle'|'gacha'|null) เปลี่ยนเพลง
   ตั้งค่า: เสียงเอฟเฟกต์ (ph_sound) และ เพลง (ph_music) แยกกัน เก็บใน localStorage */
(function(){
'use strict';
const AC=window.AudioContext||window.webkitAudioContext;
let ctx=null,master=null,sfxBus=null,musBus=null,noiseBuf=null;
const pref=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v==='1'}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,v?'1':'0')}catch(e){}};
let sfxOn=pref('ph_sound',true),musOn=pref('ph_music',true);
function init(){if(ctx||!AC)return ctx;try{ctx=new AC();master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination);
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(master);
  sfxBus=ctx.createGain();sfxBus.gain.value=.55;sfxBus.connect(comp);musBus=ctx.createGain();musBus.gain.value=musOn?.22:0;musBus.connect(comp);
  ctx.onstatechange=()=>{if(ctx.state==='running'&&want&&!cur)startSong(want)};
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ctx=null}return ctx}
/* เบราว์เซอร์มือถือต้องมีการแตะก่อนจึงเล่นเสียงได้ */
/* Chrome มือถือนับเฉพาะ touchend/click/pointerup/keydown เป็นการอนุญาตเสียง (touchstart/pointerdown ไม่นับ) */
function unlock(){if(!init())return;if(ctx.state!=='running')ctx.resume().then(()=>{if(want&&!cur)startSong(want)}).catch(()=>{});else if(want&&!cur)startSong(want)}
['pointerdown','pointerup','touchend','click','keydown'].forEach(e=>addEventListener(e,unlock,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){stopSong();ctx.suspend().catch(()=>{})}else ctx.resume().then(()=>{if(want&&!cur)startSong(want)}).catch(()=>{})});
/* ---------- ตัวสร้างเสียงพื้นฐาน ---------- */
function osc(t,f,d,type,vol,bus,slide,att){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||.005));
  g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(bus||sfxBus);o.start(t);o.stop(t+d+.02)}
function noise(t,d,vol,bus,freq,q,type,slide){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;
  f.type=type||'bandpass';f.frequency.setValueAtTime(freq||2000,t);if(slide)f.frequency.exponentialRampToValueAtTime(slide,t+d);f.Q.value=q||1;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(bus||sfxBus);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
const N=n=>440*Math.pow(2,(n-69)/12); // MIDI → Hz
/* ---------- เอฟเฟกต์ ---------- */
const last={};
const FX={
  click:t=>osc(t,880,.05,'square',.12),
  hit:t=>{noise(t,.09,.35,0,1800,1.2);osc(t,180,.08,'square',.12,0,70)},
  crit:t=>{noise(t,.14,.45,0,1200,1);osc(t,240,.12,'sawtooth',.15,0,60)},
  slash:t=>{noise(t,.12,.35,0,5000,2,'bandpass',1500);osc(t,1400,.06,'triangle',.06,0,700)},
  katana:t=>{noise(t,.1,.3,0,7000,4,'bandpass',3000);osc(t,2200,.08,'sine',.08,0,1200)},
  tal:t=>{osc(t,1318,.12,'triangle',.1);osc(t+.05,1760,.14,'triangle',.08)},
  bash:t=>{osc(t,140,.16,'square',.25,0,50);noise(t,.12,.4,0,600,.8,'lowpass')},
  heal:t=>{[72,76,79,84].forEach((n,i)=>osc(t+i*.06,N(n),.22,'triangle',.1))},
  spark:t=>{osc(t,2600,.08,'square',.06,0,1800);noise(t,.05,.15,0,8000,3)},
  sk_twin_gale:t=>{[0,.12,.24].forEach((d,i)=>{noise(t+d,.13,.4,0,4500+i*800,2,'bandpass',1200);osc(t+d,900+i*200,.1,'sawtooth',.07,0,400)});osc(t,N(64),.4,'square',.06,0,N(76))},
  sk_violet_moon:t=>{noise(t,.7,.35,0,600,1.5,'bandpass',6000);osc(t,N(55),.7,'sawtooth',.09,0,N(79));osc(t+.1,N(67),.5,'triangle',.06)},
  sk_blossom:t=>{[79,83,86,91].forEach((n,i)=>osc(t+i*.08,N(n),.6,'sine',.11));osc(t,N(67),.8,'triangle',.06)},
  water:t=>{osc(t,520,.14,'sine',.12,0,260);noise(t+.06,.12,.25,0,1800,1.2,'bandpass',600)},
  fire:t=>{noise(t,.22,.35,0,900,1,'lowpass',2400);osc(t,180,.18,'sawtooth',.07,0,90)},
  arrow:t=>{noise(t,.09,.3,0,6000,3,'bandpass',2500);osc(t,1900,.05,'triangle',.05,0,900)},
  sk_aqua_burst:t=>{osc(t,N(72),.35,'sine',.12,0,N(60));noise(t+.25,.35,.35,0,1600,1,'bandpass',500);osc(t+.25,N(84),.3,'triangle',.06)},
  sk_meteor_fall:t=>{noise(t,.9,.3,0,400,1,'lowpass',3000);osc(t,N(48),.9,'sawtooth',.1,0,N(31));[.35,.5,.65].forEach(d=>noise(t+d,.25,.4,0,700,.8,'lowpass'))},
  sk_maple_rain:t=>{osc(t,N(76),.25,'triangle',.08,0,N(88));[.3,.38,.46,.54,.62].forEach(d=>noise(t+d,.07,.25,0,5000,3,'bandpass',2000))},
  ice:t=>{osc(t,1760,.1,'triangle',.07,0,2600);noise(t,.1,.25,0,8000,3,'bandpass',5000)},
  star:t=>{osc(t,N(88),.18,'sine',.08);osc(t+.05,N(95),.2,'sine',.06)},
  heavy:t=>{noise(t,.16,.45,0,3000,1.5,'bandpass',900);osc(t,110,.2,'square',.12,0,55)},
  sk_blizzard:t=>{noise(t,1.1,.35,0,3000,1,'bandpass',8000);[84,88,91].forEach((n,i)=>osc(t+.2+i*.1,N(n),.4,'sine',.06))},
  sk_dragon_wave:t=>{osc(t,N(40),.8,'sawtooth',.12,0,N(55));noise(t+.1,.6,.4,0,1200,1,'bandpass',400);osc(t+.3,N(64),.4,'square',.05)},
  sk_star_fall:t=>{[76,79,83,88,91,95].forEach((n,i)=>osc(t+i*.07,N(n),.5,'sine',.08));noise(t+.45,.5,.3,0,900,1,'lowpass')},
  gun:t=>{noise(t,.08,.5,0,3000,1,'lowpass',900);osc(t,220,.08,'square',.08,0,80)},
  sk_stone_aegis:t=>{osc(t,N(36),.7,'square',.14,0,N(31));noise(t,.5,.35,0,500,.8,'lowpass',150);osc(t+.2,N(60),.5,'triangle',.06)},
  sk_lion_bulwark:t=>{[64,67,71,76].forEach((n,i)=>osc(t+i*.06,N(n),.55,'triangle',.09));osc(t,N(40),.7,'square',.1,0,N(35))},
  sk_sacred_dance:t=>{[88,91,95,88,91,98].forEach((n,i)=>osc(t+i*.09,N(n),.35,'sine',.08));osc(t,N(72),.9,'triangle',.05)},
  sk_thunder_shot:t=>{noise(t,.4,.3,0,4000,2,'bandpass',8000);osc(t+.35,90,.3,'sawtooth',.16,0,40);noise(t+.35,.3,.5,0,2500,1,'lowpass',600)},
  sk_iron_bulwark:t=>{osc(t,N(40),.9,'square',.16,0,N(33));osc(t,N(52),.9,'triangle',.12);noise(t,.5,.3,0,400,.7,'lowpass',120);osc(t+.05,N(76),.5,'sine',.05)},
  skill:t=>{osc(t,N(72),.3,'square',.08,0,N(84))},
  boss:t=>{osc(t,N(33),1.2,'sawtooth',.16,0,N(28));noise(t,1.1,.25,0,300,.8,'lowpass',80);osc(t+.3,N(45),.8,'square',.08)},
  win:t=>{[72,76,79,84,79,84].forEach((n,i)=>osc(t+i*.09,N(n),i==5?.45:.12,'square',.1))},
  lose:t=>{[67,63,60,55].forEach((n,i)=>osc(t+i*.18,N(n),.3,'triangle',.12));osc(t+.72,N(48),.8,'square',.08)},
  charge:t=>{osc(t,N(48),2.4,'sawtooth',.06,0,N(84),.6);osc(t,N(55),2.4,'square',.04,0,N(91),.6);noise(t,2.4,.18,0,300,2,'bandpass',8000);
    for(let i=0;i<10;i++)osc(t+.5+i*.19,N(84+(i%4)*3),.12,'triangle',.05)},
  flash:t=>{noise(t,.6,.5,0,9000,.5,'highpass');osc(t,N(96),.5,'sine',.08,0,N(84));[72,79,84,88].forEach(n=>osc(t,N(n),.9,'triangle',.06))},
  card_R:t=>{osc(t,N(76),.12,'square',.08);osc(t+.06,N(83),.16,'square',.07)},
  card_SR:t=>{[76,83,88].forEach((n,i)=>osc(t+i*.06,N(n),.18,'square',.08))},
  card_SSR:t=>{[76,80,83,88,92].forEach((n,i)=>osc(t+i*.05,N(n),.3,'square',.08));noise(t,.4,.15,0,9000,1,'highpass')},
  card_SSRP:t=>{[72,76,79,84,88,91,96].forEach((n,i)=>osc(t+i*.05,N(n),.5,'square',.08));noise(t,.8,.2,0,10000,1,'highpass')},
  new:t=>{[88,91,96].forEach((n,i)=>osc(t+i*.05,N(n),.12,'sine',.07))},
  ok:t=>{osc(t,N(79),.08,'square',.1);osc(t+.07,N(86),.14,'square',.1)},
  deny:t=>{osc(t,220,.12,'square',.12);osc(t+.1,165,.18,'square',.12)}
};
function sfx(name){if(!sfxOn||!init())return;const f=FX[name];if(!f)return;
  if(ctx.state!=='running'){if(document.hidden)return;ctx.resume().then(()=>{try{f(ctx.currentTime+.005)}catch(e){}}).catch(()=>{});return}const n=performance.now();
  if(last[name]&&n-last[name]<45)return;last[name]=n;try{f(ctx.currentTime+.005)}catch(e){}}
/* ---------- เพลงพื้นหลัง (ซีเควนเซอร์แบบ lookahead) ----------
   แต่ละเพลง: bpm, ความยาว 16 ขั้นต่อห้อง, ชุดคอร์ด (ราก MIDI), ทำนอง (MIDI หรือ 0=พัก) */
const SONGS={
  title:{bpm:92,steps:8,chords:[57,53,48,55],mel:[69,0,72,0,76,0,74,72, 69,0,67,0,69,0,0,0, 64,0,67,0,72,0,71,69, 67,0,0,64,67,0,0,0],lead:'triangle',arp:[0,7,12,16],drum:0,pad:1},
  menu:{bpm:104,steps:8,chords:[60,57,53,55],mel:[76,0,79,76,74,0,72,0, 72,0,74,76,69,0,0,0, 69,72,74,0,72,0,69,67, 67,0,71,74,79,0,0,0],lead:'square',arp:[0,4,7,12],drum:1,pad:0},
  battle:{bpm:150,steps:8,chords:[57,57,53,55,57,57,52,52],mel:[69,0,69,72,0,74,76,0, 76,74,72,0,74,0,69,0, 65,0,69,72,0,77,76,74, 72,0,71,0,72,74,76,0,
    81,0,79,76,0,74,76,0, 72,0,74,76,79,0,76,74, 76,0,0,72,0,71,69,0, 68,0,71,0,76,0,0,0],lead:'square',arp:[0,12,7,12],drum:2,pad:0,bass:'sawtooth'},
  gacha:{bpm:84,steps:8,chords:[62,58,55,57],mel:[74,0,0,77,81,0,79,0, 77,0,0,74,72,0,0,0, 74,0,77,0,82,0,81,79, 81,0,0,0,0,0,0,0],lead:'sine',arp:[0,7,10,14,19],drum:0,pad:1}
};
let want=null,cur=null,timer=0,step=0,nextT=0;
function startSong(n){stopSong();if(!n||!musOn||!init()||ctx.state!=='running')return;cur=n;step=0;nextT=ctx.currentTime+.08;timer=setInterval(sched,25)}
function stopSong(){if(timer){clearInterval(timer);timer=0}cur=null}
function sched(){if(!ctx||!cur)return;const s=SONGS[cur],dt=60/s.bpm/2;     // 1 ขั้น = เขบ็ด 1 ชั้น
  while(nextT<ctx.currentTime+.12){play(s,step,nextT,dt);step++;nextT+=dt}}
function play(s,i,t,dt){const bar=Math.floor(i/s.steps)%s.chords.length,root=s.chords[bar],k=i%s.steps,B=musBus;
  // เบส
  if(k%2==0)osc(t,N(root-24+(k==6&&s.drum==2?7:0)),dt*1.8,s.bass||'triangle',s.drum==2?.13:.16,B);
  // อาร์เปจโจ
  const a=s.arp[i%s.arp.length];osc(t,N(root+a+(s.pad?12:0)),dt*(s.pad?3:.9),s.pad?'sine':'square',s.pad?.05:.035,B);
  // แพด (คอร์ดยาว) เปลี่ยนห้อง
  if(s.pad&&k==0){[0,4,7].forEach(x=>osc(t,N(root+x),dt*s.steps*.98,'triangle',.035,B,0,.25))}
  // ทำนอง
  const m=s.mel[i%s.mel.length];if(m)osc(t,N(m),dt*(s.mel[(i+1)%s.mel.length]?1:1.9),s.lead,s.lead=='sine'?.09:.07,B);
  // กลอง
  if(s.drum){if(k%4==0)osc(t,150,.12,'sine',.35,B,45);if(s.drum==2&&k%4==2)noise(t,.1,.22,B,1800,.7);
    if(k%2==1||s.drum==2)noise(t,.03,s.drum==2?.1:.07,B,9000,1,'highpass');if(s.drum==1&&k==4)noise(t,.09,.15,B,1500,.7)}}
function bgm(n){want=n||null;if(want===cur)return;if(!want){stopSong();return}if(ctx&&ctx.state==='running')startSong(want)}
function setSfx(v){sfxOn=!!v;save('ph_sound',sfxOn);if(sfxOn){unlock();sfx('click')}}
function setMusic(v){musOn=!!v;save('ph_music',musOn);if(musBus)musBus.gain.value=musOn?.22:0;if(musOn){unlock();const w=want;cur=null;bgm(w)}else stopSong()}
window.Snd={sfx,bgm,setSfx,setMusic,get sfxOn(){return sfxOn},get musicOn(){return musOn},unlock};
/* เสียงคลิกปุ่มทั่วไป */
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled&&!b.closest('#dbg'))sfx('click')},true);
})();
