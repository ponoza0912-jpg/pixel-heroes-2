/* ===== Cloud Save Manager (Cloud Firestore: players/{uid}/saves/main) =====
   เอกสาร = { saveData: {...ข้อมูลเกม}, updatedAt: serverTimestamp() }
   - เกมยังบันทึกลง localStorage แยกตามผู้เล่น (phero4_u_<uid>) เป็นสำเนาใช้งาน/ออฟไลน์ ส่วนคลาวด์เป็นชั้นซิงค์
   - เขียนด้วย transaction แบบ compare-and-swap: ถ้าคลาวด์ถูกอุปกรณ์อื่นเปลี่ยนไปแล้ว จะไม่เขียนทับเงียบ ๆ
     แต่เลือกชุดที่ "ความคืบหน้ามากกว่า" ให้อัตโนมัติ (ไม่ถามผู้เล่น) และสำรองอีกชุดไว้ในเครื่องเสมอ
   - โหลดคลาวด์ไม่สำเร็จ = ไม่เขียนอะไรเลย (ไม่สร้างเซฟเริ่มต้นทับ) · ไม่ส่งข้อมูลว่างทับเซฟที่มีความคืบหน้า */
(function(){
'use strict';
const T={DEBOUNCE:2000,MAXWAIT:8000,VERIFY_RETRY:30000,BACKOFF:[2000,5000,15000,30000]};
const CS={uid:null,active:false,verified:false,verifying:false,pending:false,inflight:false,again:false,lastHash:null,fails:0,timer:null,retry:null,vtimer:null,firstAt:0,blocked:null,status:'idle',listening:false,cloudHad:false,notes:[]};
const FB=()=>window.__FB;
const prog=d=>!!(d&&d.own&&Object.keys(d.own).length);
/* แฮชของ "เซฟหลัง normalize" — เทียบเซฟในเครื่องกับคลาวด์ด้วยรูปแบบเดียวกันเสมอ
   (เดิมเทียบแบบดิบ: เช่น เศษเหลือ 0 หลังอัพดาว ในเครื่องยังมี key แต่ฝั่งคลาวด์ถูกตัดทิ้ง → ขึ้นว่าเซฟไม่ตรงกันทั้งที่เล่นเครื่องเดียว) */
const H=d=>{const n=d&&typeof d==='object'?normalize(d,false):null;return fnv(canon(n&&n.data?n.data:d))};
const clone=o=>JSON.parse(JSON.stringify(o));
const mk=()=>'phero5_cm_'+CS.uid;
const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const persist=()=>{try{localStorage.setItem(mk(),JSON.stringify({lastHash:CS.lastHash,pending:CS.pending,t:Date.now()}))}catch(e){}};
const coded=(code,msg)=>Object.assign(new Error(msg||code),{code});
const uidOk=()=>{const u=FB()&&FB().currentUser();return !!(u&&CS.uid&&u.uid===CS.uid)};
function normCloud(raw){if(raw===undefined||raw===null)return{err:'ไม่มี saveData'};if(typeof raw!=='object'||Array.isArray(raw))return{err:'saveData ไม่ใช่ Map'};const r=normalize(raw,false);return r.err?{err:r.err}:{data:r.data,fixed:r.fixed||[]}}
const hashN=cur=>{const n=normCloud(cur);return n.data?H(n.data):null};
function backupExtra(d,why){try{const a=getBk();a.unshift({t:new Date().toISOString(),why,code:enc(d)});a.length=Math.min(a.length,6);localStorage.setItem(BKK,JSON.stringify(a));return true}catch(e){return false}}
function legacyProgress(){return null;/* เซฟรุ่นเก่า (ตัวละครชุดเดิม) ไม่นำมาใช้แล้ว */try{if(SV==='phero4')return null;const raw=localStorage.getItem('phero4');if(raw===null)return null;const r=normalize(JSON.parse(raw),false);return(!r.err&&hasProgress(r.data))?r.data:null}catch(e){return null}}
function setStatus(k,detail){
  CS.status=k;const t=new Date().toLocaleTimeString('th-TH');
  const m={saving:['☁️ กำลังบันทึกขึ้นคลาวด์…',''],pending:['☁️ มีข้อมูลใหม่ รอบันทึกขึ้นคลาวด์…',''],saved:['☁️ บันทึกขึ้นคลาวด์แล้ว · '+t,''],
    failed:['⚠️ บันทึกขึ้นคลาวด์ไม่สำเร็จ'+(detail?' ('+detail+')':'')+' · กำลังลองใหม่','err'],offline:['📴 ออฟไลน์ · เก็บในเครื่องไว้ก่อน จะส่งเมื่อกลับมาออนไลน์','warn'],
    unverified:['📴 เล่นด้วยสำเนาในเครื่อง · ยังไม่ได้ยืนยันกับคลาวด์ จึงยังไม่ส่งข้อมูลขึ้นคลาวด์','warn'],denied:['⛔ ไม่มีสิทธิ์บันทึกขึ้นคลาวด์ (ตรวจสอบกฎ Firestore)','err'],
    empty:['⛔ ไม่ส่งข้อมูลว่างทับเซฟบนคลาวด์','err'],session:['🔒 เซสชันหมดอายุ · เข้าสู่ระบบใหม่เพื่อซิงค์','err'],idle:['☁️ คลาวด์พร้อมใช้งาน','']}[k]||[k,''];
  const e=document.getElementById('cloudst');if(e){e.className='asv '+m[1];e.textContent=m[0]}
  const s=document.getElementById('setCloud');if(s)s.textContent=m[0].replace(/^[^\s]+\s/,'')}
const box=(label,d)=>'<div style="margin:6px 0;padding:8px;border:2px solid #6a5acd;border-radius:8px;font-size:12px;line-height:1.7"><b>'+label+'</b><br>'+sum(d)+'</div>';
/* ความคืบหน้า (เทียบทีละข้อ): ด่านสูงสุด → จำนวนตัวละคร → ดาวรวม → เลเวลรวม → XP รวม → เศษรวม → เพชร */
const sumv=o=>Object.values(o||{}).reduce((a,v)=>a+(+v||0),0);
const score=d=>[d.best||0,Object.keys(d.own||{}).length,sumv(d.own),sumv(d.lv),sumv(d.xp),sumv(d.shards),d.gems||0];
function better(a,b){const x=score(a),y=score(b);for(let i=0;i<x.length;i++){if(x[i]!==y[i])return x[i]>y[i]}return false}
/* เซฟในเครื่องกับคลาวด์ไม่ตรงกัน (เล่นพร้อมกันหลายเครื่อง/หลายแท็บ): เลือกชุดที่คืบหน้ามากกว่าอัตโนมัติ ไม่ขึ้นกล่องถาม */
async function conflict(localD,cloudD){
  if(prog(localD)&&better(localD,cloudD)){backupExtra(cloudD,'สำเนาคลาวด์ก่อนถูกเขียนทับ (ซิงค์อัตโนมัติ)');return 'local'}
  if(prog(localD))backupExtra(localD,'เซฟในเครื่องก่อนใช้ข้อมูลคลาวด์ (ซิงค์อัตโนมัติ)');setWorking(cloudD);
  if(window.toast&&prog(localD))window.toast('☁️ ซิงค์เซฟล่าสุดจากอุปกรณ์อื่นแล้ว');return 'cloud'}
async function askAdopt(d){
  const v=await PHDialog.choose({title:'พบเซฟเดิมในเครื่องนี้',html:'<p>บัญชีนี้ยังไม่มีเซฟบนคลาวด์ ต้องการนำเซฟเดิมที่เล่นไว้ในเครื่องนี้ขึ้นบัญชีหรือไม่? (เซฟเดิมในเครื่องจะไม่ถูกลบ)</p>'+box('📱 เซฟเดิมในเครื่อง',d),
    buttons:[{v:true,label:'นำเซฟเดิมขึ้นบัญชีนี้ (แนะนำ)'},{v:false,label:'เริ่มบัญชีใหม่ (ไม่ใช้เซฟเดิม)'}]});
  return v===true}
/* โหลดเซฟจากคลาวด์แล้วตัดสินใจว่าจะใช้ชุดไหน (ล้มเหลว = โยน error ออกไป โดยไม่เขียนอะไรทั้งสิ้น) */
async function reconcile(uid){
  CS.uid=uid;CS.verified=false;CS.blocked=null;CS.notes=[];
  if(!uidOk())throw coded('ph/uid-mismatch','บัญชีไม่ตรงกัน');
  for(let attempt=0;attempt<3;attempt++){
    const res=await FB().loadSave(uid);
    if(!uidOk())throw coded('ph/uid-mismatch','บัญชีไม่ตรงกัน');
    const workingOk=!(SAVE_LOCK&&LOCKKIND==='corrupt'),hasRaw=workingOk&&lastRaw!==null,meta=rd(mk());
    let pending=false,lastHash=null,had=false;
    if(res.exists&&!(res.saveData&&res.saveData.v===SCHEMA)){
      // เซฟบนคลาวด์เป็นโครงสร้างรุ่นเก่า (ตัวละครชุดเดิม) → ไม่นำกลับมา เริ่มเซฟใหม่แล้วเขียนทับ
      const c=normCloud(res.saveData);lastHash=c.data?H(c.data):null;had=false;pending=true;
      if(!workingOk||!(S&&S.v===SCHEMA))setWorking(fresh());
      CS.notes.push('พบเซฟรุ่นเก่าบนคลาวด์ (ตัวละครชุดเดิม) ระบบเริ่มเซฟใหม่ให้และจะบันทึกทับ');
    }else if(res.exists){
      const c=normCloud(res.saveData);
      if(c.err)throw coded('ph/bad-save','ข้อมูลเซฟบนคลาวด์ผิดรูปแบบ ('+c.err+') ระบบจึงไม่เขียนทับ');
      const cloud=c.data,ch=H(cloud);lastHash=ch;had=prog(cloud);
      if(c.fixed.length)CS.notes.push('ปรับค่าที่ผิดปกติในเซฟคลาวด์: '+c.fixed.join(', '));
      if(!workingOk){setWorking(cloud)}
      else if(H(S)===ch){}
      else if(!prog(S)&&!(meta&&meta.pending)){setWorking(cloud)}
      else if(meta&&meta.lastHash===ch){pending=true}
      else if(meta&&!meta.pending&&had){if(prog(S))backupExtra(S,'เซฟในเครื่องก่อนรับข้อมูลจากอุปกรณ์อื่น');setWorking(cloud)}
      else{const v=await conflict(S,cloud);if(v==='local')pending=true}
    }else{
      const needInit=!workingOk||!prog(S);
      if(needInit){
        const lg=!hasRaw?legacyProgress():null;
        if(lg&&await askAdopt(lg)){setWorking(lg);pending=true;lastHash=null}
        else{
          if(!workingOk)setWorking(fresh());
          const init=clone(S),r=await FB().createSaveIfMissing(uid,init); // สร้างเซฟเริ่มต้นเฉพาะเมื่อยืนยันแล้วว่ายังไม่มีเอกสาร
          if(!r.created)continue;                                         // มีเอกสารเกิดขึ้นระหว่างนั้น → โหลดใหม่ ไม่เขียนทับ
          lastHash=H(init);had=prog(init)}
      }else{pending=true;lastHash=null}
    }
    CS.lastHash=lastHash;CS.pending=pending;CS.cloudHad=had;CS.verified=true;persist();
    return{pending,notes:CS.notes}}
  throw coded('ph/race','ไม่สามารถสร้างเซฟได้ในขณะนี้ ลองใหม่')}
/* ออฟไลน์ตอนเข้าเกม: ใช้สำเนาของบัญชีนี้ในเครื่อง (ผู้เล่นเลือกเอง) โดยไม่ส่งขึ้นคลาวด์จนกว่าจะยืนยันได้ */
function resumeOffline(uid){
  CS.uid=uid;CS.verified=false;CS.blocked=null;const m=rd(mk());CS.lastHash=m?m.lastHash:null;CS.pending=true;
  return !(SAVE_LOCK&&LOCKKIND==='corrupt')&&lastRaw!==null}
function schedule(ms){clearTimeout(CS.timer);CS.timer=setTimeout(()=>push(),ms)}
function notify(){
  if(!CS.active)return;
  if(!CS.pending){CS.pending=true;if(CS.verified)persist()}
  if(!CS.verified){setStatus('unverified');return}
  if(!CS.firstAt)CS.firstAt=Date.now();
  setStatus(navigator.onLine?'pending':'offline');
  schedule(Math.max(0,Math.min(T.DEBOUNCE,T.MAXWAIT-(Date.now()-CS.firstAt))))}
async function push(){
  if(!CS.active||!CS.verified||CS.blocked)return;
  if(CS.inflight){CS.again=true;return}
  if(!uidOk()){CS.blocked='session';setStatus('session');if(window.Auth)Auth.sessionLost();return}
  const h=H(S);
  if(!CS.pending&&h===CS.lastHash){setStatus('saved');return}
  if(!navigator.onLine){setStatus('offline');return}
  if(!prog(S)&&CS.cloudHad){setStatus('empty');return}
  CS.inflight=true;setStatus('saving');
  try{
    const snap=clone(S),sh=H(snap);
    const r=await FB().writeSave(CS.uid,snap,cur=>cur===null||cur===undefined||hashN(cur)===CS.lastHash||hashN(cur)===sh);
    if(r.conflict){
      const c=normCloud(r.saveData);if(c.err)throw coded('ph/bad-save','ข้อมูลเซฟบนคลาวด์ผิดรูปแบบ');
      const v=await conflict(S,c.data);CS.lastHash=H(c.data);CS.cloudHad=prog(c.data);
      if(v==='cloud'){CS.pending=false;persist();setStatus('saved')}else{CS.pending=true;persist();schedule(100)}
      return}
    CS.lastHash=sh;CS.cloudHad=prog(snap);CS.fails=0;CS.firstAt=0;
    CS.pending=H(S)!==sh;persist();setStatus(CS.pending?'pending':'saved');
    if(CS.pending)schedule(800);
  }catch(e){onErr(e)}
  finally{CS.inflight=false;if(CS.again){CS.again=false;schedule(500)}}}
function onErr(e){
  const c=(e&&e.code)||'';
  if(c==='permission-denied'){CS.blocked='denied';setStatus('denied');return}
  if(c==='unauthenticated'||c==='ph/uid-mismatch'||c.indexOf('auth/')===0){CS.blocked='session';setStatus('session');if(window.Auth)Auth.sessionLost();return}
  if(c==='ph/bad-save'){CS.blocked='denied';setStatus('denied');return}
  CS.fails++;setStatus(navigator.onLine?'failed':'offline',c.replace(/^.*\//,''));
  clearTimeout(CS.retry);CS.retry=setTimeout(()=>push(),T.BACKOFF[Math.min(CS.fails-1,T.BACKOFF.length-1)])}
async function tryVerify(){
  if(!CS.active||CS.verified||CS.verifying||!navigator.onLine||!uidOk())return;
  CS.verifying=true;
  try{await reconcile(CS.uid);setStatus(CS.pending?'pending':'saved');if(CS.pending)schedule(100)}
  catch(e){clearTimeout(CS.vtimer);CS.vtimer=setTimeout(tryVerify,T.VERIFY_RETRY)}
  finally{CS.verifying=false}}
function start(uid){
  CS.uid=uid;CS.active=true;CS.blocked=null;
  if(!CS.listening){CS.listening=true;
    addEventListener('online',()=>{if(!CS.active)return;if(CS.verified)push();else tryVerify()});
    addEventListener('offline',()=>{if(CS.active)setStatus(CS.verified?'offline':'unverified')});
    document.addEventListener('visibilitychange',()=>{if(CS.active&&document.visibilityState==='visible'&&CS.verified&&CS.pending)push()})}
  if(CS.verified){setStatus(CS.pending?(navigator.onLine?'pending':'offline'):'saved');if(CS.pending)schedule(300)}
  else{setStatus('unverified');clearTimeout(CS.vtimer);CS.vtimer=setTimeout(tryVerify,5000)}}
function stop(){CS.active=false;clearTimeout(CS.timer);clearTimeout(CS.retry);clearTimeout(CS.vtimer);if(CS.uid&&CS.verified)persist()}
function flushNow(){if(CS.active&&CS.verified&&!CS.blocked&&(CS.pending||H(S)!==CS.lastHash))push()}
async function flushAndWait(ms){
  const t0=Date.now();clearTimeout(CS.timer);
  if(CS.verified)await push();
  while((CS.pending||CS.inflight)&&CS.verified&&Date.now()-t0<ms&&navigator.onLine&&!CS.blocked)await new Promise(r=>setTimeout(r,150));
  return !CS.pending||!CS.verified&&!prog(S)}
window.CloudSave={reconcile,resumeOffline,start,stop,notify,flushNow,flushAndWait,
  get active(){return CS.active},get pending(){return CS.pending},get verified(){return CS.verified},get status(){return CS.status},get notes(){return CS.notes},_state:CS};
})();
