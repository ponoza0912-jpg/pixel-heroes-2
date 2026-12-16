/* PIXEL HEROES - Game + Battle + Gacha + Character + Local Save Manager (ต้นฉบับเดิม แก้เฉพาะจุดเชื่อมบัญชี/คลาวด์) */

const $=id=>document.getElementById(id),cl=id=>{$(id).classList.remove('on');if(id=='mh'){if(S.tut==2){S.tut=3;save()}if(JSON.stringify(S.team)!=sig)startWave();else draw_team()}else draw_team();tut()};let sig='';

// ---------- state ----------
let S,SAVE_LOCK=false,LOADMSG='';const SV=window.PH_SAVE_KEY||'phero5'; // เซฟในเครื่องแยกตามผู้เล่น (phero4_u_<uid>) · เซฟเดิม 'phero4' ไม่ถูกแตะ
let LOCKWHY='',LOCKKIND='',lastRaw=null,lastJson=null,lastSavedAt=null,saveFail=0,ALLOW_EMPTY=false;
let ACTIVE=false; // เกมเริ่มทำงาน/บันทึกได้หลังเข้าสู่ระบบและโหลดเซฟแล้วเท่านั้น (startGame)
function fresh(){const e=()=>[null,null,null,null];return{v:SCHEMA,gems:START_GEMS,best:1,wave:1,own:{},team:e(),teams:{"1":e(),"2":e(),"3":e()},activeTeam:1,pity:0,tut:0,shards:{},lv:{},xp:{}}}
const lvOf=id=>Math.max(1,Math.min(LV_CAP,(S.lv&&S.lv[id])||1));
/* ให้ XP ตัวละคร คืนจำนวนเลเวลที่เพิ่ม */
function addXP(id,n){S.lv=S.lv||{};S.xp=S.xp||{};let L=lvOf(id),x=(S.xp[id]||0)+n,up=0;while(L<LV_CAP&&x>=xpNeed(L)){x-=xpNeed(L);L++;up++}if(L>=LV_CAP)x=0;S.lv[id]=L;S.xp[id]=x;return up}
const starsOf=id=>Math.max(0,Math.min(MAX_STAR,(S.own[id]||1)-1));
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(MAX_STAR-n);
/* ใช้เศษอัพดาว: คืนค่า true ถ้าสำเร็จ */
function starUp(id){const s=starsOf(id),cost=STAR_COST[s];if(!(id in S.own)||s>=MAX_STAR||(S.shards[id]||0)<cost)return false;S.shards[id]-=cost;S.own[id]=s+2;commit();hud();return true}
// ===== Save Manager: core (encode / validate / migrate) =====
const canon=o=>Array.isArray(o)?'['+o.map(canon).join(',')+']':o&&typeof o=='object'?'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}':JSON.stringify(o);
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const b64=s=>{const b=new TextEncoder().encode(s);let t='';b.forEach(x=>t+=String.fromCharCode(x));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=t=>{t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const r=atob(t),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(u)};
const enc=d=>{const p=b64(canon({k:'phero5',v:SCHEMA,d}));return 'PH1.'+p+'.'+fnv(p)};
// strict=true: นำเข้าจากภายนอก (ข้อมูลไม่ครบ/ผิดต้องปฏิเสธ), strict=false: อ่านเซฟเก่าในเครื่อง (ซ่อม/ย้ายข้อมูลให้มากที่สุด)
/* ชื่อในเกม: 2–12 ตัวอักษร ตัดอักขระควบคุม/สัญลักษณ์ HTML ออก */
const RENAME_COST=5000;
function cleanName(s){return String(s==null?'':s).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f<>"'`\\]/g,'').replace(/\s+/g,' ').trim()}
function nameOk(s){const n=Array.from(s).length;return n>=2&&n<=12}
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
if(!/^\d{1,4}$/.test(k)||!CH[+k]){w.push('ข้ามตัวละครที่ไม่มีในเกม (id '+k+')');continue}
if(typeof v!='number'||!isFinite(v)||Math.floor(v)!==v||v<1||v>MAX_STAR+1){if(strict)bad('ดาวของตัวละคร '+k);own[k]=Math.min(MAX_STAR+1,Math.max(1,Math.floor(Number(v))||1));w.push('ปรับดาวตัวละคร id '+k);continue}
own[k]=v}}
let team=o.team===undefined?D.team:o.team;if(!Array.isArray(team)){if(strict)bad('team');w.push('ข้อมูลทีมเสีย');fixed.push('team');team=D.team}
if(team.length>4){if(strict)bad('team');w.push('ทีมยาวเกิน 4 ช่อง ตัดส่วนเกิน');team=team.slice(0,4)}
team=team.concat([null,null,null,null]).slice(0,4);const seen={};
team=team.map(id=>{if(id===null||id===undefined)return null;
if(typeof id!='number'||Math.floor(id)!==id||id<0){if(strict)bad('team');w.push('ช่องทีมผิดปกติ ถูกล้างช่องนั้น');return null}
if(!(id in own)){w.push('ทีมมีตัวละครที่ไม่ได้เป็นเจ้าของ ถูกล้างช่องนั้น');return null}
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
r.v=SCHEMA;r.own=own;r.team=team;{const sh={},src=(o.shards&&typeof o.shards=='object'&&!Array.isArray(o.shards))?o.shards:{};for(const k of Object.keys(src)){const v=src[k];if(CH[+k]&&/^\d{1,4}$/.test(k)&&typeof v=='number'&&isFinite(v)&&v>0)sh[k]=Math.min(1e6,Math.floor(v))}r.shards=sh}
{const mp=(src,f)=>{const out={};if(src&&typeof src=='object'&&!Array.isArray(src))for(const k of Object.keys(src)){const v=src[k];if(CH[+k]&&/^\d{1,4}$/.test(k)&&typeof v=='number'&&isFinite(v)){const q=f(Math.floor(v));if(q!=null)out[k]=q}}return out};
 r.lv=mp(o.lv,v=>v>1?Math.min(LV_CAP,v):null);r.xp=mp(o.xp,v=>v>0?Math.min(1e7,v):null)}r.pity=num('pity',0,PITY-1,0);
r.tut=o.tut===undefined?(Object.keys(own).length?3:0):num('tut',0,3,0);
{const nm=typeof o.name=='string'?cleanName(o.name):'';if(nm&&nameOk(nm))r.name=nm;else{delete r.name;if(o.name!==undefined)w.push('ชื่อในเกมไม่ถูกต้อง ต้องตั้งใหม่')}
 if(Number.isInteger(o.avatar)&&(o.avatar+'') in own)r.avatar=o.avatar;else delete r.avatar;
 if(Number.isInteger(o.nameN)&&o.nameN>0)r.nameN=Math.min(1e6,o.nameN);else delete r.nameN}
/* ของประจำอาชีพ / หิน / สิทธิ์รายวัน — เก็บเฉพาะเมื่อมีข้อมูลและถูกต้อง */
{const isO=x=>x&&typeof x=='object'&&!Array.isArray(x),I=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 const st={};if(isO(o.stones))for(const[k]of STONES){const v=o.stones[k];if(I(v,1,1e7))st[k]=v}if(Object.keys(st).length)r.stones=st;else delete r.stones;
 const inv=[],ids={};if(Array.isArray(o.inv))for(const it of o.inv){if(inv.length>=INV_CAP)break;
   if(isO(it)&&I(it.i,1,1e9)&&!ids[it.i]&&ROLES.includes(it.c)&&EQ_SLOTS.includes(it.s)&&I(it.t,1,5)&&I(it.p,0,EQ_MAXP)){ids[it.i]=1;inv.push({i:it.i,c:it.c,s:it.s,t:it.t,p:it.p})}}
 if(inv.length)r.inv=inv;else delete r.inv;
 const mx=inv.reduce((a,it)=>Math.max(a,it.i),0);if(I(o.nid,1,2e9)&&o.nid>mx)r.nid=o.nid;else if(mx)r.nid=mx+1;else delete r.nid;
 const eq={},used={};if(isO(o.eq))for(const k of Object.keys(o.eq)){const c=CH[+k],e=o.eq[k];if(!c||!(k in own)||!isO(e))continue;const q={};
   for(const sl of EQ_SLOTS){const id=e[sl],it=inv.find(x=>x.i===id);if(it&&it.c===c.role&&it.s===sl&&!used[id]){used[id]=1;q[sl]=id}}if(Object.keys(q).length)eq[k]=q}
 if(Object.keys(eq).length)r.eq=eq;else delete r.eq;
 if(isO(o.daily)&&/^\d{4}-\d{2}-\d{2}$/.test(o.daily.d)){const b={};if(isO(o.daily.b))for(const k of ROLES)if(I(o.daily.b[k],0,99))b[k]=o.daily.b[k];
   r.daily={d:o.daily.d,c:I(o.daily.c,0,99)?o.daily.c:0,b}}else delete r.daily
 /* 8.7 เควส: วันที่/สัปดาห์ + ตัวนับ + รายการที่รับแล้ว — ข้อมูลผิดรูปแบบ → ตัดทิ้ง (เริ่มนับใหม่) */
 if(isO(o.quest)){const q=o.quest,D=/^\d{4}-\d{2}-\d{2}$/,cnt=c=>{const r={};if(isO(c))for(const k in c)if(/^[a-z]{1,12}$/.test(k)&&I(c[k],0,99999))r[k]=c[k];return r},
   ids=(a,mx)=>Array.isArray(a)?[...new Set(a.filter(x=>I(x,0,mx)))]:[],nq={};
   if(typeof q.d==='string'&&D.test(q.d)){nq.d=q.d;nq.dc=cnt(q.dc);nq.dq=ids(q.dq,20);nq.db=ids(q.db,4)}
   if(typeof q.w==='string'&&D.test(q.w)){nq.w=q.w;nq.wc=cnt(q.wc);nq.wq=ids(q.wq,20);nq.wb=ids(q.wb,4)}
   if(Object.keys(nq).length)r.quest=nq;else delete r.quest}else delete r.quest
 /* 8.4 จดหมายที่รับแล้ว (กันรับซ้ำ): รายการข้อความ 'me:<id>' / 'all:<id>' ไม่เกิน 200 */
 if(Array.isArray(o.mailGot)){const g=[...new Set(o.mailGot.filter(x=>typeof x==='string'&&/^(me|all):[A-Za-z0-9_-]{1,64}$/.test(x)))].slice(-200);if(g.length)r.mailGot=g;else delete r.mailGot}else delete r.mailGot
 /* 8.3 ความคืบหน้าด่านฟาร์ม: ระดับสูงสุดที่ผ่านแล้ว (ถ้ำ c, บอส b[อาชีพ]) — ต้องผ่าน Lv ก่อนหน้าถึงเล่นระดับถัดไปได้ */
 if(isO(o.prog)){const p={},b={};if(I(o.prog.c,1,CAVE_LV))p.c=o.prog.c;if(isO(o.prog.b))for(const k of ROLES)if(I(o.prog.b[k],1,BOSS_LV))b[k]=o.prog.b[k];
   if(Object.keys(b).length)p.b=b;if(Object.keys(p).length)r.prog=p;else delete r.prog}else delete r.prog}
return{data:r,warns:w,fixed,changed:canon(r)!==canon(o)}
}catch(e){return{err:e.message}}}
function dec(code){code=String(code||'').replace(/\s+/g,'');
if(!code)return{err:'ยังไม่ได้ใส่รหัสเซฟ'};
const m=/^PH1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(code);if(!m)return{err:'รูปแบบรหัสไม่ถูกต้อง (ต้องขึ้นต้นด้วย PH1.)'};
if(fnv(m[1])!==m[2])return{err:'รหัสไม่สมบูรณ์หรือถูกแก้ไข (ผลตรวจสอบไม่ตรง) ลองคัดลอกใหม่ทั้งหมด'};
let o;try{o=JSON.parse(unb64(m[1]))}catch(e){return{err:'อ่านข้อมูลในรหัสไม่ได้'}}
if(o&&o.k==='phero4')return{err:'รหัสสำรองนี้มาจากเวอร์ชันเก่า (ตัวละครชุดเดิม) ใช้กับเวอร์ชันนี้ไม่ได้'};
if(!o||o.k!=='phero5'||o.v!==SCHEMA)return{err:'รหัสนี้ไม่ใช่ของ Pixel Heroes หรือเป็นเวอร์ชันที่ไม่รองรับ'};
return normalize(o.d,true)}
function parseFile(txt){let o;try{o=JSON.parse(txt)}catch(e){return{err:'ไฟล์ไม่ใช่ JSON ที่อ่านได้'}}
if(!o||typeof o!='object'||Array.isArray(o))return{err:'โครงสร้างไฟล์ไม่ถูกต้อง'};
if(o.app==='PixelHeroes'){if(o.key==='phero4')return{err:'ไฟล์สำรองนี้มาจากเวอร์ชันเก่า (ตัวละครชุดเดิม) ใช้กับเวอร์ชันนี้ไม่ได้'};if(o.key!=='phero5'||o.version!==SCHEMA)return{err:'ไฟล์สำรองนี้เป็นเวอร์ชันที่ไม่รองรับ'};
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
function hud(){$('bh').style.display=Object.keys(S.own).length?'':'none';$('gem').textContent=S.gems;$('gem2').textContent=S.gems;$('wv').textContent=S.wave;$('best').textContent=S.best;$('bw').textContent=RUN.mode==='cave'?'ถ้ำหิน Lv'+RUN.lv+' · เวฟ '+RUN.w+'/5':RUN.mode==='boss'?'บอส '+BOSS_NAME[RUN.cls]+' Lv'+RUN.lv:S.wave%5==0?'BOSS WAVE!':''}
// ---------- battle ----------
const cv=$('cv'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
let BF=[],PT=[],DQ=[],SH=0,FL=0,U=[],FX=[],TX=[],spd=1,pause=false,T=0,lock=0;
/* ===== สนามรบแนวตั้ง: ฝั่งเรายืนซ้าย (หันขวา) ศัตรูยืนขวา (หันซ้าย) เรียง 2x2 สลับฟันปลา =====
   PX/PY = ตารางตำแหน่งฝั่งเรา (ช่อง 0,1 = แถวหน้า, 2,3 = แถวหลัง) ศัตรูใช้ภาพสะท้อน x = CW - PX */
let PX=[178,192,72,86],PY=[0,0,0,0],UK=1;
function bpos(){const H=CH_;UK=Math.min(H*.165,CW*.31)/BODY_H;PY=[.615,.77,.575,.73].map(k=>Math.round(H*k))}
function place(u){const k=UK*(u.boss?1.6:1)*(u.elite?1.2:1);u.k=k;u.h=BODY_H*k*((MF.chars[u.d.key]||{}).norm||1);
  if(u.side==0){u.x=PX[u.slot];u.y=PY[u.slot]}else{u.x=CW-PX[u.slot]+(u.boss?-12:0);u.y=PY[u.slot]}}
function relayout(){bpos();U.forEach(place)}
function mkUnit(c,side,o){return Object.assign({d:c,side,cd:Math.random(),n:0,fade:1,ox:0,kb:0,st:'idle',stT:0,sg:0,fl:0,taunt:0,dome:0,ph:Math.random()*6},o)}
function mkEnemy(c,boss,w){const bs=RB[c.role],hp=bs[0]*.85*Math.pow(1.13,w-1)*(boss?8:1),at=bs[1]*.75*Math.pow(1.1,w-1)*(boss?1.6:1);
  return mkUnit(c,1,{hp,mh:hp,atk:at,spd:bs[2]*(boss?.7:.85),boss})}
/* โหมดการต่อสู้: main = ด่านหลัก (เวฟไม่รู้จบ) · cave = ถ้ำหิน (5 เวฟ ระดับ lv) · boss = บอสอาชีพ (cls, ระดับ lv) */
let RUN={mode:'main'};window.setRun=o=>{RUN=Object.assign({mode:'main'},o||{});if(RUN.mode==='cave')RUN.w=1};window.getRun=()=>RUN;
/* ค่าจากของที่สวมใส่ของตัวละคร id */
function eqBonus(id){const b={atk:0,hp:0,spd:0,dr:0,gx:0},e=S.eq&&S.eq[id];if(!e||!S.inv)return b;
  EQ_SLOTS.forEach(sl=>{const it=S.inv.find(x=>x.i===e[sl]);if(it){const v=eqVal(it);for(const k in v)b[k]+=v[k]}});return b}
function heroUnit(id,i){const c=CH[id],s=stat(c,S.own[id]||1,lvOf(id)),e=eqBonus(id),hp=s.hp+e.hp;
  return mkUnit(c,0,{hp,mh:hp,atk:s.atk+e.atk,spd:s.spd*(1+e.spd),dr:Math.min(.5,e.dr),gx:Math.min(.6,e.gx),slot:i,tid:id,star:starsOf(id),lv:lvOf(id)})}
function startWave(){FX=[];TX=[];BF=[];PT=[];DQ=[];U=[];if(!S.team.some(x=>x!=null)){hud();draw_team();return}
S.team.forEach((id,i)=>{if(id==null||!CH[id])return;U.push(heroUnit(id,i))});
if(RUN.mode!=='main'){dungeonWave();return}
if(S.wave%5==0&&window.showBanner)window.showBanner('boss');
const b=S.wave%5==0,w=S.wave,pl=CH.slice().sort(()=>Math.random()-.5);
if(b){const bo=mkEnemy(pl[0],1,w);bo.slot=0;U.push(bo);for(let i=0;i<Math.min(2,w);i++){const e=mkEnemy(pl[(i+1)%pl.length],0,w);e.slot=i+2;U.push(e)}}
else for(let i=0;i<Math.min(4,w);i++){const e=mkEnemy(pl[i%pl.length],0,w);e.slot=i;U.push(e)}
if(typeof waveVariety==='function')waveVariety(U.filter(u=>u.side==1),w);
relayout();hud();draw_team();lock=0;if(b&&window.Snd)Snd.sfx('boss')}
/* เวฟในด่านฟาร์ม: ถ้ำหิน = ศัตรูสายหิน (ย้อมเทา) 5 เวฟ เวฟสุดท้ายมีหัวหน้า · บอสอาชีพ = บอสตัวใหญ่ 1 + ลูกน้อง 2 */
const STONE_TINT='rgba(120,125,140,.5)',BOSS_TINT='rgba(150,20,40,.38)';
function dungeonWave(){const pl=CH.slice().sort(()=>Math.random()-.5);
  if(RUN.mode==='cave'){const w=2+3*RUN.lv+RUN.w,last=RUN.w===5,n=Math.min(4,3+(RUN.w>=3?1:0));
    if(last&&window.showBanner)window.showBanner('boss');
    const mobs=MOB_CH.filter(c=>MF.chars[c.key]),gol=mobs.find(c=>c.mob==='golem'),sm=mobs.filter(c=>c.mob!=='golem');   // มีภาพมอนสเตอร์ถ้ำ → ใช้มอนสเตอร์ ไม่งั้นใช้ตัวละครย้อมเทา
    for(let i=0;i<n;i++){const bo=last&&i===0,src=mobs.length?(bo&&gol?gol:(sm.length?sm:mobs)[Math.floor(Math.random()*(sm.length?sm:mobs).length)]):pl[i%pl.length];
      const e=mkEnemy(src,bo?1:0,w);if(e.boss){e.hp*=.6;e.mh=e.hp;if(src.mob)e.cbName='หัวหน้า'+src.n}e.slot=i;e.tint=src.mob?'none':STONE_TINT;U.push(e)}
    if(last&&window.Snd)Snd.sfx('boss')}
  else{const w=bossWave(RUN.lv),cls=RUN.cls,src=bossChar(cls),bo=mkEnemy(src,1,w);bo.hp*=1.5;bo.mh=bo.hp;bo.slot=0;bo.tint=src.boss?'none':BOSS_TINT;bo.cbName=BOSS_NAME[cls];bo.bsk=cls;U.push(bo);
    for(let i=0;i<2;i++){const e=mkEnemy(pl[i],0,w);e.slot=i+2;U.push(e)}if(window.showBanner)window.showBanner('boss');window.Snd&&Snd.sfx('boss')}
  relayout();hud();draw_team();lock=0}
/* หน้าตาบอสอาชีพ: ใช้ตัวละครอาชีพนั้นที่ระดับสูงสุดไปก่อน (รอภาพบอสจริง) */
function bossChar(cls){if(BOSS_CH[cls]&&MF.chars['boss_'+cls])return BOSS_CH[cls];return CH.filter(c=>c.role===cls).sort((a,b)=>RO[b.r]-RO[a.r])[0]||CH[0]}
/* ความหลากหลายของศัตรู: ย้อมสีต่างกันเล็กน้อย + ศัตรูอีลีท (~20% ตั้งแต่เวฟ 5: ใหญ่ 1.2 เท่า ขอบทอง ค่าสถานะสูงขึ้น) */
const ETINT=['enemy','rgba(170,30,70,.32)','rgba(110,30,150,.34)','rgba(150,60,120,.3)'];
function waveVariety(es,w){es.forEach(u=>{u.tint=ETINT[Math.floor(Math.random()*ETINT.length)];
  if(w>=5&&!u.boss&&Math.random()<.2){u.elite=true;u.hp*=1.6;u.mh=u.hp;u.atk*=1.3}})}
function say(x,y,t,col){TX.push({x,y,t,s:t,col,a:1})}
const after=(d,f)=>DQ.push({t:d,f});
const mid=u=>u.y-u.h*.5;
function setSt(u,s){u.st=s;u.stT=0}
function knock(t,u,px){t.kb=(t.side?1:-1)*px}
/* ความเสียหาย: ถ้าเป้าหมายกำลังใช้ปราการเหล็ก (taunt) ลดความเสียหาย 50% และแสดงประกายโล่ */
function kill(t){t.hp=0;setSt(t,'dead');t.taunt=0;t.shield=0;if(t.side&&RUN.mode==='main'){const r=t.boss?30:2;S.gems+=r;hud();save()}}
/* ดาเมจ: ยั่วยุ (ลด cut) → ป้องกันทีม (guard) → โล่ (shield) รับก่อน แล้วค่อยเข้าเลือด → สะท้อน (reflect ขณะยั่วยุ) */
function hit(u,t,m){if(!t||t.hp<=0)return;let d=Math.max(1,Math.round(u.atk*m*(u.buf>0?1+(u.bufA||0):1)*(.9+Math.random()*.2)));
if(t.taunt>0){d=Math.max(1,Math.round(d*(1-(t.cut||.5))));BF.push({k:'fx',key:'guard_spark',x:t.x,y:mid(t),t:.3,T:.3,s:t.k*.9})}
if(t.guard>0)d=Math.max(1,Math.round(d*(1-(t.guardA||0))));if(t.dr>0)d=Math.max(1,Math.round(d*(1-t.dr)));
const raw=d;let sh=0;if(t.shield>0){sh=Math.min(t.shield,d);t.shield-=sh;d-=sh;if(t.shield<=0)t.shield=0}
t.hp-=d;t.fl=.15;knock(t,u,8);window.Snd&&Snd.sfx(t.taunt>0||sh?'spark':'hit');say(t.x,t.y-t.h-18,d>0?d:sh,d>0?(t.side?'#fff':'#f66'):'#dfe8ff');
if(t.hp<=0)kill(t);
if(t.reflect>0&&t.taunt>0&&u!==t&&u.hp>0){const r=Math.max(1,Math.round(raw*t.reflect));u.hp-=r;u.fl=.15;say(u.x,u.y-u.h-30,r,'#ffd45a');
  BF.push({k:'fx',key:'shiro_burst',x:u.x,y:u.y+4,t:.4,T:.4,s:u.k*.45});if(u.hp<=0)kill(u)}}
function heal(u,f,m){if(!f||f.hp<=0)return;const v=Math.round(u.atk*m);f.hp=Math.min(f.mh,f.hp+v);window.Snd&&Snd.sfx('heal');say(f.x,f.y-f.h-18,'+'+v,'#5f6')}
function sparks(x,y,col,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=120*(.3+Math.random());PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,t:.6+Math.random()*.4,col,s:3+Math.floor(Math.random()*3)})}}
function ring(x,y,col,d=0){after(d,()=>{BF.push({k:'ring',x,y,t:.4,T:.4,col});sparks(x,y,col,14)})}
const alive=s=>U.filter(x=>x.side==s&&x.hp>0);
/* เป้าหมาย: ถ้าฝั่งตรงข้ามมีผู้ยั่วยุ (taunt) → ตีตัวนั้นเสมอ (สกิลเป้าเดี่ยว/โจมตีปกติ) */
const taunter=foes=>foes.find(f=>f.taunt>0);
/* เลือกเป้า: ตัวที่ยั่วยุอยู่ก่อน → ไม่งั้นตีแถวหน้า (ช่อง 0–1) ให้ตายหมดก่อน แล้วค่อยตีแถวหลัง (ช่อง 2–3) — ทุกอาชีพเหมือนกัน */
function pick(u,foes){const tt=taunter(foes);if(tt)return tt;const fr=foes.filter(f=>(f.slot||0)<2),pool=fr.length?fr:foes;
  return pool.reduce((a,f)=>(f.slot||0)<(a.slot||0)?f:a,pool[0])}
function lowestAllies(fr,n){return fr.filter(f=>f.hp>0).sort((a,b)=>(a.hp/a.mh)-(b.hp/b.mh)||a.hp-b.hp).slice(0,n)}
const trig=(u,fr)=>(fr-1)/u.d.fps.skill;      // เวลาถึงเฟรมทริกเกอร์ (เฟรมที่ fr นับจาก 1)
/* ---------- สกิล ---------- */
function skill(u,foes,fr){const c=u.d,sk=skillParams(c,u.star||0),P=sk.pow;setSt(u,'skill');window.Snd&&Snd.sfx('sk_'+sk.id);SH=.25;say(u.x,u.y-u.h-40,sk.name,'#fd5');
if(sk.id==='twin_gale'){after(trig(u,sk.trig),()=>{const fs=alive(1-u.side);if(!fs.length)return;const t=pick(u,fs);
  const near=fs.filter(f=>f!==t).sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y)).slice(0,(sk.targets||2)-1);
  [t,...near].forEach(tg=>{const T2=.62;BF.push({k:'fx',key:'hero_xslash',x:tg.x,y:mid(tg),t:T2,T:T2,s:tg.k*.95,flip:!!u.side});
    (sk.hits>=4?[3,4,5,6]:[4,5,6]).forEach(fi=>after(T2*fi/8,()=>{hit(u,tg,sk.mult*P);sparks(tg.x,mid(tg),'#8f8',6)}))});SH=.35})}
else if(sk.id==='violet_moon'){after(trig(u,sk.trig),()=>{const fs=alive(1-u.side);if(!fs.length)return;
  const sx=u.x+(u.side?-40:40)*u.k,sy=mid(u),cx=fs.reduce((a,f)=>a+f.x,0)/fs.length,cy=fs.reduce((a,f)=>a+mid(f),0)/fs.length;
  let dx=cx-sx,dy=cy-sy;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const ex=cx+dx*170,ey=cy+dy*170,len=Math.hypot(ex-sx,ey-sy),T2=.75;
  BF.push({k:'mfx',key:'rival_crescent',x0:sx,y0:sy,x1:ex,y1:ey,t:T2,T:T2,s:u.k*1.05,rot:Math.atan2(dy,dx)});
  fs.forEach(f=>{const p=Math.max(0,Math.min(1,((f.x-sx)*dx+(mid(f)-sy)*dy)/len));after(T2*p,()=>{hit(u,f,sk.mult*P);sparks(f.x,mid(f),'#c9f',8)})});SH=.35})}
else if(sk.id==='blossom'){after(trig(u,sk.trig),()=>{lowestAllies(alive(u.side),sk.targets||2).forEach(f=>{const T2=.38,hx=u.x+(u.side?-30:30)*u.k,hy=mid(u)-u.h*.15;
  BF.push({k:'fly',key:'heal_orb',fr:0,x:hx,y:hy,tx:f.x,ty:mid(f),t:T2,T:T2,s:u.k*.7});
  after(T2,()=>{if(f.hp<=0)return;BF.push({k:'fx',key:'heal_ring',x:f.x,y:f.y,t:.8,T:.8,s:f.k*.9,under:true});
    BF.push({k:'fx',key:'heal_burst',x:f.x,y:f.y,t:.8,T:.8,s:f.k*.85});BF.push({k:'fx',key:'heal_orb',x:f.x,y:mid(f),t:.3,T:.3,s:f.k*.8,from:1});heal(u,f,sk.mult*P)})})})}
else if(sk.id==='aqua_burst'){after(trig(u,sk.trig),()=>{const fs=alive(1-u.side);if(!fs.length)return;const t=pick(u,fs),T2=.35;
  const near=fs.filter(f=>f!==t).sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y)).slice(0,(sk.targets||2)-1);
  shoot('mizu_orb',u,t,T2,.7);after(T2,()=>{[t,...near].forEach(tg=>{if(tg.hp<=0)return;BF.push({k:'fx',key:'mizu_splash',x:tg.x,y:tg.y,t:.6,T:.6,s:tg.k*.9});hit(u,tg,sk.mult*P);sparks(tg.x,mid(tg),'#8df',8)});SH=.3})})}
else if(sk.id==='meteor_fall'){after(trig(u,sk.trig),()=>{alive(1-u.side).forEach((f,i)=>{const T2=.42;after(i*.12,()=>{
  BF.push({k:'mfx',key:'hinoka_meteor',x0:f.x-150,y0:f.y-340,x1:f.x-10,y1:f.y-50,t:T2,T:T2,s:f.k*.9,rot:0});
  after(T2,()=>{if(f.hp<=0)return;BF.push({k:'fx',key:'hinoka_blast',x:f.x,y:f.y+4,t:.6,T:.6,s:f.k});hit(u,f,sk.mult*P);sparks(f.x,mid(f),'#fa4',10);SH=.3;
    if(sk.burn)after(.8,()=>{if(f.hp>0){hit(u,f,sk.mult*P*sk.burn);sparks(f.x,mid(f),'#f73',5)}})})})})})}
else if(sk.id==='maple_rain'){after(trig(u,sk.trig),()=>{const n=sk.hits||2,fis=n>=3?[2,4,6]:[3,6],T2=.9;
  alive(1-u.side).forEach(f=>{BF.push({k:'fx',key:'kaede_rain',x:f.x,y:f.y+4,t:T2,T:T2,s:f.k*.95});
    fis.forEach(fi=>after(T2*fi/8,()=>{if(f.hp>0){hit(u,f,sk.mult*P);sparks(f.x,mid(f),'#fb6',5)}}))});SH=.3})}
else if(sk.id==='blizzard'){after(trig(u,sk.trig),()=>{const T2=.9;alive(1-u.side).forEach(f=>{BF.push({k:'fx',key:'yuki_blizzard',x:f.x,y:f.y+4,t:T2,T:T2,s:f.k*.95});
  after(T2*.55,()=>{if(f.hp<=0)return;hit(u,f,sk.mult*P);f.slow=sk.dur||3;f.slowA=sk.slow||.3;BF.push({k:'fx',key:'yuki_spike',x:f.x,y:f.y+4,t:.5,T:.5,s:f.k*.7});sparks(f.x,mid(f),'#bdf',8)})});SH=.3})}
else if(sk.id==='dragon_wave'){after(trig(u,sk.trig),()=>{const fs=alive(1-u.side);if(!fs.length)return;
  const sx=u.x+(u.side?-40:40)*u.k,sy=mid(u),cx=fs.reduce((a,f)=>a+f.x,0)/fs.length,cy=fs.reduce((a,f)=>a+mid(f),0)/fs.length;
  let dx=cx-sx,dy=cy-sy;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const ex=cx+dx*170,ey=cy+dy*170,len=Math.hypot(ex-sx,ey-sy),T2=.7;
  BF.push({k:'mfx',key:'ryuka_dragon',x0:sx,y0:sy,x1:ex,y1:ey,t:T2,T:T2,s:u.k*1.3,rot:Math.atan2(dy,dx)});
  fs.forEach(f=>{const p=Math.max(0,Math.min(1,((f.x-sx)*dx+(mid(f)-sy)*dy)/len));after(T2*p,()=>{if(f.hp<=0)return;hit(u,f,sk.mult*P);BF.push({k:'fx',key:'ryuka_impact',x:f.x,y:f.y+4,t:.5,T:.5,s:f.k*.8});sparks(f.x,mid(f),'#5fd',8)})});SH=.4})}
else if(sk.id==='star_fall'){after(trig(u,sk.trig),()=>{alive(u.side).forEach(f=>{f.buf=sk.dur||5;f.bufA=sk.buff||.2});
  alive(1-u.side).forEach((f,i)=>{const T2=.45;after(i*.1,()=>{BF.push({k:'mfx',key:'tsuku_star',x0:f.x+130,y0:f.y-340,x1:f.x+10,y1:mid(f),t:T2,T:T2,s:f.k*1.1,rot:0});
    after(T2,()=>{if(f.hp<=0)return;BF.push({k:'fx',key:'tsuku_burst',x:f.x,y:mid(f),t:.6,T:.6,s:f.k*.9});hit(u,f,sk.mult*P);sparks(f.x,mid(f),'#fd8',10);SH=.35})})})})}
else if(sk.id==='stone_aegis'){after(trig(u,sk.trig),()=>{if(u.hp<=0)return;const fresh=!(u.taunt>0);u.taunt=sk.dur||4;u.cut=.35;u.domeKey='iwao_dome';if(fresh)u.dome=0;
  const amt=Math.round(u.mh*(sk.shield||.12)*P);alive(u.side).forEach(f=>{f.shield=Math.max(f.shield||0,amt);f.shT=6;BF.push({k:'fx',key:'iwao_rock',x:f.x,y:f.y+4,t:.5,T:.5,s:f.k*.55});say(f.x,f.y-f.h-30,'+'+amt,'#e9f0ff')});SH=.3})}
else if(sk.id==='lion_bulwark'){after(trig(u,sk.trig),()=>{if(u.hp<=0)return;const fresh=!(u.taunt>0);u.taunt=sk.dur||4;u.cut=sk.dmgCut||.4;u.reflect=sk.reflect||.4;u.domeKey='shiro_barrier';if(fresh)u.dome=0;
  BF.push({k:'fx',key:'shiro_burst',x:u.x,y:u.y+4,t:.55,T:.55,s:u.k*1.05,under:true});SH=.3})}
else if(sk.id==='sacred_dance'){after(trig(u,sk.trig),()=>{alive(u.side).forEach(f=>{BF.push({k:'fx',key:'amane_circle',x:f.x,y:f.y+4,t:.8,T:.8,s:f.k*.9,under:true});
  heal(u,f,sk.mult*P);f.guard=sk.dur||4;f.guardA=sk.guard||.25});SH=.2})}
else if(sk.id==='thunder_shot'){after(trig(u,sk.trig),()=>{const fs=alive(1-u.side);if(!fs.length)return;const t=pick(u,fs),T2=.3;
  const line=[t,...fs.filter(f=>f!==t).sort((a,b)=>Math.abs(mid(a)-mid(t))-Math.abs(mid(b)-mid(t)))].slice(0,sk.targets||2);
  const far=line.reduce((a,f)=>Math.abs(f.x-u.x)>Math.abs(a.x-u.x)?f:a,line[0]);shoot('raika_bullet',u,{x:far.x+(u.side?-60:60),y:far.y,h:far.h},T2+.1,.8);
  line.forEach(f=>{const p=Math.abs(f.x-u.x)/Math.max(1,Math.abs(far.x-u.x));after(T2*p,()=>{if(f.hp<=0)return;hit(u,f,sk.mult*P);BF.push({k:'fx',key:'raika_blast',x:f.x,y:mid(f),t:.5,T:.5,s:f.k*.7});sparks(f.x,mid(f),'#8cf',8)})});SH=.3})}
else if(sk.id==='iron_bulwark'){after(trig(u,sk.trig),()=>{if(u.hp<=0)return;const fresh=!(u.taunt>0);u.taunt=sk.dur||4;u.cut=sk.dmgCut||.5;if(fresh)u.dome=0;
  BF.push({k:'fx',key:'guard_shock',x:u.x,y:u.y+4,t:.55,T:.55,s:u.k*1.1,under:true});SH=.3})}}
/* ไอคอนสถานะเหนือหลอดเลือด + วงเวลาที่เหลือ (เก็บค่าเริ่มต้นไว้ใน u.stMax) */
const STI={};function stImg(k){const s=uiSrc(k);if(!s)return null;if(!STI[k]){STI[k]=new Image();STI[k].src=s}return STI[k].complete&&STI[k].naturalWidth?STI[k]:null}
function drawStatus(u,x,y){const L=[];const M=u.stMax||(u.stMax={});
  const add=(k,on,t)=>{if(!on){M[k]=0;return}if(!(M[k]>=t))M[k]=t;L.push([k,t/(M[k]||t)])};
  add('st_shield',u.shield>0,u.shT||0);add('st_taunt',u.taunt>0,u.taunt||0);add('st_reflect',u.taunt>0&&u.reflect>0,u.taunt||0);
  add('st_guard',u.guard>0,u.guard||0);add('st_slow',u.slow>0,u.slow||0);add('st_atk',u.buf>0,u.buf||0);
  const S2=Math.max(16,Math.round(u.h*.12));L.forEach(([k,f],i)=>{const im=stImg(k),ix=x+i*(S2+2);if(!im)return;
    g.globalAlpha=f<.25&&Math.sin(T*16)>0?.45:1;g.drawImage(im,ix,y-S2+8,S2,S2);g.globalAlpha=1;
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.beginPath();g.arc(ix+S2-2,y-S2+10,3.2,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,Math.min(1,f)));g.stroke()})}
/* ยิงกระสุนเอฟเฟกต์จากตัวผู้ใช้ไปที่เป้าหมาย (หมุนตามทิศ; ลูกไฟของฮิโนกะเป็นภาพเฉียงลง ~0.6 rad) */
function shoot(key,u,t,T2,sc){const sx=u.x+(u.side?-34:34)*u.k,sy=mid(u),tx=t.x,ty=mid(t);
  BF.push({k:'mfx',key,x0:sx,y0:sy,x1:tx,y1:ty,t:T2,T:T2,s:u.k*sc,rot:Math.atan2(ty-sy,tx-sx)-({hinoka_meteor:.6,tsuku_star:2.36}[key]||0)})}
/* ---------- โจมตีปกติ (ใช้ตัวช่วยเดิม: slash / เส้น / ลูกพลัง / ประกาย) ย้อมสีตามตัวละคร ---------- */
function normalAttack(u,t,fr){const id=u.d.key,at=2/u.d.fps.attack; // ตีโดนที่เฟรม 3
if(id==='healer'){if(u.n%2==0){const f=lowestAllies(fr,1)[0];after(at,()=>{if(f&&f.hp>0){heal(u,f,1.6);ring(f.x,mid(f),'#ffe28a')}})}
  else after(at,()=>{if(t.hp<=0)return;const T2=.28;window.Snd&&Snd.sfx('tal');BF.push({k:'tal',x:u.x+(u.side?-30:30)*u.k,y:mid(u),tx:t.x,ty:mid(t),t:T2,T:T2,s:u.k});after(T2,()=>{hit(u,t,.8);sparks(t.x,mid(t),'#ffd36a',8)})});return}
if(id==='amane'){if(u.n%2==0){const f=lowestAllies(fr,1)[0];after(at,()=>{if(f&&f.hp>0){heal(u,f,1.4);BF.push({k:'fx',key:'amane_circle',x:f.x,y:f.y+4,t:.5,T:.5,s:f.k*.6,under:true})}})}
  else after(at,()=>{if(t.hp<=0)return;const T2=.3;window.Snd&&Snd.sfx('tal');shoot('amane_talisman',u,t,T2,.4);after(T2,()=>{hit(u,t,.9);sparks(t.x,mid(t),'#f9c',6)})});return}
if(id==='iwao'||id==='shiro'){after(at,()=>{if(t.hp<=0)return;window.Snd&&Snd.sfx(id==='iwao'?'bash':'holy_strike');
  if(id==='iwao')BF.push({k:'fx',key:'iwao_rock',x:t.x,y:t.y+4,t:.4,T:.4,s:t.k*.45});else BF.push({k:'slash',x:t.x,y:mid(t),t:.28,T:.28,col:'#fff6d0',glow:'#fc4',s:t.k,flip:!!u.side});hit(u,t,1)});return}
if(id==='ryuka'){after(at,()=>{if(t.hp<=0)return;window.Snd&&Snd.sfx('heavy');BF.push({k:'slash',x:t.x,y:mid(t),t:.3,T:.3,col:'#dffff6',glow:'#2dc',s:t.k*1.1,flip:!!u.side});
  BF.push({k:'fx',key:'ryuka_impact',x:t.x,y:t.y+4,t:.4,T:.4,s:t.k*.5});hit(u,t,1)});return}
if(id.startsWith('mob_')){const b=id.slice(4);after(at,()=>{if(t.hp<=0)return;
  if(b==='crystal'){const T2=.26;window.Snd&&Snd.sfx('ice');shoot('yuki_frost',u,t,T2,.16);after(T2,()=>{if(t.hp<=0)return;sparks(t.x,mid(t),'#b6f',8);hit(u,t,1)})}
  else{window.Snd&&Snd.sfx(b==='golem'?'heavy':'bash');BF.push({k:'slash',x:t.x,y:mid(t),t:.3,T:.3,col:b==='golem'?'#bfe6ff':'#f2d3a0',glow:b==='golem'?'#4cf':'#a63',s:t.k*(b==='golem'?1.2:1),flip:!!u.side});
    sparks(t.x,mid(t),b==='golem'?'#8df':'#dba',7);hit(u,t,1)}});return}
if(id.startsWith('boss_')){const b=id[5];after(at,()=>{if(t.hp<=0)return;
  if(b==='a'){const T2=.26;window.Snd&&Snd.sfx('arrow');shoot('bfx_a_bolt',u,t,T2,.3);after(T2,()=>{if(t.hp<=0)return;BF.push({k:'fx',key:'bfx_a_hit',x:t.x,y:mid(t),t:.4,T:.4,s:t.k*.35});hit(u,t,1)})}
  else if(b==='m'){const T2=.32;window.Snd&&Snd.sfx('fire');shoot('hinoka_meteor',u,t,T2,.35);after(T2,()=>{if(t.hp<=0)return;BF.push({k:'fx',key:'bfx_m_burn',x:t.x,y:t.y+4,t:.4,T:.4,s:t.k*.3});hit(u,t,1)})}
  else if(b==='h'){window.Snd&&Snd.sfx('tal');BF.push({k:'fx',key:'bfx_h_drain',x:t.x,y:t.y+4,t:.5,T:.5,s:t.k*.4});after(.2,()=>hit(u,t,1))}
  else{window.Snd&&Snd.sfx(b==='w'?'heavy':'bash');BF.push({k:'slash',x:t.x,y:mid(t),t:.3,T:.3,col:b==='w'?'#ff8a8a':'#ffd27a',glow:b==='w'?'#c00':'#f90',s:t.k*1.2,flip:!!u.side});
    sparks(t.x,mid(t),b==='w'?'#f44':'#fc6',8);hit(u,t,1)}});return}
const PJ={mizu:['water','mizu_orb',.42,'mizu_splash'],hinoka:['fire','hinoka_meteor',.42,'hinoka_blast'],kaede:['arrow','kaede_arrow',.5,null],
  yuki:['ice','yuki_frost',.16,'yuki_spike'],raika:['gun','raika_bullet',.32,'raika_blast'],tsukuyomi:['star','tsuku_star',.4,'tsuku_burst']}[id];
if(PJ){after(at,()=>{if(t.hp<=0)return;const T2=id==='kaede'?.22:.3;
  window.Snd&&Snd.sfx(PJ[0]);shoot(PJ[1],u,t,T2,PJ[2]);
  after(T2,()=>{if(t.hp<=0)return;if(PJ[3]){const c=PJ[3]==='tsuku_burst'||PJ[3]==='raika_blast';BF.push({k:'fx',key:PJ[3],x:t.x,y:c?mid(t):t.y,t:.45,T:.45,s:t.k*(c?.35:.45)})}
    else sparks(t.x,mid(t),'#fc6',6);hit(u,t,1)})});return}
after(at,()=>{if(t.hp<=0)return;
  window.Snd&&Snd.sfx(id==='hero'?'slash':id==='rival'?'katana':'bash');
  if(id==='hero'){BF.push({k:'slash',x:t.x,y:mid(t),t:.3,T:.3,col:'#d8fbff',glow:'#4cf',s:t.k,flip:!!u.side});sparks(t.x,mid(t),'#bff',6)}
  else if(id==='rival'){FX.push({a:u.x+(u.side?-50:50)*u.k,b:mid(u),c:t.x,d:mid(t),t:.22,col:'#d9ccff',glow:'#8a5cff',w:4})}
  else if(id==='guardian'){BF.push({k:'fx',key:'guard_bash',x:t.x+(u.side?28:-28)*t.k,y:t.y,t:.42,T:.42,s:t.k*.8,flip:!!u.side})}
  hit(u,t,1)})}
function act(u){const foes=alive(1-u.side),fr=alive(u.side);if(!foes.length)return;u.n++;
if(u.bsk&&!u.enr&&u.hp<u.mh*.5){u.enr=1;u.atk*=1.25;say(u.x,u.y-u.h-58,'คลั่ง!','#ff5a5a');SH=.3;BF.push({k:'ring',x:u.x,y:mid(u),col:'#ff3030',t:.7,T:.7})}
if(u.bsk&&(u.sg||0)>=6){u.sg=0;bossSkill(u);return}
if(u.d.mob&&(u.sg||0)>=8){u.sg=0;mobSkill(u);return}
if((u.sg||0)>=8){u.sg=0;skill(u,foes,fr);return}
u.sg=(u.sg||0)+1+(u.gx&&Math.random()<u.gx?1:0);setSt(u,'attack');u.ox=(u.d.role=='h'?6:16);normalAttack(u,pick(u,foes),fr)}
/* สกิลประจำตัวบอสอาชีพ (BOSS_SK ใน chars.js) — ใช้ภาพเอฟเฟกต์ทั่วไปไปก่อน รอภาพบอสจริง */
function bossSkill(u){const sk=BOSS_SK[u.bsk],fs=()=>alive(1-u.side);setSt(u,'skill');SH=.3;say(u.x,u.y-u.h-40,sk.n,'#ff7a5a');window.Snd&&Snd.sfx('sk_boss_'+u.bsk);
  const front=l=>{const f=l.filter(x=>(x.slot||0)<2);return f.length?f:l};
  after(.45,()=>{const F=fs();if(!F.length||u.hp<=0)return;
  if(u.bsk==='w'){F.forEach(f=>{hit(u,f,.9);sparks(f.x,mid(f),'#c33',8);BF.push({k:'fx',key:'bfx_w_smash',x:f.x,y:f.y+4,t:.7,T:.7,s:f.k*.55})});front(F).forEach(f=>{f.slow=2;f.slowA=.35;knock(f,u,14)});SH=.5}
  else if(u.bsk==='a'){const back=F.filter(x=>(x.slot||0)>=2),pool=back.length?back:F;
    for(let i=0;i<3;i++)after(i*.18,()=>{const L=pool.filter(x=>x.hp>0),t=L.length?L[Math.floor(Math.random()*L.length)]:fs()[0];if(!t)return;
      shoot('bfx_a_bolt',u,t,.22,.35);after(.22,()=>{if(t.hp<=0)return;BF.push({k:'fx',key:'bfx_a_hit',x:t.x,y:mid(t),t:.45,T:.45,s:t.k*.45});hit(u,t,1.1);sparks(t.x,mid(t),'#6fe',6)})})}
  else if(u.bsk==='t'){const a=Math.round(u.mh*.2);u.shield=Math.max(u.shield||0,a);u.shT=6;say(u.x,u.y-u.h-24,'+'+a,'#e9f0ff');BF.push({k:'fx',key:'bfx_t_dome',x:u.x,y:u.y+6,t:1.1,T:1.1,s:u.k*.75});
    front(F).forEach(f=>{hit(u,f,.8);knock(f,u,18);sparks(f.x,mid(f),'#fc6',8)});SH=.45}
  else if(u.bsk==='m'){F.forEach(f=>{BF.push({k:'fx',key:'bfx_m_fall',x:f.x,y:f.y+4,t:.6,T:.6,s:f.k*.5});after(.3,()=>{hit(u,f,.7);sparks(f.x,mid(f),'#b4f',8)})});
    for(let k=1;k<=3;k++)after(k,()=>{if(u.hp<=0)return;F.forEach(f=>{if(f.hp>0){hit(u,f,.2);BF.push({k:'fx',key:'bfx_m_burn',x:f.x,y:f.y+4,t:.9,T:.9,s:f.k*.35})}})})}
  else{alive(u.side).forEach(a=>{const v=Math.round(a.mh*.12);a.hp=Math.min(a.mh,a.hp+v);say(a.x,a.y-a.h-18,'+'+v,'#5f6');BF.push({k:'fx',key:'bfx_h_heal',x:a.x,y:a.y+4,t:.8,T:.8,s:a.k*.5})});
    const t=F.slice().sort((a,b)=>a.hp/a.mh-b.hp/b.mh)[0];BF.push({k:'fx',key:'bfx_h_drain',x:t.x,y:t.y+4,t:.8,T:.8,s:t.k*.5});after(.35,()=>{hit(u,t,1.2);sparks(t.x,mid(t),'#7cf',10)});window.Snd&&Snd.sfx('heal')}})}
/* สกิลมอนสเตอร์ถ้ำหิน */
function mobSkill(u){const k=u.d.mob,F=alive(1-u.side);if(!F.length)return;setSt(u,'skill');const N={golem:'ทุบพื้นคริสตัล',crystal:'พายุเศษคริสตัล',mole:'ขุดมุดจู่โจม'}[k];say(u.x,u.y-u.h-40,N,'#9df');
  after(.5,()=>{const L=alive(1-u.side);if(!L.length||u.hp<=0)return;
    if(k==='golem'){window.Snd&&Snd.sfx('heavy');SH=.35;const fr=L.filter(x=>(x.slot||0)<2);(fr.length?fr:L).forEach(f=>{hit(u,f,1.1);f.slow=1.5;f.slowA=.3;sparks(f.x,mid(f),'#8df',10);BF.push({k:'ring',x:f.x,y:f.y,col:'#4cf',t:.5,T:.5})})}
    else if(k==='crystal'){window.Snd&&Snd.sfx('ice');L.forEach(f=>{hit(u,f,.55);sparks(f.x,mid(f),'#c8f',8)})}
    else{window.Snd&&Snd.sfx('heavy');const t=pick(u,L);hit(u,t,1.6);knock(t,u,16);sparks(t.x,mid(t),'#dba',12);SH=.25}})}
function tick(dt){T+=dt;if(!U.length)return;
U.forEach(u=>{u.stT+=dt;if(u.hp<=0){u.fade-=dt*1.4;return}
  if((u.st=='attack'&&u.stT>u.d.frames.attack/u.d.fps.attack+.05)||(u.st=='skill'&&u.stT>u.d.frames.skill/u.d.fps.skill+.08))setSt(u,'idle');
  u.cd+=dt*u.spd*(u.slow>0?1-(u.slowA||0):1);if(u.cd>=1.4){u.cd=0;act(u)}if(u.slow>0)u.slow-=dt;if(u.buf>0)u.buf-=dt;if(u.guard>0)u.guard-=dt;if(u.shT>0){u.shT-=dt;if(u.shT<=0)u.shield=0}u.ox*=Math.pow(.004,dt);u.kb*=Math.pow(.002,dt);if(u.fl>0)u.fl-=dt;
  if(u.taunt>0){u.taunt=Math.max(0,u.taunt-dt);u.dome+=dt;if(!u.taunt)u.domeOut=.3}if(u.domeOut>0)u.domeOut-=dt});
FX.forEach(f=>f.t-=dt);FX=FX.filter(f=>f.t>0);BF.forEach(b=>b.t-=dt);BF=BF.filter(b=>b.t>0);PT.forEach(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=60*dt});PT=PT.filter(p=>p.t>0);DQ.forEach(q=>q.t-=dt);const dn=DQ.filter(q=>q.t<=0);DQ=DQ.filter(q=>q.t>0);dn.forEach(q=>q.f());SH=Math.max(0,SH-dt);FL=Math.max(0,FL-dt*2);TX.forEach(t=>{t.y-=24*dt;t.a-=dt*1.1});TX=TX.filter(t=>t.a>0);
if(lock)return;
const pa=U.some(u=>u.side==0&&u.hp>0),ea=U.some(u=>u.side==1&&u.hp>0);
if(!ea&&RUN.mode!=='main'){dungeonWin();return}
if(!pa&&RUN.mode!=='main'){lock=1;window.Snd&&Snd.sfx('lose');if(window.Items)Items.runLost(RUN);return}
if(!ea){lock=1;const r=30+S.wave*6+(S.wave%5==0?50:0),xg=waveXP(S.wave);S.gems+=r;window.Snd&&Snd.sfx('win');
  // XP ให้ตัวละครทุกตัวในทีม (รวมตัวที่ล้ม) + ป้าย LEVEL UP
  const ups=[];U.filter(u=>u.side==0).forEach(u=>{const n=addXP(u.tid,xg);if(n){ups.push(u.d.n+' Lv'+lvOf(u.tid));say(u.x,u.y-u.h-44,'LEVEL UP!','#7dff7a');BF.push({k:'fx',key:'lvup_pillar',x:u.x,y:u.y+4,t:1,T:1,s:u.k*1.1});BF.push({k:'fx',key:'lvup_burst',x:u.x,y:mid(u),t:.6,T:.6,s:u.k*.9})}});
  if(window.showBanner)window.showBanner('victory');
  const msg='ผ่านด่าน '+S.wave+'!<br>💎 +'+r+' · ⭐ XP +'+xg;if(window.rewardToast)window.rewardToast(msg,ups);else toast(msg);S.wave++;S.best=Math.max(S.best,S.wave);window.Quest&&Quest.ev('wave',1);save();hud();setTimeout(startWave,1300)}
else if(!pa){lock=1;window.Snd&&Snd.sfx('lose');const reached=S.wave;S.wave=1;save();hud();if(typeof window.showDefeat==='function')window.showDefeat(reached,S.best,()=>startWave());else{toast('แพ้แล้ว! ไปได้ถึงเวฟ '+reached+'<br>กลับไปเริ่มเวฟ 1 ใหม่');setTimeout(startWave,2400)}}}
/* ชนะเวฟในด่านฟาร์ม: ถ้ำหินยังไม่ครบ 5 เวฟ → เวฟถัดไป · ครบแล้ว/ชนะบอส → แจกรางวัล (Items.runWon) */
function dungeonWin(){lock=1;window.Snd&&Snd.sfx('win');
  if(RUN.mode==='cave'&&RUN.w<5){RUN.w++;say(CW/2,CH_*.3,'เวฟ '+RUN.w+'/5','#ffe28a');setTimeout(startWave,900);return}
  const xg=Math.round(waveXP(RUN.mode==='cave'?2+3*RUN.lv:bossWave(RUN.lv))*.6),ups=[];
  U.filter(u=>u.side==0).forEach(u=>{if(addXP(u.tid,xg))ups.push(u.d.n+' Lv'+lvOf(u.tid))});
  if(window.showBanner)window.showBanner('victory');if(window.Items)Items.runWon(RUN,xg,ups)}
function toast(h){const t=$('toast');t.innerHTML=h;t.style.display='block';setTimeout(()=>t.style.display='none',1200)}
// ---------- draw ----------
function fxFrame(b,loopFrom){const m=fxInfo(b.key);if(!m)return 0;const p=1-b.t/b.T,n=m.frames-(b.from||0);return (b.from||0)+Math.min(n-1,Math.floor(p*n))}
function drawBF(b,under){if(!!b.under!==under)return;const p=1-b.t/b.T;g.save();
if(b.k=='fx'){drawFx(g,b.key,fxFrame(b),b.x,b.y,b.s||1,{flip:b.flip,alpha:Math.min(1,b.t/b.T*4)})}
else if(b.k=='mfx'){const x=b.x0+(b.x1-b.x0)*p,y=b.y0+(b.y1-b.y0)*p;drawFx(g,b.key,fxFrame(b),x,y,b.s||1,{rot:b.rot,alpha:Math.min(1,b.t/b.T*5)})}
else if(b.k=='fly'){const q=Math.min(1,p),x=b.x+(b.tx-b.x)*q,y=b.y+(b.ty-b.y)*q-Math.sin(q*Math.PI)*40;drawFx(g,b.key,b.fr||0,x,y,b.s||1,{flip:b.flip})}
else if(b.k=='tal'){const q=Math.min(1,p),x=b.x+(b.tx-b.x)*q,y=b.y+(b.ty-b.y)*q;for(let i=1;i<6;i++){const qq=Math.max(0,q-i*.05);g.globalAlpha=.5-i*.08;g.fillStyle='#ffd36a';g.fillRect(b.x+(b.tx-b.x)*qq-2,b.y+(b.ty-b.y)*qq-2,4,4)}
  g.globalAlpha=1;g.translate(x,y);g.rotate(T*12);g.shadowColor='#ffcf4a';g.shadowBlur=12;g.fillStyle='#fff3c0';g.fillRect(-7*b.s,-10*b.s,14*b.s,20*b.s);g.fillStyle='#e0402a';g.fillRect(-3*b.s,-6*b.s,6*b.s,12*b.s)}
else if(b.k=='ring'){g.globalAlpha=1-p;g.strokeStyle=b.col;g.lineWidth=5;g.shadowColor=b.col;g.shadowBlur=12;g.beginPath();g.arc(b.x,b.y,8+p*55,0,7);g.stroke()}
else if(b.k=='slash'){const s=b.s||1;g.globalAlpha=1-p;g.translate(b.x,b.y);if(b.flip)g.scale(-1,1);g.strokeStyle=b.col;g.lineWidth=7*s;g.shadowColor=b.glow||'#fff';g.shadowBlur=14;g.beginPath();g.arc(-22*s,22*s,70*s,-1.3+p*.7,-.1+p*.7);g.stroke()}
g.restore()}
function drawUnit(u){if(u.fade<=0)return;const c=u.d,dir=u.side?-1:1,drop=(1-Math.max(0,u.fade))*26,x=u.x+dir*u.ox+u.kb,y=u.y+drop;
g.save();g.globalAlpha=Math.max(0,Math.min(1,u.fade));
const t=u.st=='idle'||u.st=='dead'?T+u.ph:u.stT,st=u.st=='dead'?'idle':u.st,tint=u.side?(u.tint==='none'?null:(u.tint||'enemy')):null;
if(u.elite){const o=Math.max(2,u.k*3);[[o,0],[-o,0],[0,o],[0,-o]].forEach(([dx,dy])=>drawChar(g,c,st,t,x+dx,y+dy,u.k,!!u.side,'rgba(255,205,60,1)'))}
drawChar(g,c,st,t,x,y,u.k,!!u.side,tint);
if(u.fl>0){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,u.fl*5)*.6;drawChar(g,c,st,t,x,y,u.k,!!u.side,'rgba(255,255,255,1)')}
g.restore()}
/* พื้นสนาม (ชั่วคราวจนกว่าจะมีภาพฉากต่อสู้ใหม่): ลานหินแบบมีมุมมอง ให้ตัวละครยืนบนพื้น ไม่ลอย — แคชตามความสูงจอ */
let GROUND=null;
function groundCanvas(){if(GROUND&&GROUND.h===CH_)return GROUND.c;const c=document.createElement('canvas');c.width=CW;c.height=CH_;const x=c.getContext('2d'),H=CH_;
  const top=H*.45,bot=H*.86;
  const gr=x.createLinearGradient(0,top,0,bot);gr.addColorStop(0,'rgba(58,44,92,0)');gr.addColorStop(.08,'rgba(70,56,104,.92)');gr.addColorStop(.5,'rgba(52,40,80,.96)');gr.addColorStop(1,'rgba(24,16,40,.98)');
  x.fillStyle=gr;x.beginPath();x.moveTo(-40,top+18);x.quadraticCurveTo(CW/2,top-10,CW+40,top+18);x.lineTo(CW+40,bot);x.lineTo(-40,bot);x.closePath();x.fill();
  x.strokeStyle='rgba(15,8,30,.5)';x.lineWidth=2;
  for(let i=1;i<9;i++){const p=i/9,y=top+(bot-top)*Math.pow(p,1.35);x.globalAlpha=.25+.5*p;x.beginPath();x.moveTo(-10,y);x.lineTo(CW+10,y);x.stroke()}
  x.globalAlpha=.4;for(let i=-6;i<=6;i++){x.beginPath();x.moveTo(CW/2+i*34,top+6);x.lineTo(CW/2+i*120,bot);x.stroke()}
  x.globalAlpha=1;const hl=x.createLinearGradient(0,top,0,top+30);hl.addColorStop(0,'rgba(255,214,140,0)');hl.addColorStop(.5,'rgba(255,214,140,.18)');hl.addColorStop(1,'rgba(255,214,140,0)');x.fillStyle=hl;x.fillRect(0,top,CW,30);
  // ขอบล่างจางเข้าแถบการ์ด
  const fd=x.createLinearGradient(0,bot-30,0,bot+40);fd.addColorStop(0,'rgba(10,5,24,0)');fd.addColorStop(1,'rgba(10,5,24,.95)');x.fillStyle=fd;x.fillRect(0,bot-30,CW,H-bot+30);
  GROUND={h:CH_,c};return c}
function render(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,CW,CH_);g.save();if(!IMG[uiSrc('battle_bg')])g.drawImage(groundCanvas(),0,0); // มีภาพฉากต่อสู้แล้วใช้ภาพแทนพื้นชั่วคราวg.imageSmoothingEnabled=true;if(SH>0)g.translate((Math.random()-.5)*SH*20,(Math.random()-.5)*SH*20);
// ชั้นล่าง: เงา, ออร่าบอส, วงแหวนพื้น, คลื่นกระแทก
U.forEach(u=>{if(u.fade<=0)return;const a=Math.max(0,u.fade);g.globalAlpha=a;
  if(u.boss){const rg=g.createRadialGradient(u.x,u.y-u.h*.45,u.h*.1,u.x,u.y-u.h*.45,u.h*.62);rg.addColorStop(0,'rgba(255,215,90,'+(.32+.1*Math.sin(T*5))+')');rg.addColorStop(.55,'rgba(230,40,30,.22)');rg.addColorStop(1,'rgba(200,0,0,0)');g.fillStyle=rg;g.beginPath();g.ellipse(u.x,u.y-u.h*.45,u.h*.5,u.h*.66,0,0,7);g.fill()}
  g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.ellipse(u.x,u.y,u.h*.27,u.h*.06,0,0,7);g.fill();
  if((u.sg||0)>=8&&u.hp>0){g.fillStyle='rgba(255,220,80,'+(.3+.2*Math.sin(T*12))+')';g.beginPath();g.ellipse(u.x,u.y,u.h*.34,u.h*.08,0,0,7);g.fill()}});g.globalAlpha=1;
BF.forEach(b=>drawBF(b,true));
U.slice().sort((a,b)=>a.y-b.y).forEach(drawUnit);
// โดมปราการเหล็ก: เฟรม 1-3 เปิด, วน 4-8 ระหว่างทำงาน, จางออกเมื่อหมดเวลา
U.forEach(u=>{if(u.fade<=0||u.hp<=0)return;   // บัฟทีม (วงแสงใต้เท้า) / ติดสถานะช้า (เกล็ดหิมะเหนือหัว)
  if(u.guard>0)drawFx(g,'amane_aura',Math.floor(T*10)%6,u.x,mid(u),u.k*.62,{alpha:Math.min(.75,u.guard*2)});
  if(u.buf>0)drawFx(g,'tsuku_aura',Math.floor(T*10)%7,u.x,u.y+6,u.k*.8,{alpha:Math.min(1,u.buf*2)});
  if(u.slow>0)drawFx(g,'yuki_frost',Math.floor(T*6)%4,u.x,u.y-u.h-10,u.k*.18,{alpha:Math.min(1,u.slow*2)})});
U.forEach(u=>{if(!(u.taunt>0||u.domeOut>0)||u.fade<=0)return;const intro=u.dome<.3,f=intro?Math.floor(u.dome/.1):3+Math.floor((u.dome-.3)*10)%5;
  drawFx(g,u.domeKey||'guard_dome',u.taunt>0?f:7,u.x,u.y+4,u.k*1.15,{alpha:u.taunt>0?.9:Math.max(0,u.domeOut/.3)})});
FX.forEach(f=>{g.save();g.strokeStyle=f.col;g.lineWidth=f.w||3;if(f.glow){g.shadowColor=f.glow;g.shadowBlur=14}g.globalAlpha=Math.min(1,f.t*6);g.beginPath();g.moveTo(f.a,f.b);g.lineTo(f.c,f.d);g.stroke();g.restore()});
BF.forEach(b=>drawBF(b,false));
// แถบเลือด/เกจสกิล + เครื่องหมายศัตรู + ป้ายยั่วยุ
const taunting=[0,1].map(s=>U.some(u=>u.side==s&&u.taunt>0&&u.hp>0));
U.forEach(u=>{if(u.hp<=0)return;const bw=Math.round(u.h*(u.boss?.5:.42)),y=Math.round(u.y-u.h-12),x0=Math.round(u.x-bw/2);
  g.fillStyle='rgba(0,0,0,.7)';g.fillRect(x0-2,y-2,bw+4,13);{const tot=Math.max(u.mh,u.hp+(u.shield||0)),hw=bw*u.hp/tot;g.fillStyle=u.side?'#e33':'#3d4';g.fillRect(x0,y,hw,6);
   if(u.shield>0){g.fillStyle='#f4f6ff';g.fillRect(x0+hw,y,bw*u.shield/tot,6);g.fillStyle='rgba(150,170,255,.9)';g.fillRect(x0+hw,y+5,bw*u.shield/tot,1)}}
  const sg=u.sg||0,sw=bw/8;for(let i=0;i<8;i++){g.fillStyle=i<sg?(sg>=8&&Math.sin(T*14)>0?'#fff':'#fc3'):'#3a2a10';g.fillRect(x0+i*sw,y+7,sw-1,3)}
  drawStatus(u,x0,y-19);
  if(u.side){g.fillStyle='#ff3b3b';g.beginPath();g.moveTo(u.x-5,y-10);g.lineTo(u.x+5,y-10);g.lineTo(u.x,y-4);g.fill()}
  if(u.boss){g.fillStyle='#ffd24a';g.font='bold 15px "Press Start 2P",monospace';g.textAlign='center';g.fillText('BOSS',u.x,y-14)}
  if(taunting[1-u.side])drawFx(g,'guard_taunt',Math.floor(T*10)%6,u.x+bw/2+12,y-6,.45)});
PT.forEach(p=>{g.globalAlpha=Math.min(1,p.t*2);g.fillStyle=p.col;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)});g.globalAlpha=1;
g.textAlign='center';TX.forEach(t=>{g.font=(typeof t.t=='number'||/^\+?\d+$/.test(t.t)?'18px "Press Start 2P"':'bold 22px Prompt,"Noto Sans Thai"');g.globalAlpha=Math.max(0,t.a);g.lineWidth=5;g.strokeStyle='#000';g.lineJoin='round';g.strokeText(t.t,t.x,t.y);g.fillStyle=t.col;g.fillText(t.t,t.x,t.y)});g.globalAlpha=1;
if(FL>0){g.fillStyle='rgba(255,255,255,'+FL*.6+')';g.fillRect(0,0,CW,CH_)}g.restore()}
function draw_team(){}
// ---------- gacha (ข้อมูลอัตรา/ราคาอยู่ใน js/chars.js) ----------
const RORD=['SSRP','SSR','SR','R'];
/* สุ่มระดับก่อน (มี pity เดิม) แล้วเลือกตัวละครในระดับนั้น ถ้าไม่มีตัวละครระดับนั้น ลดระดับลงจนเจอ */
function roll(force){S.pity++;let r=Math.random()*100,acc=0,rar='R';for(const k of RORD){acc+=RATES[k];if(r<acc){rar=k;break}}
if(S.pity>=PITY)rar='SSRP';if(rar=='SSRP')S.pity=0;if(force&&force.rar)rar=force.rar;
if(force&&force.id!=null&&CH[force.id])return CH[force.id];
for(let i=RORD.indexOf(rar);i<RORD.length;i++){const p=CH.filter(c=>c.r==RORD[i]);if(p.length)return p[Math.floor(Math.random()*p.length)]}return CH[0]}
function idx(){}
/* สุ่ม n ครั้ง: หักเพชร ตัดสินผล และบันทึกทันที คืนค่า [{c,tag,isNew}] (null ถ้าเพชรไม่พอ) */
function pull(n,force){const cost=n==10?COST10:COST1;if(!(S.gems>=cost)){toast('💎 เพชรไม่พอ! ต้องใช้ '+cost+' เพชร');return null}S.gems-=cost;const res=[];
for(let i=0;i<n;i++){let c=roll(force);if(n==10&&i==9&&!res.some(x=>x.c.r!='R')&&c.r=='R'){const p=CH.filter(x=>x.r=='SR');if(p.length)c=p[Math.floor(Math.random()*p.length)]}
const o=S.own[c.id]||0;let tag='NEW';if(o){S.shards=S.shards||{};S.shards[c.id]=(S.shards[c.id]||0)+SHARD_DUP;tag='+'+SHARD_DUP+' เศษ'}else S.own[c.id]=1;res.push({c,tag,isNew:!o})}
if(!S.tut)S.tut=1;commit();hud();return res}
// ---------- events ----------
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
const name='PixelHeroes_Backup_'+stamp()+'.json',body={app:'PixelHeroes',key:'phero5',version:SCHEMA,exportedAt:new Date().toISOString(),checksum:fnv(canon(S)),data:S};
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
function tut(){} // ระบบสอนเล่นถูกนำออก
function startGame(){if(ACTIVE)return;ACTIVE=true;startWave();tut();requestAnimationFrame(loop)}
