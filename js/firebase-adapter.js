/* ===== Firebase Adapter (ES Module) =====
   โหลด Firebase Modular SDK (v10.14.1) จาก CDN ของ Google แล้วเปิดเมธอดที่เกมใช้ผ่าน window.PHFB (Promise)
   ใช้เฉพาะ Authentication (Google / Email-Password) และ Cloud Firestore · ไม่มี Admin SDK / Service Account */
const SDK_VERSION='10.14.1';
const SDK='https://www.gstatic.com/firebasejs/'+SDK_VERSION+'/';
const firebaseConfig={
  apiKey:"AIzaSyB2XhdWIgE4g-_b_A554vmqZIjg4SG_pTA",
  authDomain:"pixel-heroes-ace94.firebaseapp.com",
  projectId:"pixel-heroes-ace94",
  storageBucket:"pixel-heroes-ace94.firebasestorage.app",
  messagingSenderId:"211236013933",
  appId:"1:211236013933:web:340c731d18cf7232e37c64",
  measurementId:"G-CS219FSH3J"
};
(async()=>{
  try{
    const [A,Au,F]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
    const app=A.initializeApp(firebaseConfig),auth=Au.getAuth(app),db=F.getFirestore(app);
    auth.languageCode='th';
    const pub=u=>u?{uid:u.uid,email:u.email||null,displayName:u.displayName||null,provider:((u.providerData&&u.providerData[0])||{}).providerId||'password'}:null;
    const codeErr=(code,msg)=>Object.assign(new Error(msg||code),{code});
    const assertUid=uid=>{const u=auth.currentUser;if(!u||!uid||u.uid!==uid)throw codeErr('ph/uid-mismatch','uid ไม่ตรงกับผู้ใช้ที่ล็อกอิน')};
    // เส้นทางข้อมูล: players/{uid}/saves/main  (uid มาจากผู้ใช้ที่ล็อกอินเท่านั้น)
    const saveRef=uid=>F.doc(db,'players',uid,'saves','main');
    const api={
      sdkVersion:SDK_VERSION,
      onAuth(cb){return Au.onAuthStateChanged(auth,u=>cb(pub(u)),e=>cb(null,e))},
      currentUser:()=>pub(auth.currentUser),
      async setRemember(remember){await Au.setPersistence(auth,remember?Au.browserLocalPersistence:Au.browserSessionPersistence)},
      async signInGoogle(){const p=new Au.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});const r=await Au.signInWithPopup(auth,p);return pub(r.user)},
      async signInEmail(email,pw){const r=await Au.signInWithEmailAndPassword(auth,email,pw);return pub(r.user)},
      async registerEmail(email,pw){const r=await Au.createUserWithEmailAndPassword(auth,email,pw);return pub(r.user)},
      async resetPassword(email){await Au.sendPasswordResetEmail(auth,email)},
      async signOut(){await Au.signOut(auth)},
      async verifySession(){const u=auth.currentUser;if(!u)throw codeErr('auth/no-current-user');await u.reload();return pub(auth.currentUser)},
      async loadSave(uid){assertUid(uid);const s=await F.getDoc(saveRef(uid));if(!s.exists())return{exists:false};const d=s.data()||{};return{exists:true,saveData:d.saveData}},
      // สร้างเซฟเริ่มต้น "เฉพาะเมื่อยังไม่มีเอกสาร" (transaction) ไม่เขียนทับของเดิม
      async createSaveIfMissing(uid,saveData){assertUid(uid);return F.runTransaction(db,async tx=>{const s=await tx.get(saveRef(uid));if(s.exists())return{created:false,saveData:(s.data()||{}).saveData};tx.set(saveRef(uid),{saveData,updatedAt:F.serverTimestamp()});return{created:true}})},
      // เขียนแบบ compare-and-swap: okFn(เอกสารปัจจุบัน|null) ต้องคืน true ถึงจะเขียน ไม่งั้นคืน conflict พร้อมข้อมูลปัจจุบัน
      async writeSave(uid,saveData,okFn){assertUid(uid);return F.runTransaction(db,async tx=>{const s=await tx.get(saveRef(uid));const cur=s.exists()?(s.data()||{}).saveData:null;
        if(!okFn(cur===undefined?null:cur))return{conflict:true,saveData:cur};tx.set(saveRef(uid),{saveData,updatedAt:F.serverTimestamp()});return{ok:true}})},
      /* ---- 8.4 จดหมาย/ของขวัญ: players/{uid}/mail/{id} (ส่วนตัว) · mail_all/{id} (ทุกคน) — สิทธิ์ตรวจโดย firestore.rules ---- */
      async mailList(uid){assertUid(uid);const rows=(q,scope)=>F.getDocs(q).then(r=>r.docs.map(d=>{const x=d.data()||{};delete x.createdAt;return Object.assign(x,{id:d.id,scope})}));
        const [me,all]=await Promise.all([rows(F.query(F.collection(db,'players',uid,'mail'),F.limit(50)),'me'),rows(F.query(F.collection(db,'mail_all'),F.limit(50)),'all')]);return me.concat(all)},
      async mailDelete(uid,id){assertUid(uid);await F.deleteDoc(F.doc(db,'players',uid,'mail',id))},
      async adminSend(target,mail){const col=target==='ALL'?F.collection(db,'mail_all'):F.collection(db,'players',target,'mail');
        const r=await F.addDoc(col,Object.assign({},mail,{createdAt:F.serverTimestamp()}));return r.id},
      async adminPeek(uid){const s=await F.getDoc(saveRef(uid));return s.exists()?(s.data()||{}).saveData||null:null},
      async adminListAll(){const r=await F.getDocs(F.query(F.collection(db,'mail_all'),F.limit(50)));return r.docs.map(d=>{const x=d.data()||{};delete x.createdAt;return Object.assign(x,{id:d.id})})},
      async adminDeleteAll(id){await F.deleteDoc(F.doc(db,'mail_all',id))}
    };
    window.__fbRes(api);
  }catch(e){window.__fbRej(e)}
})();
