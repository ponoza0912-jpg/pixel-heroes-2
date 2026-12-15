/* PIXEL HEROES - Game + Battle + Gacha + Character + Local Save Manager (ต้นฉบับเดิม แก้เฉพาะจุดเชื่อมบัญชี/คลาวด์) */

const $=id=>document.getElementById(id),cl=id=>{$(id).classList.remove('on');if(id=='mh'){if(S.tut==2){S.tut=3;save()}if(JSON.stringify(S.team)!=sig)startWave();else draw_team()}else draw_team();tut()};let sig='';

// ---------- state ----------
let S,SAVE_LOCK=false,LOADMSG='';const SV=window.PH_SAVE_KEY||'phero4'; // เซฟในเครื่องแยกตามผู้เล่น (phero4_u_<uid>) · เซฟเดิม 'phero4' ไม่ถูกแตะ
let LOCKWHY='',LOCKKIND='',lastRaw=null,lastJson=null,lastSavedAt=null,saveFail=0,ALLOW_EMPTY=false;
let ACTIVE=false; // เกมเริ่มทำงาน/บันทึกได้หลังเข้าสู่ระบบและโหลดเซฟแล้วเท่านั้น (startGame)
function fresh(){const e=()=>[null,null,null,null];return{gems:200,best:1,wave:1,own:{},team:e(),teams:{"1":e(),"2":e(),"3":e()},activeTeam:1,pity:0,tut:0}}
// ===== Save Manager: core (encode / validate / migrate) =====
const canon=o=>Array.isArray(o)?'['+o.map(canon).join(',')+']':o&&typeof o=='object'?'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}':JSON.stringify(o);
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const b64=s=>{const b=new TextEncoder().encode(s);let t='';b.forEach(x=>t+=String.fromCharCode(x));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=t=>{t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const r=atob(t),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(u)};
const enc=d=>{const p=b64(canon({k:'phero4',v:1,d}));return 'PH1.'+p+'.'+fnv(p)};
// strict=true: นำเข้าจากภายนอก (ข้อมูลไม่ครบ/ผิดต้องปฏิเสธ), strict=false: อ่านเซฟเก่าในเครื่อง (ซ่อม/ย้ายข้อมูลให้มากที่สุด)
function normalize(o,strict){
if(!o||typeof o!='object'||Array.isArray(o))return{err:'ข้อมูลไม่ใช่รูปแบบเซฟของเกม'};
const w=[],fixed=[];
try{
const bad=n=>{throw new Error('ค่า '+n+' ไม่ถูกต้อง')};
if(strict){const m=['gems','best','wave','own','team'].filter(k=>!(k in o));if(m.length)throw new Error('ข้อมูลไม่ครบ ขาด: '+m.join(', '))}
const D=fresh(),r=Object.assign({},o);
const num=(k,min,max,def)=>{let v=o[k];if(v===undefined)return def;if(typeof v=='string'&&v.trim()!==''&&!strict)v=Number(v);
if(typeof v!='number'||!isFinite(v)){if(strict)bad(k);w.push(k+' ผิดปกติ ใช้ค่าเริ่มต้น');fixed.push(k);return def}
if(Math.floor(v)!==v||v<min||v>max){if(strict)bad(k);w.push(k+' เกินช่วง ปรับให้อยู่ในช่วง');fixed.push(k);return Math.min(max,Math.max(min,Math.floor(v)))}return v};
const own={};
const ownBad=o.own!==undefined&&(typeof o.own!='object'||o.own===null||Array.isArray(o.own));
if(ownBad){if(strict)bad('own');w.push('ข้อมูลตัวละคร (own) เสีย');fixed.push('own')}
if(o.own!==undefined&&!ownBad){
for(const k of Object.keys(o.own)){const v=o.own[k];
if(!/^\d{1,4}$/.test(k)){if(strict)bad('own');w.push('ข้ามตัวละครที่ id ไม่ถูกต้อง');continue}
if(typeof v!='number'||!isFinite(v)||Math.floor(v)!==v||v<1||v>5){if(strict)bad('ดาวของตัวละคร '+k);own[k]=Math.min(5,Math.max(1,Math.floor(Number(v))||1));w.push('ปรับดาวตัวละคร id '+k);continue}
own[k]=v}}
let team=o.team===undefined?D.team:o.team;if(!Array.isArray(team)){if(strict)bad('team');w.push('ข้อมูลทีมเสีย');fixed.push('team');team=D.team}
if(team.length>4){if(strict)bad('team');w.push('ทีมยาวเกิน 4 ช่อง ตัดส่วนเกิน');team=team.slice(0,4)}
team=team.concat([null,null,null,null]).slice(0,4);const seen={};
team=team.map(id=>{if(id===null||id===undefined)return null;
if(typeof id!='number'||Math.floor(id)!==id||id<0){if(strict)bad('team');w.push('ช่องทีมผิดปกติ ถูกล้างช่องนั้น');return null}
if(!(id in own)){if(strict)bad('team (มีตัวละครที่ไม่ได้เป็นเจ้าของ)');w.push('ทีมมีตัวละครที่ไม่ได้เป็นเจ้าของ ถูกล้างช่องนั้น');return null}
if(seen[id]){if(strict)bad('team (ซ้ำ)');w.push('ทีมมีตัวละครซ้ำ ถูกล้างช่องที่ซ้ำ');return null}seen[id]=1;
if(!CH[id]){w.push('ตัวละคร id '+id+' เกมนี้ยังไม่รู้จัก เก็บไว้ในคลังแต่ไม่ใส่ทีม');return null}return id});
r.gems=num('gems',0,1e9,D.gems);r.wave=num('wave',1,99999,1);r.best=num('best',1,99999,1);
if(r.best<r.wave){r.best=r.wave;w.push('best ต่ำกว่า wave ปรับให้เท่ากัน')}
{const e=()=>[null,null,null,null],ok=id=>typeof id=='number'&&Number.isInteger(id)&&(id+'') in own&&CH[id];
const clean=arr=>{if(!Array.isArray(arr))return e();const seen={};return arr.concat(e()).slice(0,4).map(id=>(ok(id)&&!seen[id]&&(seen[id]=1))?id:null)};
if(o.teams!==undefined&&(typeof o.teams!='object'||o.teams===null||Array.isArray(o.teams))){if(strict)bad('teams');w.push('ข้อมูลทีม (teams) เสีย');fixed.push('teams')}
const rt=(o.teams&&typeof o.teams=='object'&&!Array.isArray(o.teams))?o.teams:null,T={};
for(const k of['1','2','3'])T[k]=rt?clean(rt[k]):e();
let at=(Number.isInteger(o.activeTeam)&&o.activeTeam>=1&&o.activeTeam<=3)?o.activeTeam:1;
if(!rt)T['1']=team.slice();else if(!rt[String(at)])T[String(at)]=team.slice();
r.teams=T;r.activeTeam=at;team=T[String(at)].slice()}
r.own=own;r.team=team;r.pity=num('pity',0,59,0);
r.tut=o.tut===undefined?(Object.keys(own).length?3:0):num('tut',0,3,0);
return{data:r,warns:w,fixed,changed:canon(r)!==canon(o)}
}catch(e){return{err:e.message}}}
function dec(code){code=String(code||'').replace(/\s+/g,'');
if(!code)return{err:'ยังไม่ได้ใส่รหัสเซฟ'};
const m=/^PH1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(code);if(!m)return{err:'รูปแบบรหัสไม่ถูกต้อง (ต้องขึ้นต้นด้วย PH1.)'};
if(fnv(m[1])!==m[2])return{err:'รหัสไม่สมบูรณ์หรือถูกแก้ไข (ผลตรวจสอบไม่ตรง) ลองคัดลอกใหม่ทั้งหมด'};
let o;try{o=JSON.parse(unb64(m[1]))}catch(e){return{err:'อ่านข้อมูลในรหัสไม่ได้'}}
if(!o||o.k!=='phero4'||o.v!==1)return{err:'รหัสนี้ไม่ใช่ของ Pixel Heroes หรือเป็นเวอร์ชันที่ไม่รองรับ'};
return normalize(o.d,true)}
function parseFile(txt){let o;try{o=JSON.parse(txt)}catch(e){return{err:'ไฟล์ไม่ใช่ JSON ที่อ่านได้'}}
if(!o||typeof o!='object'||Array.isArray(o))return{err:'โครงสร้างไฟล์ไม่ถูกต้อง'};
if(o.app==='PixelHeroes'){if(o.key!=='phero4'||o.version!==1)return{err:'ไฟล์สำรองนี้เป็นเวอร์ชันที่ไม่รองรับ'};
if(o.checksum!==undefined&&o.checksum!==fnv(canon(o.data)))return{err:'ไฟล์ถูกแก้ไขหรือเสียหาย (ผลตรวจสอบไม่ตรง)'};return normalize(o.data,true)}
if('gems' in o&&'own' in o&&'team' in o)return normalize(o,true);
return{err:'ไฟล์นี้ไม่ใช่ไฟล์สำรองของ Pixel Heroes'}}
const stash=(k,raw)=>{try{localStorage.setItem(k,raw)}catch(e){}};
/* กู้คืนเฉพาะฟิลด์ที่เสีย จากสำเนาล่าสุด (autobak / สำรองอัตโนมัติ) ส่วนที่ปกติไม่ถูกแตะ */
function recoverFields(r){const done=[],srcs=[];
  try{const a=JSON.parse(localStorage.getItem(SV+'_autobak')||'null');if(a&&a.d)srcs.push(a.d)}catch(e){}
  try{(JSON.parse(localStorage.getItem(SV+'_backups')||'[]')||[]).forEach(b=>{const x=dec(b.code);if(x&&!x.err)srcs.push(x.data)})}catch(e){}
  const okn=v=>typeof v=='number'&&isFinite(v);
  for(const f of r.fixed)for(const s of srcs){
    if(['gems','best','wave','pity','tut'].includes(f)&&okn(s[f])){r.data[f]=s[f];done.push(f);break}
    if(f==='own'&&s.own&&typeof s.own=='object'&&!Array.isArray(s.own)){r.data.own=Object.assign({},s.own);done.push(f);break}
    if(f==='team'&&Array.isArray(s.team)){r.data.team=s.team.slice();done.push(f);break}}
  if(done.length){const n=normalize(r.data,false);if(!n.err)r.data=n.data}
  return done}
function loadSave(){let raw=null;
try{raw=localStorage.getItem(SV)}catch(e){return{S:fresh(),lock:true,msg:'อ่านที่เก็บข้อมูลของเบราว์เซอร์ไม่ได้ ระบบจะไม่บันทึกทับ'}}
if(raw===null)return{S:fresh(),lock:false};
let o,ok=true;try{o=JSON.parse(raw)}catch(e){ok=false}
const r=ok?normalize(o,false):{err:1};
if(!r.err&&r.fixed&&r.fixed.length){const rc=recoverFields(r);if(rc.length)r.warns.push('กู้คืนเฉพาะส่วนที่เสียจากสำเนา: '+rc.join(', '))}
if(r.err){stash(SV+'_corrupt_'+Date.now(),raw);return{S:fresh(),lock:true,msg:'เซฟเดิมในเครื่องอ่านไม่ได้ ระบบเก็บสำเนาไว้แล้วและจะไม่เขียนทับ'}}
if(r.changed){stash(SV+'_premigrate_'+Date.now(),raw);return{S:r.data,lock:false,msg:'ปรับข้อมูลเซฟเก่าให้เข้ากับเวอร์ชันนี้แล้ว (เก็บสำเนาเดิมไว้)'+(r.warns.length?': '+r.warns.join(' / '):'')}}
return{S:r.data,lock:false}}
{const L=loadSave();S=L.S;SAVE_LOCK=L.lock;LOADMSG=L.msg||'';if(L.lock){LOCKKIND='corrupt';LOCKWHY='⚠️ '+LOADMSG}
let raw=null;try{raw=localStorage.getItem(SV)}catch(e){}lastRaw=raw;
try{lastJson=!SAVE_LOCK&&(raw===null||canon(JSON.parse(raw))===canon(S))?JSON.stringify(S):null}catch(e){lastJson=null}}
// ===== Auto Save: บันทึกทันทีเมื่อข้อมูลถาวรเปลี่ยน (ไม่บันทึกทุกเฟรม) =====
const sp=t=>{try{return JSON.parse(t)}catch(e){return null}};
function lockSave(msg,kind){SAVE_LOCK=true;LOCKWHY='⚠️ '+msg;LOCKKIND=kind||'';warnBar()}
function setStat(ok){const e=$('asv');if(!e)return;
if(ok){lastSavedAt=new Date();e.className='asv';e.textContent='✅ บันทึกอัตโนมัติแล้ว · ล่าสุด '+lastSavedAt.toLocaleTimeString('th-TH')}
else{e.className='asv err';e.textContent='⚠️ บันทึกอัตโนมัติไม่สำเร็จ'+(lastSavedAt?' (สำเร็จครั้งล่าสุด '+lastSavedAt.toLocaleTimeString('th-TH')+')':'');if(saveFail===1)toast('⚠️ บันทึกไม่สำเร็จ<br>ลองสำรองด้วยรหัสเซฟ')}
warnBar()}
function commit(){
if(!ACTIVE||SAVE_LOCK)return false;
const ok=S&&typeof S=='object'&&Number.isFinite(S.gems)&&Number.isFinite(S.wave)&&S.own&&typeof S.own=='object'&&Array.isArray(S.team);
if(!ok){saveFail++;setStat(false);return false}
const json=JSON.stringify(S);if(json===lastJson)return true;
try{
const cur=localStorage.getItem(SV);
if(cur!==lastRaw){lockSave('เซฟถูกเปลี่ยนจากแท็บอื่นหรือโปรแกรมอื่น ระบบหยุดบันทึกทับเพื่อป้องกันข้อมูลหาย รีเฟรชหน้านี้เพื่อใช้ข้อมูลล่าสุด');return false}
if(!ALLOW_EMPTY&&cur!==null&&Object.keys(S.own).length===0){const o=sp(cur);if(o&&o.own&&Object.keys(o.own).length>0){lockSave('ข้อมูลในเกมว่างเปล่าแต่เซฟเดิมมีตัวละคร ระบบไม่บันทึกทับ ลองรีเฟรชหน้านี้');return false}}
localStorage.setItem(SV,json);
if(localStorage.getItem(SV)!==json)throw new Error('verify');
lastRaw=json;lastJson=json;saveFail=0;setStat(true);try{window.CloudSave&&CloudSave.notify()}catch(_){}return true
}catch(e){saveFail++;setStat(false);return false}}
const save=commit;
function flush(){if(!ACTIVE)return;commit();try{window.CloudSave&&CloudSave.flushNow()}catch(_){}try{if(!SAVE_LOCK&&Object.keys(S.own).length)localStorage.setItem(SV+'_autobak',JSON.stringify({t:new Date().toISOString(),d:S}))}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
addEventListener('pagehide',flush);addEventListener('beforeunload',flush);
addEventListener('storage',e=>{if((e.key===null||e.key===SV)&&e.newValue!==lastRaw&&!SAVE_LOCK)lockSave('เซฟถูกเปลี่ยนจากแท็บอื่น ระบบหยุดบันทึกทับเพื่อป้องกันข้อมูลหาย รีเฟรชหน้านี้เพื่อใช้ข้อมูลล่าสุด')});
setInterval(()=>{if(!SAVE_LOCK&&JSON.stringify(S)!==lastJson)commit()},1000);
const BKK=SV+'_backups';
const getBk=()=>{try{const a=JSON.parse(localStorage.getItem(BKK)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
function backupNow(why){try{const a=getBk();a.unshift({t:new Date().toISOString(),why,code:enc(S)});a.length=Math.min(a.length,5);localStorage.setItem(BKK,JSON.stringify(a));return{ok:true}}catch(e){return{ok:false}}}
function applySave(d,why){const bk=backupNow(why);if(!bk.ok)return{ok:false,msg:'สำรองเซฟปัจจุบันไม่สำเร็จ จึงยกเลิกการนำเข้า (เซฟเดิมไม่เปลี่ยน)'};
const json=JSON.stringify(d);let prev=null;
try{prev=localStorage.getItem(SV);localStorage.setItem(SV,json);if(localStorage.getItem(SV)!==json)throw new Error('verify')}
catch(e){try{if(prev===null)localStorage.removeItem(SV);else localStorage.setItem(SV,prev)}catch(_){}return{ok:false,msg:'เขียนเซฟไม่สำเร็จ คืนค่าเดิมให้แล้ว'}}
S=d;SAVE_LOCK=false;LOCKWHY='';LOCKKIND='';lastRaw=json;lastJson=json;saveFail=0;setStat(true);refreshGame();try{window.CloudSave&&CloudSave.notify()}catch(_){}return{ok:true}}
function refreshGame(){['mh','ms','mi','md'].forEach(i=>$(i).classList.remove('on'));hud();startWave();tut();warnBar()}
// ใช้ตอนซิงค์คลาวด์: เขียนสถานะลง phero4 และเปลี่ยนเกมโดยไม่สำรอง/ไม่ล็อก (ผู้เรียกสำรองเองเมื่อจำเป็น)
const hasProgress=d=>!!(d&&d.own&&Object.keys(d.own).length);
function setWorking(d){const json=JSON.stringify(d);localStorage.setItem(SV,json);if(localStorage.getItem(SV)!==json)throw new Error('verify');
S=d;SAVE_LOCK=false;LOCKWHY='';LOCKKIND='';lastRaw=json;lastJson=json;saveFail=0;refreshGame()}
function hud(){$('bh').style.display=Object.keys(S.own).length?'':'none';$('gem').textContent=S.gems;$('gem2').textContent=S.gems;$('wv').textContent=S.wave;$('best').textContent=S.best;$('bw').textContent=S.wave%5==0?'BOSS WAVE!':''}
// ---------- battle ----------
const cv=$('cv'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
let BF=[],PT=[],DQ=[],SH=0,FL=0,U=[],FX=[],TX=[],spd=1,pause=false,T=0,lock=0;
const PX=[330,255,180,105],PY=[392,364,414,380];
function mkEnemy(c,boss,w){const bs=RB[c.role],hp=bs[0]*.85*Math.pow(1.13,w-1)*(boss?8:1),at=bs[1]*.75*Math.pow(1.1,w-1)*(boss?1.6:1);
return{d:c,side:1,hp,mh:hp,atk:at,spd:bs[2]*(boss?.7:.85),cd:Math.random(),n:0,boss,sc:boss?8:4,fade:1,ox:0}}
function startWave(){FX=[];TX=[];BF=[];PT=[];DQ=[];U=[];if(!S.team.some(x=>x!=null)){hud();draw_team();return}
S.team.forEach((id,i)=>{if(id==null)return;const c=CH[id],s=stat(c,S.own[id]);U.push({d:c,side:0,hp:s.hp,mh:s.hp,atk:s.atk,spd:s.spd,cd:Math.random(),n:0,sc:4,fade:1,ox:0,slot:i,tid:id})});
const b=S.wave%5==0,w=S.wave,pl=CH.slice().sort(()=>Math.random()-.5);
if(b){const bc=pl.find(c=>c.r=='SSR'||c.r=='SSRP')||pl[0],rest=pl.filter(c=>c!=bc),bo=mkEnemy(bc,1,w);bo.slot=0;U.push(bo);for(let i=0;i<2;i++){const e=mkEnemy(rest[i],0,w);e.slot=i+2;U.push(e)}}
else for(let i=0;i<Math.min(4,w);i++){const e=mkEnemy(pl[i],0,w);e.slot=i;U.push(e)}
U.forEach(u=>{if(u.side==0){u.x=PX[u.slot];u.y=PY[u.slot]}else{u.x=800-PX[u.slot]-(u.boss?-40:0);u.y=u.boss?398:PY[u.slot]}});
hud();draw_team();lock=0}
function say(x,y,t,col){TX.push({x,y,t,s:t,col,a:1})}
function hit(u,t,m){if(t.hp<=0)return;const d=Math.max(1,Math.round(u.atk*m*(.9+Math.random()*.2)));t.hp-=d;t.fl=.15;say(t.x,t.y-t.sc*18-10,d,t.side?'#fff':'#f66');
if(u.d.role=='a'||u.d.role=='m')FX.push({a:u.x,b:u.y-35,c:t.x,d:t.y-35,t:.2,col:u.d.wc});
if(t.hp<=0){t.hp=0;if(t.side){const r=t.boss?30:2;S.gems+=r;hud();save()}}}
const SN={0:'ทรงกลมพลังฟ้า',1:'สายฟ้าราตรี',8:'หมัดสปริงยืดไกล',9:'หมัดเพลิงพุ่ง',10:'ไม้เท้าสุภาพบุรุษ',11:'พายุฟ้าผ่า',12:'คมดาบคู่',13:'รอยฟันสีเลือด',2:'ฝนกลีบบุปผา',3:'พลังเซียนสุริยัน',4:'คำรามอสุรา',5:'แรงผลักแห่งเงา',6:'ภาพลวงสีชาด',7:'ฟ้าผ่าฤๅษี'};
const after=(d,f)=>DQ.push({t:d,f});
function heal(u,f,m){const v=Math.round(u.atk*m);f.hp=Math.min(f.mh,f.hp+v);say(f.x,f.y-90,'+'+v,'#6f6')}
function sparks(x,y,col,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=120*(.3+Math.random());PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,t:.6+Math.random()*.4,col,s:3+Math.floor(Math.random()*3)})}}
function ring(x,y,col,d=0){after(d,()=>{BF.push({k:'ring',x,y,t:.4,T:.4,col});sparks(x,y,col,14)})}
function bolt(f){const pts=[],ty=f.y-35;for(let i=0;i<=8;i++)pts.push([f.x+(i==8?0:(Math.random()-.5)*40),-10+(ty+10)*i/8]);return{k:'bolt',pts,t:.3,T:.3}}
function skill(u,foes,fr){const id=u.d.id,r=u.d.role,t=foes[0],ty=f=>f.y-35;u.skT=.7;SH=.3;
say(u.x,u.y-120,SN[id]||'สกิล!','#fd5');
if(id===0||id===3){u.ox=30;after(.1,()=>BF.push({k:'orb',x:u.x+(u.side?-40:40),y:u.y-30,tx:t.x,ty:ty(t),t:.4,T:.4,col:'#4cf'}));
after(.5,()=>{foes.forEach((f,i)=>{if(f.hp>0){hit(u,f,i?1:(id==3?4.5:3.2));ring(f.x,ty(f),'#8ef')}});FL=.5;SH=.4})}
else if(id===1){foes.forEach((f,i)=>after(.15+i*.12,()=>{if(f.hp<=0)return;BF.push(bolt(f));hit(u,f,1.5);sparks(f.x,ty(f),'#ff6',12);FL=.4;SH=.3}))}
else if(id===2){fr.forEach(f=>{heal(u,f,1.3);for(let i=0;i<10;i++)PT.push({x:f.x+(Math.random()-.5)*60,y:f.y-80+Math.random()*60,vx:(Math.random()-.5)*40,vy:20+Math.random()*30,t:1.2,col:i%2?'#ffb0d0':'#ff7aa8',s:4});ring(f.x,f.y-30,'#ff9ac0')});
after(.3,()=>{if(t.hp>0){hit(u,t,2);ring(t.x,ty(t),'#ff9ac0')}})}
else if(r=='m'){foes.forEach((f,i)=>after(.2+i*.08,()=>{hit(u,f,.8);ring(f.x,ty(f),u.d.wc)}))}
else if(r=='a'){foes.slice(0,3).forEach((f,i)=>after(i*.1,()=>{FX.push({a:u.x,b:u.y-35,c:f.x,d:ty(f),t:.3,col:'#fff',w:5});hit(u,f,1.2);sparks(f.x,ty(f),'#fff',8)}))}
else if(r=='h'){fr.forEach(f=>heal(u,f,1));hit(u,t,1)}
else{const f=r=='s'?foes.reduce((a,b)=>a.hp<b.hp?a:b):t;u.ox=(u.side?-1:1)*60;after(.15,()=>{if(f.hp>0){BF.push({k:'slash',x:f.x,y:ty(f),t:.35,T:.35,col:'#fff'});hit(u,f,r=='s'?2.4:2.2);sparks(f.x,ty(f),'#ffd',12);SH=.3}})}}
function act(u){const foes=U.filter(x=>x.side!=u.side&&x.hp>0),fr=U.filter(x=>x.side==u.side&&x.hp>0);if(!foes.length)return;
u.n++;const r=u.d.role,t=foes[0];
if((u.sg||0)>=8){u.sg=0;skill(u,foes,fr);return}
u.sg=(u.sg||0)+1;u.atkT=.35;u.ox=(u.side?-1:1)*(r=='w'||r=='s'?35:10);
if(r=='h'){if(u.n%2==0)heal(u,fr.reduce((a,b)=>a.hp/a.mh<b.hp/b.mh?a:b),1.6);else hit(u,t,.8)}
else if(r=='s')hit(u,foes[foes.length-1],1);
else hit(u,t,1)}
function tick(dt){T+=dt;if(!U.length)return;
U.forEach(u=>{if(u.hp<=0){u.fade-=dt*2;return}u.cd+=dt*u.spd;if(u.cd>=1.4){u.cd=0;act(u)}u.ox*=Math.pow(.003,dt);u.atkT-=dt;u.skT-=dt;if(u.fl>0)u.fl-=dt});
FX.forEach(f=>f.t-=dt);FX=FX.filter(f=>f.t>0);BF.forEach(b=>b.t-=dt);BF=BF.filter(b=>b.t>0);PT.forEach(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=60*dt});PT=PT.filter(p=>p.t>0);DQ.forEach(q=>q.t-=dt);const dn=DQ.filter(q=>q.t<=0);DQ=DQ.filter(q=>q.t>0);dn.forEach(q=>q.f());SH=Math.max(0,SH-dt);FL=Math.max(0,FL-dt*2);TX.forEach(t=>{t.y-=20*dt;t.a-=dt*1.1});TX=TX.filter(t=>t.a>0);
if(lock)return;
const pa=U.some(u=>u.side==0&&u.hp>0),ea=U.some(u=>u.side==1&&u.hp>0);
if(!ea){lock=1;const r=30+S.wave*6+(S.wave%5==0?50:0);S.gems+=r;toast('ผ่านด่าน '+S.wave+'!<br>💎 +'+r);S.wave++;S.best=Math.max(S.best,S.wave);save();hud();setTimeout(startWave,1300)}
else if(!pa){lock=1;S.wave=1;toast('แพ้แล้ว! กลับไปเริ่มเวฟ 1 ใหม่<br>สุ่มตัวใหม่มาเสริมทีมได้');save();hud();setTimeout(startWave,1800)}}
function toast(h){const t=$('toast');t.innerHTML=h;t.style.display='block';setTimeout(()=>t.style.display='none',1200)}
// ---------- draw ----------
function render(){g.clearRect(0,0,800,400);g.save();if(SH>0)g.translate((Math.random()-.5)*SH*20,(Math.random()-.5)*SH*20);
g.drawImage(BG,0,0,800,400);
for(let i=0;i<4;i++){g.fillStyle='rgba(255,160,64,'+(.1+.05*Math.sin(T*7+i*2))+')';g.beginPath();g.arc([80,300,500,740][i],208,46,0,7);g.fill()}
for(let i=0;i<28;i++){const ex=(i*127+T*(8+i%5*4))%800,ey=420-((T*(22+i%4*9)+i*61)%440);g.globalAlpha=.4+.4*Math.sin(T*3+i);g.fillStyle=i%3?'#ffb05a':'#ffe08a';g.fillRect(ex|0,ey|0,3,3)}g.globalAlpha=1;
U.slice().sort((a,b)=>a.y-b.y).forEach(u=>{if(u.fade<=0)return;const c=spr(u.d,u.sc),W=c.width,H=c.height,bob=Math.sin(T*5+u.x)*2;
g.save();g.globalAlpha=Math.max(0,Math.min(1,u.fade));g.translate(u.x+u.ox,u.y+bob);if(u.skT>0){const z=1+.1*Math.sin(Math.min(1,u.skT/.7)*3.14);g.scale(z,z)}g.scale(1,1+Math.sin(T*3+u.x)*.015);if(u.atkT>0)g.scale(1+.08*u.atkT/.35,1-.05*u.atkT/.35);
g.fillStyle='#0005';g.beginPath();g.ellipse(0,0,W*.3,5,0,0,7);g.fill();if(u.d.r=='SSRP'){g.fillStyle='rgba(255,210,80,'+(.18+.1*Math.sin(T*6))+')';g.beginPath();g.ellipse(0,-H*.4,W*.45,H*.55,0,0,7);g.fill()}if((u.sg||0)>=8){g.fillStyle='rgba(255,220,80,'+(.3+.2*Math.sin(T*12))+')';g.beginPath();g.ellipse(0,0,W*.42,9,0,0,7);g.fill()}
if(u.side)g.scale(-1,1);g.drawImage(c,-W/2,-H);
if(u.fl>0){g.globalCompositeOperation='lighter';g.globalAlpha=.7;g.drawImage(c,-W/2,-H)}g.restore();
if(u.hp>0){g.save();const bw=u.boss?90:44,y=u.y-H-10;g.fillStyle='#000a';g.fillRect(u.x-bw/2-1,y-1,bw+2,7);g.fillStyle=u.side?'#e33':'#4d4';g.fillRect(u.x-bw/2,y,bw*u.hp/u.mh,5);
const sg=u.sg||0,sw=bw/8;for(let i=0;i<8;i++){g.fillStyle=i<sg?(sg>=8&&Math.sin(T*14)>0?'#fff':'#fc3'):'#3a2a10';g.fillRect(u.x-bw/2+i*sw,y+6,sw-1,3)}
if(u.boss){g.fillStyle='#f55';g.font='10px "Press Start 2P"';g.textAlign='center';g.fillText('BOSS',u.x,y-6)}g.restore()}});
FX.forEach(f=>{g.strokeStyle=f.col;g.lineWidth=f.w||3;g.beginPath();g.moveTo(f.a,f.b);g.lineTo(f.c,f.d);g.stroke()});
U.forEach(u=>{if(u.atkT>0&&u.d.id===0){const k=u.atkT/.35,x=u.x+u.ox+(u.side?-52:52),y=u.y-22;g.save();g.shadowColor='#4cf';g.shadowBlur=14;g.fillStyle='#bff';g.beginPath();g.arc(x,y,6+(1-k)*8,0,7);g.fill();g.strokeStyle='#4cf';g.lineWidth=3;g.beginPath();g.arc(x,y,10+(1-k)*10,0,7);g.stroke();g.restore()}});
BF.forEach(b=>{const p=1-b.t/b.T;g.save();
if(b.k=='orb'){const q=Math.min(1,p),x=b.x+(b.tx-b.x)*q,y=b.y+(b.ty-b.y)*q;g.shadowColor=b.col;g.shadowBlur=20;g.fillStyle='#fff';g.beginPath();g.arc(x,y,9+q*5,0,7);g.fill();g.strokeStyle=b.col;g.lineWidth=4;g.beginPath();g.arc(x,y,15+q*6,0,7);g.stroke()}
else if(b.k=='ring'){g.globalAlpha=1-p;g.strokeStyle=b.col;g.lineWidth=5;g.shadowColor=b.col;g.shadowBlur=12;g.beginPath();g.arc(b.x,b.y,8+p*55,0,7);g.stroke()}
else if(b.k=='bolt'){g.globalAlpha=Math.min(1,b.t/b.T*2);g.shadowColor='#8cf';g.shadowBlur=18;[['#8cf',7],['#fff',3]].forEach(c=>{g.strokeStyle=c[0];g.lineWidth=c[1];g.beginPath();b.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()})}
else if(b.k=='slash'){g.globalAlpha=1-p;g.strokeStyle=b.col;g.lineWidth=6;g.shadowColor='#fff';g.shadowBlur=10;g.beginPath();g.arc(b.x-20,b.y+20,60,-1.2+p*.6,-.2+p*.6);g.stroke()}
g.restore()});
PT.forEach(p=>{g.globalAlpha=Math.min(1,p.t*2);g.fillStyle=p.col;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)});g.globalAlpha=1;
g.font='14px "Press Start 2P"';g.textAlign='center';TX.forEach(t=>{g.globalAlpha=Math.max(0,t.a);g.lineWidth=4;g.strokeStyle='#000';g.lineJoin='round';g.strokeText(t.t,t.x,t.y);g.fillStyle=t.col;g.fillText(t.t,t.x,t.y)});g.globalAlpha=1;g.drawImage(VG,0,0);if(!U.length){g.fillStyle='#fff';g.font='12px "Press Start 2P"';g.textAlign='center';g.fillText('ยังไม่มีตัวละคร - กดสุ่มก่อน!',400,200)}if(FL>0){g.fillStyle='rgba(255,255,255,'+FL*.6+')';g.fillRect(0,0,800,400)}g.restore()}
let last=0;function loop(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(!pause)tick(dt*spd);render();
U.forEach(u=>{if(u.side==0&&u.bar){u.bar.style.width=(100*u.hp/u.mh)+'%';u.ht.textContent='❤ '+Math.ceil(u.hp)+'/'+Math.round(u.mh);const k=u.sg||0;u.sgb.style.width=(100*k/8)+'%';u.sgb.style.background=k>=8?'#fff':'#fc3';u.sgt.textContent=k>=8?'สกิลพร้อม!':'สกิล '+k+'/8'}});requestAnimationFrame(loop)}
function draw_team(){const t=$('team');t.innerHTML='';U.filter(u=>u.side==0).sort((a,b)=>a.slot-b.slot).forEach(u=>{const d=document.createElement('div');d.className='card';d.style.borderColor=RC[u.d.r];
d.innerHTML='<img src="'+img(u.d)+'"><br><b>'+u.d.n+'</b> <span style="color:#fc3">'+'★'.repeat(S.own[u.tid])+'</span><div class="hp"><i></i></div><div class="ht">0</div><div>⚔ ดาเมจ '+u.atk+'</div><div>⚡ ความไว '+(u.spd/1.4).toFixed(2)+'/วิ</div><div class="sgl"><i></i></div><div class="sgt"></div>';
u.bar=d.querySelector('.hp i');u.ht=d.querySelector('.ht');u.sgb=d.querySelector('.sgl i');u.sgt=d.querySelector('.sgt');t.appendChild(d)})}
// ---------- heroes ----------
function heroes(){const sl=$('slots');sl.innerHTML='';for(let i=0;i<4;i++){const id=S.team[i],d=document.createElement('div');d.className='t '+(id!=null?CH[id].r:'');d.style.width='70px';d.style.minHeight='70px';d.innerHTML=id!=null?'<img src="'+img(CH[id],2)+'">':'ว่าง';sl.appendChild(d)}
const h=$('hg');h.innerHTML='';CH.filter(c=>S.own[c.id]).sort((a,b)=>RO[a.r]-RO[b.r]).forEach(c=>{const o=S.own[c.id],s=stat(c,o||1),d=document.createElement('div');d.className='t '+c.r+(o?'':' off')+(S.team.includes(c.id)?' in':'');
d.innerHTML='<img src="'+img(c,3)+'"><br>'+(o?c.n:'???')+'<br><span style="color:'+RC[c.r]+'">'+rn(c.r)+'</span> '+RN[c.role]+'<br><span style="color:#fc3">'+(o?'★'.repeat(o):'')+'</span><br>เลือด '+s.hp+'<br>ดาเมจ '+s.atk+'<br>ความไว '+(s.spd/1.4).toFixed(2)+'/วิ';
d.onclick=()=>{if(!o)return;const i=S.team.indexOf(c.id);if(i>=0){if(S.team.filter(x=>x!=null).length>1)S.team[i]=null}else{const e=S.team.indexOf(null);if(e>=0)S.team[e]=c.id;else{toast('ทีมเต็มแล้ว<br>กดตัวในทีมเพื่อนำออกก่อน');return}}if(S.tut==1)S.tut=2;save();heroes();tut()};if(o){const i=document.createElement('span');i.className='tag';i.style.cssText='left:2px;right:auto;background:#37c;padding:3px 5px;font-size:10px';i.textContent='ℹ';i.onclick=e=>{e.stopPropagation();detail(c.id)};d.appendChild(i)}h.appendChild(d)});}
// ---------- gacha ----------
function roll(){S.pity++;let r=Math.random()*100,rar=r<1.5?'SSRP':r<10?'SSR':r<40?'SR':'R';if(S.pity>=60)rar='SSRP';if(rar=='SSRP')S.pity=0;const p=CH.filter(c=>c.r==rar);return p[Math.floor(Math.random()*p.length)]}
const pityTxt=()=>'SSR+ 1.5% · SSR 8.5% · SR 30% · R 60%<br>การันตี SSR+ ใน '+(60-S.pity)+' ครั้ง<br>ได้ซ้ำ = เพิ่มดาว (สูงสุด 5★)';
function showcase(){const h=$('show');h.innerHTML='';['SSRP','SSR','SR','R'].forEach(r=>{const c=CH.find(x=>x.r==r);if(!c)return;const d=document.createElement('div');d.className='t '+r;d.innerHTML='<span class="tag" style="background:'+RC[r]+';color:#000">'+rn(r)+'</span><img src="'+img(c,3)+'"><br>'+c.n;d.onclick=()=>detail(c.id);h.appendChild(d)})}
const RD={w:'โจมตีศัตรูหน้าสุด',a:'ยิงศัตรูหน้าสุด',m:'โจมตีศัตรูหน้าสุดด้วยเวท',h:'สลับกัน: โจมตีเบา (0.8 เท่า) / รักษาเพื่อนที่เลือดน้อยสุด (1.6 เท่า)',s:'ลอบโจมตีศัตรูแถวหลังสุด'};
const SK={w:'ฟาดหนักใส่ศัตรูหน้าสุด 2.2 เท่า',a:'ยิงใส่ศัตรู 3 ตัวแรก ตัวละ 1.2 เท่า',m:'ระเบิดเวทใส่ศัตรูทุกตัว ตัวละ 0.8 เท่า',h:'ฟื้นเลือดทั้งทีมเท่าดาเมจ และโจมตีศัตรูหน้าสุด',s:'พุ่งสังหารศัตรูที่เลือดน้อยสุด 2.4 เท่า'};
const SD={0:'ปล่อยลูกพลังงานฟ้าใส่ศัตรูหน้าสุด 3.2 เท่า ศัตรูที่เหลือโดนแรงระเบิด 1 เท่า',1:'เรียกสายฟ้าฟาดศัตรูทุกตัว ตัวละ 1.5 เท่า',2:'ฟื้นเลือดทั้งทีม 1.3 เท่าของดาเมจ และโจมตีศัตรูหน้าสุด 2 เท่า',3:'ลูกพลังเซียนสุริยัน ใส่ศัตรูหน้าสุด 4.5 เท่า ศัตรูที่เหลือโดน 1 เท่า'};
function tog(id){const i=S.team.indexOf(id);if(i>=0){if(S.team.filter(x=>x!=null).length>1)S.team[i]=null;else{toast('ต้องมีในทีมอย่างน้อย 1 ตัว');return}}else{const e=S.team.indexOf(null);if(e>=0)S.team[e]=id;else{toast('ทีมเต็มแล้ว<br>ถอดตัวอื่นออกก่อน');return}}if(S.tut==1)S.tut=2;save();heroes();detail(id);tut()}
function detail(id){const c=CH[id],o=S.own[id]||0,s=stat(c,o||1);
$('mdp').innerHTML='<div style="text-align:center"><img src="'+spr(c,8).toDataURL()+'" style="width:160px;image-rendering:pixelated"></div><div style="text-align:center;line-height:2"><b>'+c.n+'</b><br><span style="color:'+RC[c.r]+'">'+rn(c.r)+'</span> · '+RN[c.role]+' · <span style="color:#fc3">'+(o?'★'.repeat(o):'ยังไม่มี')+'</span></div><div class="inf">เลือด '+s.hp+'<br>ดาเมจ '+s.atk+'<br>ความไว '+(s.spd/1.4).toFixed(2)+'/วิ</div><div class="inf"><b>โจมตีปกติ</b><br>'+RD[c.role]+'</div><div class="inf"><b>สกิล: '+(SN[id]||'สกิล')+'</b><br>'+(SD[id]||SK[c.role])+'<br><small>ปล่อยเมื่อโจมตีครบ 8 ครั้ง</small></div>'+(o?'<button class="btn g" onclick="tog('+id+')">'+(S.team.includes(id)?'ถอดออกจากทีม':'ใส่เข้าทีม')+'</button> ':'')+'<button class="btn" onclick="$(\'md\').classList.remove(\'on\')">ปิด</button>';
$('md').classList.add('on')}
function idx(){const h=$('ig'),o={SSRP:0,SSR:1,SR:2,R:3};h.innerHTML='';CH.slice().sort((a,b)=>o[a.r]-o[b.r]).forEach(c=>{const d=document.createElement('div');d.className='t '+c.r;d.innerHTML='<span class="tag" style="background:'+RC[c.r]+';color:#000">'+rn(c.r)+'</span><img src="'+img(c,3)+'"><br>'+c.n+'<br>'+RN[c.role]+(S.own[c.id]?'<br><span style="color:#6f6">✓ มีแล้ว</span>':'');d.onclick=()=>detail(c.id);h.appendChild(d)});$('mi').classList.add('on')}
function roll_old(){S.pity++;let r=Math.random()*100,rar=r<2?'SSR':r<12?'SR':r<40?'R':'N';if(S.pity>=40){rar='SSR'}if(rar=='SSR')S.pity=0;return CH[Math.floor(Math.random()*CH.length)]}
function pull(n){const cost=n==10?900:100;if(S.gems<cost){toast('💎 ไม่พอ! ไปผ่านด่านหาเพชรเพิ่ม');return}S.gems-=cost;const res=[];
for(let i=0;i<n;i++){let c=roll();if(n==10&&i==9&&!res.some(x=>x.r!='R')&&c.r=='R'){const p=CH.filter(x=>x.r=='SR');c=p[Math.floor(Math.random()*p.length)]}res.push(c)}
const box=$('rs');box.innerHTML='';res.forEach(c=>{const o=S.own[c.id]||0;let tag='NEW';if(o){if(o<5){S.own[c.id]=o+1;tag='★UP'}else{S.gems+=20;tag='+20💎'}}else S.own[c.id]=1;
const d=document.createElement('div');d.className='t '+c.r;d.innerHTML='<span class="tag">'+tag+'</span><img src="'+img(c,3)+'"><br>'+c.n+'<br><span style="color:'+RC[c.r]+'">'+rn(c.r)+'</span> '+RN[c.role];box.appendChild(d)});
$('pity').innerHTML=pityTxt();if(!S.tut)S.tut=1;save();hud();tut()}
// ---------- events ----------
$('pa').onclick=()=>{pause=!pause;$('pa').textContent=pause?'เล่นต่อ':'หยุด'};
$('sp').onclick=()=>{spd=spd==1?2:spd==2?4:1;$('sp').textContent='เร็ว '+spd+'x'};
$('bh').onclick=()=>{sig=JSON.stringify(S.team);heroes();$('mh').classList.add('on');tut()};
$('bs').onclick=()=>{$('pity').innerHTML=pityTxt();$('rs').innerHTML='';hud();showcase();$('ms').classList.add('on');tut()};
$('br').onclick=()=>{if(confirm('ลบเซฟและเริ่มใหม่?')){backupNow('ก่อนรีเซ็ต');S=fresh();SAVE_LOCK=false;LOCKWHY='';LOCKKIND='';ALLOW_EMPTY=true;save();ALLOW_EMPTY=false;startWave();tut();warnBar()}};
$('bout').onclick=()=>{try{if(ACTIVE)commit()}catch(e){}location.reload()}; // กลับหน้า Title (เซฟถูกบันทึกก่อนเสมอ)
function recoverySource(){let c=null;const a=sp(localStorage.getItem(SV+'_autobak'));
  if(a&&a.d){const r=normalize(a.d,true);if(!r.err&&hasProgress(r.data))c={d:r.data,t:a.t,from:'สำเนาตอนปิดหน้าเว็บ'}}
  if(!c){const b=getBk()[0];if(b){const r=dec(b.code);if(!r.err)c={d:r.data,t:b.t,from:'สำรองอัตโนมัติ'}}}return c}
function recoverNow(){const c=recoverySource();if(!c)return false;setWorking(c.d);return true}
function freshAfterCorrupt(){setWorking(fresh());return true}
// ===== Save Manager: UI =====
const sum=d=>'💎 '+d.gems+' · เวฟ '+d.wave+' (สูงสุด '+d.best+') · ตัวละคร '+Object.keys(d.own).length+' ตัว<br>ทีม: '+(d.team.map(i=>i!=null&&CH[i]?CH[i].n:null).filter(Boolean).join(', ')||'ยังไม่มี');
const tm=iso=>{const d=new Date(iso);return isNaN(d)?'-':d.toLocaleString('th-TH')};
function st(m,t){const e=$('svst');e.className='svst '+(t||'');e.textContent=new Date().toLocaleTimeString('th-TH')+' · '+m}
function warnBar(){const w=$('svwarn'),m=SAVE_LOCK?LOCKWHY:saveFail?'⚠️ บันทึกอัตโนมัติไม่สำเร็จ (พื้นที่เก็บข้อมูลเต็มหรือถูกบล็อก) ความคืบหน้าล่าสุดอาจยังไม่ถูกเก็บ เปิด 🧰 สำรองข้อมูล แล้วคัดลอกรหัสเซฟเก็บไว้ก่อน':'';w.style.display=m?'block':'none';w.textContent=m;
const e=$('asv');if(e&&SAVE_LOCK){e.className='asv err';e.textContent='⏸️ หยุดบันทึกอัตโนมัติชั่วคราวเพื่อป้องกันข้อมูลหาย'}}
function svInfo(){const b=getBk();$('svbk').textContent=b.length?'มีสำรองอัตโนมัติ '+b.length+' ชุด · ล่าสุด: '+tm(b[0].t)+' ('+b[0].why+')':'ยังไม่มีสำรองอัตโนมัติ (ระบบจะสำรองให้ก่อนนำเข้า กู้คืน หรือรีเซ็ตทุกครั้ง)';
$('svnow').innerHTML=(SAVE_LOCK&&LOCKKIND=='corrupt')?'<span style="color:#f99">ยังไม่มีเซฟที่ใช้งานได้ (ถูกล็อกเพื่อความปลอดภัย)</span>':sum(S)+'<br><small>บันทึกอัตโนมัติล่าสุด: '+(lastSavedAt?lastSavedAt.toLocaleTimeString('th-TH'):'ยังไม่มีการเปลี่ยนแปลงในรอบนี้')+'</small>';$('svnew').style.display=(SAVE_LOCK&&LOCKKIND=='corrupt')?'block':'none'}
function conf(html,okLabel,fn){$('mcp').innerHTML='<b>⚠️ ยืนยัน</b>'+html+'<button class="btn y big" id="mcok">'+okLabel+'</button><button class="btn big" id="mcno">ยกเลิก</button>';
$('mc').classList.add('on');$('mcno').onclick=()=>{$('mc').classList.remove('on');st('ยกเลิกแล้ว เซฟเดิมไม่เปลี่ยน','warn')};
$('mcok').onclick=()=>{$('mc').classList.remove('on');fn()}}
function ask(res,src,why){conf('<div class="inf">เซฟปัจจุบัน:<br>'+((SAVE_LOCK&&LOCKKIND=='corrupt')?'ไม่มี (ถูกล็อก)':sum(S))+'</div><div class="inf">ข้อมูลที่จะนำเข้า ('+src+'):<br>'+sum(res.data)+'</div>'+(res.warns.length?'<div class="inf" style="color:#fd5">หมายเหตุ:<br>'+res.warns.join('<br>')+'</div>':'')+((window.CloudSave&&CloudSave.active)?'<div class="inf" style="color:#fd5">ข้อมูลนี้จะถูกบันทึกทับเซฟบนคลาวด์ของบัญชีนี้ด้วย</div>':'')+'<div style="line-height:1.8;font-size:10px">เซฟปัจจุบันจะถูกสำรองอัตโนมัติก่อนเขียนทับ กู้คืนได้จากหัวข้อ "สำรองอัตโนมัติ"</div>','ยืนยัน เขียนทับเซฟ',()=>{
const r=applySave(res.data,why);if(r.ok){st('✅ นำเข้าสำเร็จ ('+src+') เซฟเดิมถูกสำรองไว้แล้ว','ok');toast('นำเข้าเซฟสำเร็จ');svInfo()}else st('❌ '+r.msg,'err')})}
function svExport(){const code=enc(S),t=dec(code);
if(t.err||canon(t.data)!==canon(S)){st('❌ สร้างรหัสไม่สำเร็จ (ตรวจสอบย้อนกลับไม่ผ่าน) เซฟไม่ถูกแก้ไข','err');return}
$('svco').value=code;st('✅ สร้างรหัสเซฟแล้ว ('+code.length+' ตัวอักษร) กด "คัดลอกรหัส" แล้วเก็บไว้ที่ปลอดภัย','ok')}
async function svCopy(){const a=$('svco'),t=a.value;if(!t){st('ยังไม่มีรหัส กด "สร้างรหัสเซฟ" ก่อน','warn');return}
try{await navigator.clipboard.writeText(t);st('✅ คัดลอกรหัสแล้ว','ok')}catch(e){a.removeAttribute('readonly');a.focus();a.select();a.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.setAttribute('readonly','');st(ok?'✅ คัดลอกรหัสแล้ว':'คัดลอกอัตโนมัติไม่ได้ ช่องรหัสถูกเลือกไว้แล้ว กดค้างแล้วเลือก "คัดลอก" เอง',ok?'ok':'warn')}}
function svImport(){const r=dec($('svin').value);if(r.err){st('❌ '+r.err+' (เซฟเดิมไม่เปลี่ยน)','err');return}ask(r,'จากรหัสเซฟ','ก่อนนำเข้ารหัสเซฟ')}
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+'-'+p(d.getMinutes())};
function svDown(){if(SAVE_LOCK&&LOCKKIND=='corrupt'){st('ยังไม่มีเซฟที่ใช้งานได้ให้ดาวน์โหลด','warn');return}
const name='PixelHeroes_Backup_'+stamp()+'.json',body={app:'PixelHeroes',key:'phero4',version:1,exportedAt:new Date().toISOString(),checksum:fnv(canon(S)),data:S};
const u=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},1500);
st('✅ สร้างไฟล์ '+name+' แล้ว ถ้าไม่เห็นไฟล์ ให้ตรวจโฟลเดอร์ดาวน์โหลด','ok')}
function svFile(f){if(!f)return;if(f.size>1048576){st('❌ ไฟล์ใหญ่เกินไป (เกิน 1 MB) ไม่ใช่ไฟล์สำรองของเกม','err');return}
const rd=new FileReader();rd.onerror=()=>st('❌ อ่านไฟล์ไม่ได้ (เซฟเดิมไม่เปลี่ยน)','err');
rd.onload=()=>{const r=parseFile(String(rd.result));if(r.err){st('❌ '+r.err+' (เซฟเดิมไม่เปลี่ยน)','err');return}ask(r,'จากไฟล์ '+f.name,'ก่อนกู้คืนจากไฟล์')};rd.readAsText(f)}
function tryAuto(){if(!(SAVE_LOCK&&LOCKKIND=='corrupt'))return false;const a=sp(localStorage.getItem(SV+'_autobak'));if(!a||!a.d)return false;const r=normalize(a.d,true);if(r.err||!Object.keys(r.data.own).length)return false;ask(r,'จากสำเนาตอนปิดหน้าเว็บ '+tm(a.t),'ก่อนกู้คืนจากสำเนาตอนปิดหน้าเว็บ');return true}
function svRestore(){const b=getBk()[0];if(tryAuto())return;if(!b){st('ยังไม่มีสำรองอัตโนมัติ','warn');return}const r=dec(b.code);if(r.err){st('❌ สำรองชุดนี้อ่านไม่ได้: '+r.err+' (เซฟเดิมไม่เปลี่ยน)','err');return}ask(r,'จากสำรองอัตโนมัติ '+tm(b.t),'ก่อนกู้คืนจากสำรองอัตโนมัติ')}
function svNew(){conf('<div class="inf">เซฟเดิมอ่านไม่ได้ สำเนาถูกเก็บไว้ในเครื่องแล้ว ต้องการเริ่มเซฟใหม่ (เพชร 200 ไม่มีตัวละคร) หรือไม่?<br>ถ้ามีรหัสเซฟหรือไฟล์สำรอง ให้ยกเลิกแล้วกู้คืนแทน</div>','เริ่มเซฟใหม่',()=>{SAVE_LOCK=false;LOCKWHY='';LOCKKIND='';S=fresh();ALLOW_EMPTY=true;save();ALLOW_EMPTY=false;refreshGame();st('เริ่มเซฟใหม่แล้ว','ok');svInfo()})}
$('bv').onclick=()=>{svInfo();if(LOADMSG)st(LOADMSG,SAVE_LOCK?'err':'warn');else if(!$('svst').textContent)st('พร้อมใช้งาน เลือกวิธีสำรองหรือกู้คืนด้านล่าง','');$('mv').classList.add('on')};
$('svcl').onclick=()=>$('mv').classList.remove('on');
$('svex').onclick=svExport;$('svcp').onclick=svCopy;$('svim').onclick=svImport;$('svdl').onclick=svDown;$('svrb').onclick=svRestore;$('svnew').onclick=svNew;
$('svfile').onchange=e=>{svFile(e.target.files[0]);e.target.value=''};
warnBar();
function tut(){const t=$('tut'),k=S.tut||0;document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));
const ms=$('ms').classList.contains('on'),mh=$('mh').classList.contains('on');let m='',el=null;
if(k==0){if(ms)m='กดปุ่ม "สุ่ม 1 ครั้ง" เพื่อสุ่มตัวละคร';else{m='👆 ยินดีต้อนรับ! กดปุ่ม "สุ่มตัวละคร" เพื่อหาตัวแรก (แจกเพชร 200 ให้แล้ว)';el=$('bs')}}
else if(k==1){if(ms)m='ได้ตัวแล้ว! กด "ปิด" ด้านล่าง แล้วเปิด "กระเป๋า"';else if(!mh){m='👆 กดปุ่ม "กระเป๋า" เพื่อใส่ตัวละครเข้าทีม';el=$('bh')}else m='แตะที่ตัวละครของคุณเพื่อใส่เข้าทีม'}
else if(k==2&&mh)m='ใส่ทีมสำเร็จ! กด "ปิด" เพื่อเริ่มต่อสู้ ผ่านด่านได้เพชรมาสุ่มเพิ่ม';
t.style.display=m?'block':'none';t.textContent=m;if(el)el.classList.add('pulse')}
function startGame(){if(ACTIVE)return;ACTIVE=true;startWave();tut();requestAnimationFrame(loop)}
