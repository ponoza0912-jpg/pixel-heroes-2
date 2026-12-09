// SDK จำลองสำหรับทดสอบเท่านั้น: เลียนแบบพฤติกรรม/รหัสข้อผิดพลาดของ Firebase Auth
const flags=()=>window.__fbflags||(window.__fbflags={});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class FbErr extends Error{constructor(code){super('Firebase: Error ('+code+').');this.code=code}}
const calls=n=>{const c=window.__fbcalls||(window.__fbcalls={});c[n]=(c[n]||0)+1;try{localStorage.setItem('__fbm_calls',JSON.stringify(c))}catch(e){}};
const users=()=>{try{return JSON.parse(localStorage.getItem('__fbm_users')||'{}')}catch(e){return{}}};
const putUsers=u=>localStorage.setItem('__fbm_users',JSON.stringify(u));
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e||'');
export const browserLocalPersistence={type:'LOCAL'},browserSessionPersistence={type:'SESSION'};
const listeners=[];let cur=null,auth=null;
function load(){const raw=localStorage.getItem('__fbm_cur')||sessionStorage.getItem('__fbm_cur');cur=raw?JSON.parse(raw):null}
function mkUser(r){return{uid:r.uid,email:r.email,displayName:r.displayName||null,providerData:[{providerId:r.provider}],
  async reload(){await sleep(5);if(flags().net)throw new FbErr('auth/network-request-failed');if(flags().revoked)throw new FbErr('auth/user-token-expired')}}}
export function getAuth(app){load();auth={app,languageCode:null,_persist:'LOCAL',get currentUser(){return cur?mkUser(cur):null}};window.__fbauth=auth;return auth}
export async function setPersistence(a,p){calls('setPersistence');a._persist=p.type}
export function onAuthStateChanged(a,cb){listeners.push(cb);setTimeout(()=>{load();cb(cur?mkUser(cur):null)},flags().authDelay||0);return()=>{}}
function setCur(rec){cur=rec;const s=JSON.stringify(rec);localStorage.removeItem('__fbm_cur');sessionStorage.removeItem('__fbm_cur');(auth._persist==='LOCAL'?localStorage:sessionStorage).setItem('__fbm_cur',s);listeners.forEach(l=>l(mkUser(rec)))}
export async function signInWithEmailAndPassword(a,email,pw){calls('signInEmail');await sleep(flags().signDelay||60);
  if(flags().net)throw new FbErr('auth/network-request-failed');if(!validEmail(email))throw new FbErr('auth/invalid-email');
  const u=users()[email.toLowerCase()];if(!u||u.password!==pw)throw new FbErr('auth/invalid-credential');if(flags().tooMany)throw new FbErr('auth/too-many-requests');setCur(u);return{user:mkUser(u)}}
export async function createUserWithEmailAndPassword(a,email,pw){calls('registerEmail');await sleep(flags().signDelay||60);
  if(flags().net)throw new FbErr('auth/network-request-failed');if(!validEmail(email))throw new FbErr('auth/invalid-email');if((pw||'').length<6)throw new FbErr('auth/weak-password');
  const all=users(),k=email.toLowerCase();if(all[k])throw new FbErr('auth/email-already-in-use');
  const rec={uid:'uid_'+Math.random().toString(36).slice(2,12),email:k,password:pw,provider:'password'};all[k]=rec;putUsers(all);setCur(rec);return{user:mkUser(rec)}}
export class GoogleAuthProvider{setCustomParameters(){}}
export async function signInWithPopup(a,prov){calls('signInGoogle');await sleep(flags().signDelay||60);const f=flags();if(f.googleErr)throw new FbErr(f.googleErr);
  const email=(f.googleEmail||'google.user@example.com').toLowerCase(),all=users();
  if(!all[email]||all[email].provider!=='google.com'){all[email]={uid:'g_'+btoa(email).replace(/[^a-z0-9]/gi,'').slice(0,12),email,displayName:'Google User',provider:'google.com'};putUsers(all)}
  setCur(all[email]);return{user:mkUser(all[email])}}
export async function sendPasswordResetEmail(a,email){calls('reset');await sleep(30);if(flags().net)throw new FbErr('auth/network-request-failed');if(!validEmail(email))throw new FbErr('auth/invalid-email');
  const m=JSON.parse(localStorage.getItem('__fbm_mails')||'[]');m.push(email);localStorage.setItem('__fbm_mails',JSON.stringify(m))}
export async function signOut(a){calls('signOut');cur=null;localStorage.removeItem('__fbm_cur');sessionStorage.removeItem('__fbm_cur');listeners.forEach(l=>l(null))}
