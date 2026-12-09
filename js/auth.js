/* ===== Authentication Manager + UI (Firebase Authentication) =====
   วิธีเข้าสู่ระบบ: Google · Email/Password (สมัคร/เข้าสู่ระบบ) · ลืมรหัสผ่าน · ออกจากระบบ · จดจำการเข้าสู่ระบบ
   ไม่ใช้ Facebook / Anonymous · ใช้ Firebase UID เป็นตัวระบุผู้เล่น (ไม่ใช้อีเมลกำหนดตำแหน่งข้อมูล)
   สถานะ "เข้าสู่ระบบสำเร็จ" แสดงหลังจาก Firebase ตอบกลับจริงเท่านั้น (ไม่มี Demo/Mock) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let FB=null,user=null,state='checking',busy=false,tab='login',bootTimer=null;
const MSG={
 'auth/invalid-email':'รูปแบบอีเมลไม่ถูกต้อง','auth/user-disabled':'บัญชีนี้ถูกระงับการใช้งาน',
 'auth/user-not-found':'อีเมลหรือรหัสผ่านไม่ถูกต้อง','auth/wrong-password':'อีเมลหรือรหัสผ่านไม่ถูกต้อง','auth/invalid-credential':'อีเมลหรือรหัสผ่านไม่ถูกต้อง','auth/invalid-login-credentials':'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
 'auth/email-already-in-use':'อีเมลนี้ถูกใช้สมัครแล้ว ลองเข้าสู่ระบบแทน','auth/weak-password':'รหัสผ่านง่ายเกินไป (ต้องมีอย่างน้อย 6 ตัวอักษร)',
 'auth/too-many-requests':'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่','auth/network-request-failed':'เชื่อมต่อเครือข่ายไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่',
 'auth/popup-closed-by-user':'ปิดหน้าต่าง Google ก่อนเข้าสู่ระบบเสร็จ','auth/cancelled-popup-request':'ยกเลิกการเข้าสู่ระบบด้วย Google',
 'auth/popup-blocked':'เบราว์เซอร์บล็อกหน้าต่าง Google กรุณาอนุญาต Pop-up ของเว็บนี้แล้วลองใหม่',
 'auth/unauthorized-domain':'โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase (Authorized domains)','auth/operation-not-allowed':'ยังไม่ได้เปิดวิธีเข้าสู่ระบบนี้ใน Firebase Console',
 'auth/account-exists-with-different-credential':'อีเมลนี้สมัครด้วยวิธีอื่นไว้แล้ว','auth/user-token-expired':'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง'};
const errText=e=>MSG[e&&e.code]||'เกิดข้อผิดพลาด ('+((e&&e.code)||'unknown')+') ลองใหม่อีกครั้ง';
const isEmail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const label=u=>u?(u.email||u.displayName||('UID '+u.uid.slice(0,6)+'…')):'';
/* ---------- กล่องข้อความ/ตัวเลือก (ใช้ร่วมกับ CloudSave) ---------- */
let dq=Promise.resolve();
function dlg(o){dq=dq.then(()=>new Promise(res=>{$('dlgTitle').textContent=o.title||'';$('dlgBody').innerHTML=o.html||'';const b=$('dlgBtns');b.innerHTML='';
  (o.buttons||[{v:true,label:'ตกลง'}]).forEach(x=>{const bt=document.createElement('button');bt.type='button';bt.textContent=x.label;bt.onclick=()=>{$('dlg').classList.add('hidden');res(x.v)};b.appendChild(bt)});
  $('dlg').classList.remove('hidden')}));return dq}
window.PHDialog={choose:dlg};
/* ---------- แสดงสถานะ ---------- */
function showStatus(id,type,msg){const b=$(id);b.className='a-status '+type;b.textContent=msg}
function hideStatus(id){$(id).className='a-status hidden'}
function setBusy(on,which){busy=on;['googleAuthBtn','loginSubmitBtn','registerSubmitBtn','tabLoginBtn','tabRegisterBtn','forgotLink'].forEach(id=>{$(id).disabled=on});
  $('googleBtnSpinner').classList.toggle('hidden',!(on&&which==='google'));$('googleBtnIcon').classList.toggle('hidden',on&&which==='google');
  $('googleBtnText').textContent=on&&which==='google'?'กำลังเชื่อมต่อ Google...':'Continue with Google';
  $('loginBtnSpinner').classList.toggle('hidden',!(on&&which==='login'));$('loginBtnText').textContent=on&&which==='login'?'กำลังตรวจสอบ...':'▶ เข้าสู่ระบบ';
  $('registerBtnSpinner').classList.toggle('hidden',!(on&&which==='register'));$('registerBtnText').textContent=on&&which==='register'?'กำลังสร้างบัญชี...':'⚔ สร้างบัญชีใหม่'}
function switchTab(t){if(busy||tab===t)return;tab=t;hideStatus('authStatusBox');
  $('tabLoginBtn').classList.toggle('on',t==='login');$('tabRegisterBtn').classList.toggle('on',t==='register');
  $('loginForm').classList.toggle('hidden',t!=='login');$('registerForm').classList.toggle('hidden',t!=='register')}
/* ---------- แสดงผลตามสถานะ Auth ---------- */
function render(extra){
  $('authChecking').classList.toggle('hidden',!(state==='checking'||state==='error'));
  $('authPanel').classList.toggle('hidden',state!=='out');
  $('startPanel').classList.toggle('hidden',state!=='in');
  $('authRetryBtn').classList.toggle('hidden',state!=='error');
  document.querySelector('#authChecking .spin').classList.toggle('hidden',state==='error');
  if(state==='checking')$('authCheckText').textContent='กำลังตรวจสอบบัญชี...';
  if(state==='error')$('authCheckText').textContent=extra||'ตรวจสอบสถานะบัญชีไม่สำเร็จ';
  const chip=$('acctChip');chip.classList.toggle('hidden',!user);chip.textContent=user?'👤 '+label(user):'';
  $('startAcct').textContent=user?'บัญชี: '+label(user):''}
function onAuthState(u,err){
  clearTimeout(bootTimer);
  if(err){state='error';user=null;render('ตรวจสอบสถานะบัญชีไม่สำเร็จ ('+(err.code||'unknown')+')');return}
  if(u){
    if(window.GameFlow&&GameFlow.loadedUid&&GameFlow.loadedUid!==u.uid){location.reload();return} // เปลี่ยนบัญชี → เริ่มหน้าใหม่ ไม่ให้ข้อมูลปนกัน
    user=u;state='in';render();return}
  const was=user;user=null;state='out';render();
  if(was&&window.GameFlow&&GameFlow.state==='game')sessionLost()}
function sessionLost(){
  dlg({title:'ออกจากระบบแล้ว',html:'<p>เซสชันของคุณสิ้นสุดแล้ว ข้อมูลที่ยังไม่ได้ส่งขึ้นคลาวด์ถูกเก็บไว้ในเครื่องนี้ และจะส่งให้เมื่อเข้าสู่ระบบบัญชีเดิมอีกครั้ง</p>',buttons:[{v:1,label:'กลับหน้า Title'}]}).then(()=>{if(window.CloudSave)CloudSave.stop();location.reload()})}
function promptLogin(){state==='out'?(showStatus('authStatusBox','error','กรุณาเข้าสู่ระบบก่อนเริ่มเกม')):0}
/* ---------- การกระทำของปุ่ม ---------- */
async function afterSignIn(u){user=u;state='in';render();showStatus('authStatusBox','ok','เข้าสู่ระบบสำเร็จ กำลังโหลดเซฟ...');if(window.GameFlow)GameFlow.start()}
async function doGoogle(){
  if(busy||!FB)return;setBusy(true,'google');showStatus('authStatusBox','loading','กำลังเปิดหน้าต่าง Google Sign-In...');
  try{await FB.setRemember($('rememberMe').checked);const u=await FB.signInGoogle();await afterSignIn(u)}
  catch(e){showStatus('authStatusBox','error',errText(e))}
  finally{setBusy(false)}}
async function doLogin(ev){
  ev.preventDefault();if(busy||!FB)return;
  const email=$('loginEmail').value.trim(),pw=$('loginPassword').value;
  if(!isEmail(email)){showStatus('authStatusBox','error','กรุณากรอกรูปแบบอีเมล (Email) ให้ถูกต้อง');return}
  if(!pw){showStatus('authStatusBox','error','กรุณากรอกรหัสผ่าน');return}
  setBusy(true,'login');showStatus('authStatusBox','loading','กำลังตรวจสอบข้อมูลเข้าสู่ระบบ...');
  try{await FB.setRemember($('rememberMe').checked);const u=await FB.signInEmail(email,pw);$('loginPassword').value='';await afterSignIn(u)}
  catch(e){showStatus('authStatusBox','error',errText(e))}
  finally{setBusy(false)}}
async function doRegister(ev){
  ev.preventDefault();if(busy||!FB)return;
  const email=$('regEmail').value.trim(),pw=$('regPassword').value,cf=$('regConfirmPassword').value;
  if(!isEmail(email)){showStatus('authStatusBox','error','กรุณากรอกรูปแบบอีเมล (Email) ให้ถูกต้อง');return}
  if(!pw||pw.length<6){showStatus('authStatusBox','error','รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');return}
  if(pw!==cf){showStatus('authStatusBox','error','รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');return}
  setBusy(true,'register');showStatus('authStatusBox','loading','กำลังสร้างบัญชีผู้เล่นใหม่...');
  try{await FB.setRemember(true);const u=await FB.registerEmail(email,pw);$('regPassword').value='';$('regConfirmPassword').value='';await afterSignIn(u)}
  catch(e){showStatus('authStatusBox','error',errText(e))}
  finally{setBusy(false)}}
function openForgot(){hideStatus('forgotStatusBox');const v=$('loginEmail').value.trim();if(v)$('forgotEmail').value=v;$('forgotModal').classList.remove('hidden')}
function closeForgot(){$('forgotModal').classList.add('hidden')}
let fbusy=false;
async function doForgot(ev){
  ev.preventDefault();if(fbusy||!FB)return;
  const email=$('forgotEmail').value.trim();
  if(!isEmail(email)){showStatus('forgotStatusBox','error','กรุณากรอกอีเมลให้ถูกต้อง');return}
  fbusy=true;$('forgotSubmitBtn').disabled=true;$('forgotBtnSpinner').classList.remove('hidden');$('forgotBtnText').textContent='กำลังส่งคำขอ...';showStatus('forgotStatusBox','loading','กำลังส่งลิงก์รีเซ็ตรหัสผ่าน...');
  try{await FB.resetPassword(email);showStatus('forgotStatusBox','ok','ส่งคำขอแล้ว หากอีเมลนี้มีบัญชีอยู่ จะได้รับลิงก์ตั้งรหัสผ่านใหม่ (โปรดตรวจสอบกล่องจดหมายและสแปม)')}
  catch(e){if(e&&e.code==='auth/user-not-found')showStatus('forgotStatusBox','ok','ส่งคำขอแล้ว หากอีเมลนี้มีบัญชีอยู่ จะได้รับลิงก์ตั้งรหัสผ่านใหม่ (โปรดตรวจสอบกล่องจดหมายและสแปม)');else showStatus('forgotStatusBox','error',errText(e))}
  finally{fbusy=false;$('forgotSubmitBtn').disabled=false;$('forgotBtnSpinner').classList.add('hidden');$('forgotBtnText').textContent='ส่งลิงก์รีเซ็ตรหัสผ่าน'}}
/* ---------- ตั้งค่า / ออกจากระบบ ---------- */
function openSettings(){
  $('setAcct').textContent=user?label(user):'ยังไม่ได้เข้าสู่ระบบ';
  $('setCloud').textContent=(window.GameFlow&&GameFlow.state==='game')?($('cloudst').textContent.replace(/^[^\s]+\s/,'')):'-';
  $('setBackup').classList.toggle('hidden',!(window.GameFlow&&GameFlow.state==='game'));
  $('setLogout').classList.toggle('hidden',!user);
  if(window.Title)Title.paintSound();
  $('settingsModal').classList.remove('hidden')}
function closeSettings(){$('settingsModal').classList.add('hidden')}
async function logout(){
  closeSettings();
  const ok=await dlg({title:'ออกจากระบบ?',html:'<p>ระบบจะบันทึกข้อมูลล่าสุดขึ้นคลาวด์ก่อนออก แล้วกลับไปหน้า Title</p>',buttons:[{v:true,label:'ออกจากระบบ'},{v:false,label:'ยกเลิก'}]});
  if(!ok)return;
  if(window.CloudSave&&CloudSave.active){
    const synced=await CloudSave.flushAndWait(8000);
    if(!synced){const go=await dlg({title:'ยังบันทึกขึ้นคลาวด์ไม่สำเร็จ',html:'<p>ข้อมูลล่าสุดยังไม่ถูกส่งขึ้นคลาวด์ (อาจออฟไลน์) ถ้าออกตอนนี้ ข้อมูลจะถูกเก็บในเครื่องนี้ และส่งขึ้นคลาวด์เมื่อคุณเข้าสู่ระบบบัญชีเดิมบนเครื่องนี้อีกครั้ง</p>',buttons:[{v:false,label:'อยู่ต่อ'},{v:true,label:'ออกจากระบบอยู่ดี'}]});if(!go)return}
    CloudSave.stop()}
  try{await FB.signOut()}catch(e){}
  location.reload()}
/* ---------- เริ่มระบบ ---------- */
let wired=false;
function wire(){
  if(wired)return;wired=true;
  $('tabLoginBtn').addEventListener('click',()=>switchTab('login'));$('tabRegisterBtn').addEventListener('click',()=>switchTab('register'));
  $('googleAuthBtn').addEventListener('click',doGoogle);$('loginForm').addEventListener('submit',doLogin);$('registerForm').addEventListener('submit',doRegister);
  $('forgotLink').addEventListener('click',openForgot);$('forgotClose').addEventListener('click',closeForgot);$('forgotForm').addEventListener('submit',doForgot);
  document.querySelectorAll('[data-eye]').forEach(b=>b.addEventListener('click',()=>{const i=$(b.dataset.eye);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'👁':'🙈'}));
  $('settingsBtn').addEventListener('click',openSettings);$('bset').addEventListener('click',openSettings);$('setClose').addEventListener('click',closeSettings);
  $('setSound').addEventListener('click',()=>Title.toggleSound());$('setLogout').addEventListener('click',logout);
  $('setBackup').addEventListener('click',()=>{closeSettings();$('bv').click()});
  $('authRetryBtn').addEventListener('click',boot);
  addEventListener('keydown',e=>{if(e.key==='Escape'){closeForgot();closeSettings()}})}
async function boot(){
  wire();state='checking';render();
  try{FB=await window.PHFB;window.__FB=FB}catch(e){state='error';render('โหลดระบบ Firebase ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วกด "ลองใหม่"');return}
  bootTimer=setTimeout(()=>{if(state==='checking'){state='error';render('ตรวจสอบสถานะบัญชีนานเกินไป กด "ลองใหม่"')}},15000);
  try{FB.onAuth(onAuthState)}catch(e){state='error';render('เริ่มระบบบัญชีไม่สำเร็จ')}}
window.Auth={boot,logout,openSettings,promptLogin,sessionLost,get user(){return user},get state(){return state},get label(){return label(user)}};
})();
