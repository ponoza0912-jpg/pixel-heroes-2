// SDK จำลองสำหรับทดสอบเท่านั้น: Firestore + ตัวตรวจ "กฎความปลอดภัย" แบบเดียวกับ firestore.rules
const flags=()=>window.__fbflags||(window.__fbflags={});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fsErr=code=>Object.assign(new Error('Firestore: '+code),{code});
const rd=()=>{try{return JSON.parse(localStorage.getItem('__fbm_fs')||'{}')}catch(e){return{}}};
const wr=o=>localStorage.setItem('__fbm_fs',JSON.stringify(o));
const authUid=()=>{const raw=localStorage.getItem('__fbm_cur')||sessionStorage.getItem('__fbm_cur');return raw?JSON.parse(raw).uid:null};
const isMap=o=>o&&typeof o==='object'&&!Array.isArray(o)&&!o.__ts;
export const getFirestore=app=>({app});
export const doc=(db,...segs)=>({path:segs.join('/'),segs});
export const serverTimestamp=()=>({__ts:true});
function rulesRead(ref){const uid=authUid(),s=ref.segs;if(!(uid&&s.length===4&&s[0]==='players'&&s[1]===uid&&s[2]==='saves'&&s[3]==='main'))throw fsErr('permission-denied')}
function rulesWrite(ref,data){rulesRead(ref);
  const k=Object.keys(data).sort().join(',');if(k!=='saveData,updatedAt')throw fsErr('permission-denied');
  const sd=data.saveData;if(!isMap(sd))throw fsErr('permission-denied');
  for(const f of['gems','wave','own','team'])if(!(f in sd))throw fsErr('permission-denied');
  if(typeof sd.gems!=='number'||!isMap(sd.own)||!Array.isArray(sd.team)||sd.team.length>4)throw fsErr('permission-denied');
  if(!(data.updatedAt&&data.updatedAt.__ts))throw fsErr('permission-denied')}
const snap=d=>({exists:()=>!!d,data:()=>d?JSON.parse(JSON.stringify(d)):undefined});
const bump=n=>{const c=parseInt(localStorage.getItem(n)||'0')+1;localStorage.setItem(n,String(c))};
export async function getDoc(ref){await sleep(flags().fsDelay||20);bump('__fbm_reads');const f=flags();if(f.fsNet)throw fsErr('unavailable');if(f.fsDeny)throw fsErr('permission-denied');rulesRead(ref);return snap(rd()[ref.path])}
export async function runTransaction(db,fn){
  await sleep(flags().fsDelay||20);const f=flags();if(f.fsNet)throw fsErr('unavailable');
  const writes=[],tx={async get(ref){if(f.fsDeny)throw fsErr('permission-denied');rulesRead(ref);return snap(rd()[ref.path])},set(ref,data){writes.push([ref,data])}};
  const result=await fn(tx);
  if(f.fsWriteFail)throw fsErr(f.fsWriteFail===true?'unavailable':f.fsWriteFail);
  for(const[ref,data]of writes){rulesWrite(ref,data);const all=rd();all[ref.path]={saveData:JSON.parse(JSON.stringify(data.saveData)),updatedAt:Date.now()};wr(all);bump('__fbm_writes')}
  return result}
