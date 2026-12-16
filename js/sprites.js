/* PIXEL HEROES — ตัวโหลดภาพ + ตัววาดอนิเมชันตัวละคร/เอฟเฟกต์จาก Atlas (แทนตัววาดสไปรต์แบบ procedural เดิม)
   ต้องโหลดหลัง assets1/manifest.js และ js/chars.js */
const CW=540;let CH_=960;/* พิกัดฉาก 9:16 — CH_ ปรับตามความสูงจอจริง (960–1200) */
const MF=window.MANIFEST||{chars:{},fx:{},portraits:{},ui:{}};
const IMG={};           // src → HTMLImageElement (โหลดเสร็จแล้ว)
const LOADING={};       // src → Promise
function loadImg(src){
  if(IMG[src])return Promise.resolve(IMG[src]);
  if(LOADING[src])return LOADING[src];
  return LOADING[src]=new Promise((res,rej)=>{const im=new Image();im.decoding='async';
    im.onload=()=>{IMG[src]=im;res(im)};
    im.onerror=()=>{delete LOADING[src];rej(Object.assign(new Error('โหลดไฟล์ภาพไม่สำเร็จ: '+src),{src}))};
    im.src=src})}
/* รายการไฟล์ทั้งหมดที่เกมต้องใช้ (ใช้ตอนโหลดก่อนเข้าเกม) */
function allAssets(){const s=new Set();
  Object.values(MF.chars).forEach(v=>s.add(v.atlas));Object.values(MF.fx).forEach(v=>s.add(v.src));
  Object.values(MF.portraits).forEach(v=>{s.add(v['256']);s.add(v['512'])});Object.values(MF.ui).forEach(v=>s.add(v.src));
  return [...s].filter(x=>!x.startsWith('assets4/')&&!x.startsWith('assets5/'))}   // ภาพบอส/เอฟเฟกต์บอส (assets4) โหลดตอนเข้าด่านบอสเท่านั้น
window.loadList=srcs=>Promise.all(srcs.map(s=>loadImg(s).catch(()=>{})))
/* โหลดทั้งหมด พร้อมรายงานความคืบหน้า onProgress(0..1); ไฟล์หาย → reject พร้อมข้อความภาษาไทย */
async function preloadAll(onProgress){const list=allAssets();let done=0;const miss=[];
  await Promise.all(list.map(src=>loadImg(src).catch(e=>{miss.push(src)}).then(()=>{done++;onProgress&&onProgress(done/list.length)})));
  if(miss.length)throw Object.assign(new Error('ไม่พบไฟล์ภาพของเกม '+miss.length+' ไฟล์ ('+miss.slice(0,3).join(', ')+(miss.length>3?' …':'')+') กรุณาอัปโหลดโฟลเดอร์ assets ให้ครบแล้วลองใหม่'),{code:'assets'});
  return list.length}
/* ---------- ตัวละคร ---------- */
const TINTS={};
// tint: null | 'enemy' | สี CSS rgba(...) — สร้างสำเนา atlas ที่ย้อมสีไว้ครั้งเดียว (ไม่ใช้ filter ต่อเฟรม)
function atlasOf(c,tint){const m=MF.chars[c.key];if(!m)return null;const im=IMG[m.atlas];if(!im){loadImg(m.atlas).catch(()=>{});return null}
  if(!tint)return im;const col=tint==='enemy'?'rgba(150,25,110,.34)':tint,k=c.key+'|'+col;
  if(TINTS[k])return TINTS[k];
  const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');
  x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=col;x.fillRect(0,0,cv.width,cv.height);
  return TINTS[k]=cv}
/* เลขเฟรมตามสถานะ/เวลา: idle วนลูป, attack/skill เล่นครั้งเดียวแล้วค้างเฟรมสุดท้าย */
function charFrame(c,state,t){const n=c.frames[state]||1,f=Math.floor(t*(c.fps[state]||8));return state==='idle'?f%n:Math.min(n-1,f)}
/* วาดตัวละคร: (x,y) = จุดเท้า (pivot 128,240), scale = ขนาดเทียบช่อง 256px, flip = หันซ้าย */
function drawChar(ctx,c,state,t,x,y,scale,flip,tint,frame){
  const m=MF.chars[c.key],a=atlasOf(c,tint);if(!m||!a)return false;
  const row=m.rows[state]?m.rows[state].row:0,f=frame!=null?frame:charFrame(c,state,t),C=m.cell;scale*=m.norm||1;  // norm = ปรับขนาดให้ทุกตัวดูใหญ่เท่ากัน
  ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
  ctx.drawImage(a,f*C,row*C,C,C,-m.pivot[0]*scale,-m.pivot[1]*scale,C*scale,C*scale);ctx.restore();return true}
/* ท่ายืนแบบนิ่ง (หน้าเมนู/โปรไฟล์/ตู้กาชา): ใช้ภาพยืนภาพแรกภาพเดียว + หายใจเบา ๆ (ยืดสูง ±1%) ไม่สลับเฟรม → ไม่สั่น ไม่เวียนหัว */
function drawCalm(ctx,c,t,x,y,scale,flip,tint){const k=1+.01*Math.sin(t*1.8);ctx.save();ctx.translate(x,y);ctx.scale(1,k);
  const r=drawChar(ctx,c,'idle',0,0,0,scale,flip,tint,0);ctx.restore();return r}
/* ความสูงตัวละครจริงในช่อง (ใช้วางแถบเลือด) ≈ 208px */
const BODY_H=208;
/* ---------- เอฟเฟกต์ ---------- */
function fxInfo(key){return MF.fx[key]}
// วาดเฟรมของแถบเอฟเฟกต์ที่ (x,y)=จุดยึด, s=สเกล, o:{rot,flip,alpha,blend}
function drawFx(ctx,key,frame,x,y,s,o){const m=MF.fx[key];if(!m)return;const im=IMG[m.src];if(!im){loadImg(m.src).catch(()=>{});return}
  o=o||{};const f=Math.max(0,Math.min(m.frames-1,frame|0));
  ctx.save();ctx.globalCompositeOperation=o.blend||m.blend;ctx.globalAlpha=o.alpha==null?1:o.alpha;ctx.translate(x,y);
  if(o.rot)ctx.rotate(o.rot);if(o.flip)ctx.scale(-1,1);
  ctx.drawImage(im,f*m.w,0,m.w,m.h,-m.anchor[0]*s,-m.anchor[1]*s,m.w*s,m.h*s);ctx.restore()}
/* ---------- ภาพเหมือน (DOM) ---------- */
const portraitURL=(c,big)=>big?c.portraitL:c.portrait;
const uiSrc=k=>MF.ui[k]?MF.ui[k].src:'';
/* โหลดล่วงหน้า atlas ตัวละครสำหรับหน้า Title (ไม่ต้องรอ Login) */
CH.forEach(c=>{const m=MF.chars[c.key];if(m)loadImg(m.atlas).catch(()=>{})});
