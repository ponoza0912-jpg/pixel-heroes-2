/* ===== 8.7 เควสรายวัน / รายสัปดาห์ + หีบแต้ม =====
   - ทำเควส → ได้แต้ม + เพชรเล็กน้อย · สะสมแต้มครบ 20/40/60/80/100 → เปิดหีบ
   - รายวันรีเซ็ตตามวันในเครื่อง · รายสัปดาห์รีเซ็ตวันจันทร์
   - รายวันรวม ~1,200 เพชร (หีบ 1,000 + เควส 200) · รายสัปดาห์รวม ~15,000 (หีบ 12,000 + เควส 3,000)
   - เซฟ: S.quest={d,dc:{ชนิด:n},dq:[รับแล้ว],db:[หีบที่เปิด],w,wc,wq,wb}
   - ห้ามแก้เซฟตอนแค่อ่าน/แสดงผล (view() ไม่เขียน) — เขียนเฉพาะตอนนับเควส/กดรับ */
(function(){
const $=id=>document.getElementById(id),sfx=n=>window.Snd&&Snd.sfx(n);
const pad=n=>String(n).padStart(2,'0'),ymd=t=>t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate());
const today=()=>ymd(new Date());
const monday=()=>{const t=new Date();t.setHours(0,0,0,0);t.setDate(t.getDate()-((t.getDay()+6)%7));return ymd(t)};
/* เควส: k=ชนิดที่นับ, n=เป้า, p=แต้ม, g=เพชร · 'login' นับว่าทำแล้วเสมอเมื่อเข้าเกม */
const QD=[
  {k:'login',n:1,p:10,g:20,t:'เข้าเกมวันนี้'},
  {k:'wave',n:20,p:15,g:30,t:'ผ่านด่านปกติ 20 เวฟ'},
  {k:'cave',n:5,p:15,g:30,t:'ชนะถ้ำหินตีบวก 5 ครั้ง'},
  {k:'boss',n:3,p:15,g:30,t:'ชนะบอสอาวุธ 3 ครั้ง'},
  {k:'gacha',n:5,p:15,g:30,t:'สุ่มกาชา 5 ครั้ง'},
  {k:'refine',n:5,p:15,g:30,t:'ตีบวกไอเทม 5 ครั้ง'},
  {k:'salvage',n:3,p:15,g:30,t:'ย่อยไอเทม 3 ชิ้น'}];
const QW=[
  {k:'dfull',n:6,p:25,g:1000,t:'เปิดหีบรายวันครบ 100 แต้ม 6 วัน'},
  {k:'wave',n:300,p:15,g:400,t:'ผ่านด่านปกติ 300 เวฟ'},
  {k:'cave',n:50,p:15,g:400,t:'ชนะถ้ำหินตีบวก 50 ครั้ง'},
  {k:'boss',n:40,p:15,g:400,t:'ชนะบอสอาวุธ 40 ครั้ง'},
  {k:'gacha',n:60,p:15,g:400,t:'สุ่มกาชา 60 ครั้ง'},
  {k:'refine',n:50,p:15,g:400,t:'ตีบวกไอเทม 50 ครั้ง'}];
const PTS=[20,40,60,80,100];
const BD=[{gems:40,s1:5},{gems:80,s1:8},{gems:140,s1:10,s2:3},{gems:260,s1:15,s2:5},{gems:480,s1:20,s2:8,s3:1}];
const BW=[{gems:400,s1:10},{gems:800,s1:15,s2:5},{gems:1600,s1:20,s2:10},{gems:3200,s1:20,s2:15,s3:1},{gems:6000,s1:20,s2:20,s3:3}];
const KINDS=['wave','cave','boss','gacha','refine','salvage','dfull'];

/* อ่านอย่างเดียว: ถ้าข้ามวัน/สัปดาห์ คืนค่าว่าง (ไม่เขียนลงเซฟ) */
function view(){const q=S.quest||{},d=today(),w=monday(),D=q.d===d,W=q.w===w;
  return{dc:D?q.dc||{}:{},dq:D?q.dq||[]:[],db:D?q.db||[]:[],wc:W?q.wc||{}:{},wq:W?q.wq||[]:[],wb:W?q.wb||[]:[]}}
/* เขียน: เตรียมโครงของวัน/สัปดาห์ปัจจุบัน */
function live(){const d=today(),w=monday();let q=S.quest||{};
  if(q.d!==d){q.d=d;q.dc={};q.dq=[];q.db=[]}if(q.w!==w){q.w=w;q.wc={};q.wq=[];q.wb=[]}S.quest=q;return q}
function prog(Q,i,wk){const v=view(),c=wk?v.wc:v.dc,x=Q[i];return x.k==='login'?1:Math.min(x.n,c[x.k]||0)}
const pts=wk=>{const v=view(),Q=wk?QW:QD,done=wk?v.wq:v.dq;return done.reduce((a,i)=>a+(Q[i]?Q[i].p:0),0)};
/* นับเควส (เรียกจากเกม) */
function ev(k,n){if(!KINDS.includes(k)||typeof S==='undefined'||!S)return;n=Math.max(1,n|0||1);const q=live();
  q.dc[k]=Math.min(9999,(q.dc[k]||0)+n);q.wc[k]=Math.min(99999,(q.wc[k]||0)+n);dot()}
function canClaim(wk){const v=view(),Q=wk?QW:QD,done=wk?v.wq:v.dq,ops=wk?v.wb:v.db,p=pts(wk);
  return Q.some((x,i)=>!done.includes(i)&&prog(Q,i,wk)>=x.n)||PTS.some((need,i)=>p>=need&&!ops.includes(i))}
function dot(){const b=$('mQuestBtn');if(b)b.classList.toggle('dot',canClaim(false)||canClaim(true))}

function give(r){if(r.gems)S.gems+=r.gems;const st={};['s1','s2','s3'].forEach(k=>{if(r[k])st[k]=r[k]});if(Object.keys(st).length&&window.Items)Items._addStones(st)}
const rTxt=r=>{const o=[];if(r.gems)o.push('<i class="ic gem"></i>'+r.gems.toLocaleString('en-US'));
  ['s1','s2','s3'].forEach(k=>{if(r[k]){const u=uiSrc('stone_'+k);o.push((u?'<img class="qsi" src="'+u+'" alt="">':'🪨')+'×'+r[k])}});return o.join(' ')};
function claimQ(i,wk){const Q=wk?QW:QD,x=Q[i];if(!x||prog(Q,i,wk)<x.n)return;const q=live(),done=wk?q.wq:q.dq;if(done.includes(i))return;
  done.push(i);give({gems:x.g});save();sfx('confirm');toast('✅ '+x.t+' · +'+x.p+' แต้ม · 💎+'+x.g);render()}
function openChest(i,wk){const p=pts(wk);if(p<PTS[i])return;const q=live(),ops=wk?q.wb:q.db;if(ops.includes(i))return;
  ops.push(i);const r=(wk?BW:BD)[i];give(r);if(!wk&&i===4)ev('dfull',1);save();sfx('drop_item');toast('🎁 เปิดหีบ '+PTS[i]+' แต้ม: '+rTxt(r));render()}
function claimAll(wk){const Q=wk?QW:QD;let n=0;const q=live(),done=wk?q.wq:q.dq;
  Q.forEach((x,i)=>{if(!done.includes(i)&&prog(Q,i,wk)>=x.n){done.push(i);give({gems:x.g});n++}});
  const ops=wk?q.wb:q.db,p=pts(wk),got=[];PTS.forEach((need,i)=>{if(p>=need&&!ops.includes(i)){ops.push(i);const r=(wk?BW:BD)[i];give(r);got.push(r);if(!wk&&i===4)ev('dfull',1)}});
  if(n||got.length){save();sfx('drop_item');toast('รับแล้ว: เควส '+n+' ข้อ'+(got.length?' · หีบ '+got.length+' ใบ':''))}else sfx('deny');render()}

/* ---------- หน้าเควส ---------- */
let TAB='d';
function left(wk){const n=new Date(),e=new Date(n);e.setHours(24,0,0,0);if(wk)e.setDate(e.getDate()+((8-e.getDay())%7));const s=Math.max(0,e-n)/1000|0,
  d=s/86400|0,h=(s%86400)/3600|0,m=(s%3600)/60|0;return(d?d+' วัน ':'')+h+' ชม. '+m+' นาที'}
function render(){const m=$('mQuest');if(!m)return;const wk=TAB==='w',Q=wk?QW:QD,v=view(),done=wk?v.wq:v.dq,ops=wk?v.wb:v.db,p=pts(wk),B=wk?BW:BD;
  let h='<div class="res qstr"><h3>📜 เควส</h3><div class="qtabs"><button type="button" class="qtab'+(wk?'':' on')+(canClaim(false)?' dot':'')+'" data-t="d">รายวัน</button><button type="button" class="qtab'+(wk?' on':'')+(canClaim(true)?' dot':'')+'" data-t="w">รายสัปดาห์</button></div>'+
    '<p class="qleft"><b>แต้ม '+p+'/100</b> · รีเซ็ตใน '+left(wk)+'</p>'+
    '<div class="qbar"><div class="qfill" style="width:'+Math.min(100,p)+'%"></div><b class="qpt">'+p+'</b>';
  PTS.forEach((need,i)=>{const op=ops.includes(i),ok=p>=need&&!op;h+='<button type="button" class="qch'+(op?' op':'')+(ok?' ok':'')+'" data-c="'+i+'" style="left:'+need+'%"><i class="chest"></i><small>'+need+'</small></button>'});
  h+='</div><div class="qrw" id="qRw"></div><div class="qlist">';
  const order=Q.map((x,i)=>i).sort((a,b)=>{const s=i=>done.includes(i)?2:prog(Q,i,wk)>=Q[i].n?0:1;return s(a)-s(b)||a-b});
  order.forEach(i=>{const x=Q[i],c=prog(Q,i,wk),fin=c>=x.n,got=done.includes(i);
    h+='<div class="qrow'+(got?' got':fin?' fin':'')+'"><div class="qinf"><b>'+x.t+'</b><div class="qpb"><div style="width:'+(100*c/x.n)+'%"></div><span>'+c+'/'+x.n+'</span></div></div>'+
      '<div class="qrew"><span>+'+x.p+' แต้ม</span><span><i class="ic gem"></i>'+x.g+'</span></div>'+
      (got?'<span class="qdone">✓ รับแล้ว</span>':'<button type="button" class="lbtn '+(fin?'gold':'purple')+' qbtn" data-q="'+i+'"'+(fin?'':' disabled')+' data-sfx="none">'+(fin?'รับ':'ยังไม่ครบ')+'</button>')+'</div>'});
  h+='</div><div class="rbtns"><button class="lbtn gold qAll" type="button" data-sfx="none">รับทั้งหมด</button><button class="lbtn purple qX" type="button" data-back>ปิด</button></div></div>';
  m.innerHTML=h;m.classList.add('on');dot();
  m.querySelectorAll('.qtab').forEach(b=>b.onclick=()=>{TAB=b.dataset.t;sfx('click');render()});
  m.querySelectorAll('.qbtn').forEach(b=>b.onclick=()=>claimQ(+b.dataset.q,wk));
  m.querySelectorAll('.qch').forEach(b=>b.onclick=()=>{const i=+b.dataset.c;if(b.classList.contains('ok'))openChest(i,wk);
    else{sfx('click');$('qRw').innerHTML='หีบ '+PTS[i]+' แต้ม'+(ops.includes(i)?' (เปิดแล้ว)':'')+': '+rTxt(B[i])}});
  m.querySelector('.qAll').onclick=()=>claimAll(wk);m.querySelector('.qX').onclick=()=>m.classList.remove('on')}
function open(){sfx('popup');render()}

window.Quest={ev,open,dot,canClaim,view,pts,_QD:QD,_QW:QW,_BD:BD,_BW:BW,_PTS:PTS};
})();
