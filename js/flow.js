/* ===== GameFlow: ตัวควบคุมสถานะ TITLE → LOADING → GAME =====
   - TITLE   : หน้า Title (Login/Register หรือปุ่มเริ่มเกมเมื่อ Login แล้ว) ยังไม่โหลดระบบเกม (game.js) ไม่แตะเซฟ
   - LOADING : ตรวจบัญชี → โหลดไฟล์เกม → โหลดเซฟจาก Firestore → ตรวจข้อมูล → เตรียมสไปรต์ → เปิดเกม
               (Progress Bar = ความคืบหน้าของขั้นตอนจริง ไม่สุ่ม)
   - GAME    : เปิดหน้าเกมเดิม เริ่มต่อสู้ และ Auto Save (ในเครื่อง + คลาวด์)
   ปุ่มเริ่มเกม/การเข้าสู่ระบบ ข้ามขั้นตอนตรวจบัญชีและโหลดเซฟไม่ได้ */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const STEPS=[
  {id:'auth',w:10,label:'ตรวจสอบบัญชี'},
  {id:'script',w:25,label:'โหลดไฟล์เกม'},
  {id:'cloud',w:25,label:'โหลดเซฟจากคลาวด์'},
  {id:'check',w:10,label:'ตรวจสอบข้อมูลผู้เล่น'},
  {id:'sprites',w:20,label:'เตรียมตัวละคร'},
  {id:'begin',w:10,label:'เปิดหน้าเกม'}];
const IDX=id=>STEPS.findIndex(s=>s.id===id);
let state='title',busy=false,gameLoaded=false,loadedUid=null,offline=false,idx=0,frac=0,notes=[];
const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
class FlowError extends Error{constructor(msg,kind){super(msg);this.kind=kind||'error'}}
function render(){
  const tot=STEPS.reduce((a,s)=>a+s.w,0);let p=0;STEPS.forEach((s,i)=>{if(i<idx)p+=s.w;else if(i===idx)p+=s.w*frac});
  const pct=Math.max(0,Math.min(100,Math.round(p/tot*100)));
  $('lFill').style.width=pct+'%';$('lPct').textContent=pct+'%';
  $('lSteps').innerHTML='';STEPS.forEach((s,i)=>{const li=document.createElement('li');li.textContent=(i<idx?'✓ ':i===idx?'▶ ':'○ ')+s.label;li.className=i<idx?'done':i===idx?'cur':'';$('lSteps').appendChild(li)});
  if(idx<STEPS.length)$('lStatus').textContent=STEPS[idx].label+'...'}
function loadScript(src){return new Promise((res,rej)=>{
  const old=document.querySelector('script[data-game]');if(old)old.remove();
  const s=document.createElement('script');s.src=src;s.async=true;s.dataset.game='1';
  const t=setTimeout(()=>{s.remove();rej(new FlowError('โหลดไฟล์เกมนานเกินไป ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่','net'))},20000);
  s.onload=()=>{clearTimeout(t);res()};
  s.onerror=()=>{clearTimeout(t);s.remove();rej(new FlowError('โหลดไฟล์เกมไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่','net'))};
  document.head.appendChild(s)})}
const netCode=c=>/network|unavailable|deadline|cancelled|resource-exhausted|aborted/.test(c||'')||!navigator.onLine;
const RUN={
  async auth(){
    if(offline)return;
    const u=window.Auth&&Auth.user;if(!u)throw new FlowError('ยังไม่ได้เข้าสู่ระบบ','noauth');
    try{await window.__FB.verifySession()}catch(e){
      const c=(e&&e.code)||'';
      if(netCode(c))throw new FlowError('ตรวจสอบบัญชีไม่ได้ เพราะเชื่อมต่ออินเทอร์เน็ตไม่ได้','net');
      if(/token-expired|user-disabled|user-not-found|invalid-user-token|no-current-user/.test(c)){try{await window.__FB.signOut()}catch(_){}throw new FlowError('เซสชันของบัญชีนี้ใช้ไม่ได้แล้ว กรุณาเข้าสู่ระบบอีกครั้ง','noauth')}
      throw new FlowError('ตรวจสอบบัญชีไม่สำเร็จ ('+(c||'unknown')+')','net')}},
  async script(){
    const u=Auth.user;if(!u)throw new FlowError('ยังไม่ได้เข้าสู่ระบบ','noauth');
    if(gameLoaded){if(loadedUid!==u.uid){location.reload();return}return}
    window.PH_SAVE_KEY='phero5_u_'+u.uid; // เซฟในเครื่องแยกตามผู้เล่น
    await loadScript('js/game.js?v=8.7');await loadScript('js/gameui.js?v=8.7');await loadScript('js/gacha.js?v=8.7');await loadScript('js/items.js?v=8.7');await loadScript('js/mail.js?v=8.7');await loadScript('js/quest.js?v=8.7');
    if(typeof startGame!=='function'||typeof loadSave!=='function')throw new FlowError('ไฟล์เกมโหลดแล้วแต่ทำงานไม่ครบ (ระบบเกมไม่พร้อม)','broken');
    gameLoaded=true;loadedUid=u.uid},
  async cloud(){
    const uid=Auth.user&&Auth.user.uid;if(!uid)throw new FlowError('ยังไม่ได้เข้าสู่ระบบ','noauth');
    if(offline){if(!CloudSave.resumeOffline(uid))throw new FlowError('ไม่มีสำเนาเซฟของบัญชีนี้ในเครื่องสำหรับเล่นออฟไลน์','nolocal');notes.push('กำลังเล่นด้วยสำเนาในเครื่อง ยังไม่ได้ซิงค์กับคลาวด์');return}
    try{const r=await CloudSave.reconcile(uid);(r.notes||[]).forEach(n=>notes.push(n))}
    catch(e){const c=(e&&e.code)||'';
      if(c==='permission-denied')throw new FlowError('ไม่มีสิทธิ์อ่านเซฟบนคลาวด์ (ตรวจสอบกฎ Firestore ใน Firebase Console) ระบบไม่ได้แก้ไขเซฟของคุณ','denied');
      if(c==='ph/bad-save')throw new FlowError(e.message+' เซฟบนคลาวด์ไม่ถูกแก้ไข','badsave');
      if(c==='ph/uid-mismatch'||c==='unauthenticated'||c.indexOf('auth/')===0)throw new FlowError('ยืนยันบัญชีไม่ได้ กรุณาเข้าสู่ระบบอีกครั้ง','noauth');
      if(netCode(c))throw new FlowError('โหลดเซฟจากคลาวด์ไม่สำเร็จ เพราะเชื่อมต่อไม่ได้ ระบบไม่ได้เขียนอะไรทับเซฟของคุณ','net');
      throw new FlowError('โหลดเซฟจากคลาวด์ไม่สำเร็จ ('+(c||'unknown')+') ระบบไม่ได้เขียนอะไรทับเซฟของคุณ','cloud')}},
  async check(){
    if(SAVE_LOCK&&LOCKKIND==='corrupt')throw new FlowError('พบเซฟในเครื่องที่อ่านไม่ได้ ระบบเก็บสำเนาไว้แล้วและยังไม่แตะเซฟเดิม','corrupt');
    if(typeof S==='undefined'||!S)throw new FlowError('อ่านข้อมูลเซฟไม่สำเร็จ','check');
    if(LOADMSG)notes.push(LOADMSG);
    const r=normalize(S,false);if(r.err)throw new FlowError('ข้อมูลผู้เล่นไม่ถูกต้อง: '+r.err,'check');
    if(r.warns&&r.warns.length)notes.push(r.warns.join(' / '));
    if(S.team.some(i=>i!=null&&!CH[i])){S.team=S.team.map(i=>i!=null&&CH[i]?i:null)}},
  async sprites(){
    // โหลดภาพตัวละคร/เอฟเฟกต์/UI ทั้งหมดล่วงหน้า (ไฟล์หาย → แจ้งเป็นภาษาไทย)
    if(typeof preloadAll!=='function')throw new FlowError('ไฟล์เกมบางไฟล์ยังเป็นเวอร์ชันเก่า (js/sprites.js / js/chars.js / assets1/manifest.js) กรุณาอัปโหลดให้ครบแล้วรีเฟรชหน้า','sprites');
    try{await preloadAll(p=>{frac=p;render()})}catch(e){throw new FlowError(e.message||'โหลดไฟล์ภาพของเกมไม่สำเร็จ','sprites')}},
  async begin(){
    const uid=Auth.user.uid;
    $('loadRoot').classList.add('hidden');document.body.classList.remove('title-mode');
    state='game';CloudSave.start(uid);startGame();
    if(notes.length&&typeof toast==='function')toast('ℹ️ '+notes.join('<br>').slice(0,240))}
};
function showErr(e){
  $('lStatus').textContent='เกิดข้อผิดพลาด';$('lErr').classList.remove('hidden');$('lErrMsg').textContent=e.message||'เกิดข้อผิดพลาด';
  const box=$('lErrBtns');box.innerHTML='';
  const add=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{$('lErr').classList.add('hidden');fn()};box.appendChild(b)};
  const uid=window.Auth&&Auth.user&&Auth.user.uid;
  const hasLocal=()=>{try{return !!uid&&localStorage.getItem('phero5_u_'+uid)!==null}catch(_){return false}};
  if(e.kind==='noauth'){add('กลับหน้า Title',toTitle);return}
  if(e.kind==='corrupt'){
    const src=typeof recoverySource==='function'?recoverySource():null;
    if(src)add('กู้คืนจาก'+src.from,()=>{try{recoverNow();notes.push('กู้คืนเซฟจาก'+src.from+'แล้ว')}catch(x){}run(IDX('check'))});
    add('กลับหน้า Title',toTitle);return}
  add('ลองอีกครั้ง',()=>run(offline&&IDX(STEPS[idx].id)<IDX('script')?IDX('script'):idx));
  if(e.kind==='net'&&hasLocal())add('เล่นต่อด้วยสำเนาในเครื่อง (ยังไม่ซิงค์)',()=>{offline=true;run(IDX('script'))});
  add('กลับหน้า Title',toTitle)}
async function run(from){
  state='loading';
  for(let i=from;i<STEPS.length;i++){
    idx=i;frac=0;render();
    try{await RUN[STEPS[i].id]();frac=1;render()}catch(e){showErr(e);return}
  }}
function toTitle(){busy=false;offline=false;state='title';$('loadRoot').classList.add('hidden');$('lErr').classList.add('hidden');$('startBtn').disabled=false;Title.show()}
function start(){
  if(busy||state!=='title')return;
  if(!window.Auth||!Auth.user){if(window.Auth)Auth.promptLogin();return} // ต้อง Login ก่อนเสมอ
  busy=true;$('startBtn').disabled=true;notes=[];offline=false;
  Title.setCheer(true);Title.chime();Title.flash();
  setTimeout(()=>{Title.hide();$('loadRoot').classList.remove('hidden');$('lErr').classList.add('hidden');run(0)},420)}
window.GameFlow={start,toTitle,get state(){return state},get loadedUid(){return loadedUid}};
})();
