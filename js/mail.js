/* ===== 8.4 จดหมาย/ของขวัญ + แผงแอดมิน =====
   - ผู้เล่น: กล่องจดหมาย (ปุ่ม 📬 หน้าเมนู) → กด "รับ" → ของเข้าเซฟ (บันทึกก่อน แล้วค่อยลบจดหมาย)
   - กันรับซ้ำ: จำรหัสจดหมายที่รับแล้วไว้ใน S.mailGot ('me:<id>' / 'all:<id>') — จดหมายถึงทุกคนลบไม่ได้ จึงใช้รายการนี้อย่างเดียว
   - แอดมิน (อีเมลใน ADMINS + firestore.rules): ส่งของให้ UID เดียว หรือทุกคน (มีวันหมดอายุ), ตรวจเซฟผู้เล่นก่อนส่ง, ลบจดหมายถึงทุกคน
   - ของที่ส่งได้: เพชร · หินตีบวก 3 ชนิด · เศษตัวละคร · ตัวละคร (มีแล้ว → ได้เศษแทน) · ไอเทม (อาชีพ/ช่อง/tier/บวก) */
(function(){
const $=id=>document.getElementById(id),sfx=n=>window.Snd&&Snd.sfx(n),FB=()=>window.__FB;
const ADMINS=['papanggon12@gmail.com'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=t=>{if(window.toastMsg)toastMsg(t);else if(typeof window.toast==='function')window.toast(t);else{const e=$('toast');if(e){e.innerHTML=t;e.style.display='block';setTimeout(()=>e.style.display='none',1600)}}};
const me=()=>{try{return FB()&&FB().currentUser()}catch(e){return null}};
const isAdmin=()=>{const u=me();return !!(u&&u.email&&ADMINS.includes(String(u.email).toLowerCase()))};
const I=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
let MAIL=[],LAST=0,LOADING=null;
const got=()=>Array.isArray(S.mailGot)?S.mailGot:[];
const key=m=>m.scope+':'+m.id;

/* ตรวจ/จำกัดค่าของขวัญ (กันข้อมูลแปลก ๆ แม้จะมาจากแอดมินเท่านั้น) */
function clean(g){g=g&&typeof g==='object'?g:{};const r={};
  if(I(g.gems,1,1e7))r.gems=g.gems;
  ['s1','s2','s3'].forEach(k=>{if(I(g[k],1,1e5))r[k]=g[k]});
  if(g.shards&&typeof g.shards==='object'){const s={};for(const k in g.shards)if(CH[+k]&&I(g.shards[k],1,1e4))s[+k]=g.shards[k];if(Object.keys(s).length)r.shards=s}
  if(Array.isArray(g.chars)){const c=[...new Set(g.chars.filter(id=>Number.isInteger(id)&&CH[id]))].slice(0,20);if(c.length)r.chars=c}
  if(Array.isArray(g.eq)){const e=g.eq.filter(x=>x&&ROLES.includes(x.c)&&EQ_SLOTS.includes(x.s)&&I(x.t,1,5)&&I(x.p||0,0,EQ_MAXP)).slice(0,20).map(x=>({c:x.c,s:x.s,t:x.t,p:x.p||0}));if(e.length)r.eq=e}
  return r}
const stoneName=k=>(STONES.find(x=>x[0]===k)||[k,k])[1];
function chips(g){const o=[];const img=(src,alt)=>src?'<img src="'+src+'" alt="">':alt;
  if(g.gems)o.push('<span class="mgc"><i class="ic gem"></i>'+g.gems.toLocaleString('en-US')+'</span>');
  ['s1','s2','s3'].forEach(k=>{if(g[k])o.push('<span class="mgc">'+img(uiSrc('stone_'+k),'🪨')+' '+stoneName(k)+' ×'+g[k]+'</span>')});
  if(g.shards)for(const k in g.shards)o.push('<span class="mgc"><i class="ic shard"></i>เศษ '+esc(CH[k].n)+' ×'+g.shards[k]+'</span>');
  if(g.chars)g.chars.forEach(id=>o.push('<span class="mgc ch">⭐ '+esc(CH[id].n)+'</span>'));
  if(g.eq)g.eq.forEach(x=>o.push('<span class="mgc" style="--tc:'+EQ_TC[x.t]+'">'+img(uiSrc('eq_'+x.c+'_'+x.s+'_'+x.t),'⚔️')+' <b>T'+x.t+'</b> '+esc(EQ_NAME[x.c][x.s])+(x.p?' +'+x.p:'')+'</span>'));
  return o.join('')}
const empty=g=>!Object.keys(clean(g)).length;

/* ---------- โหลดจดหมาย ---------- */
async function refresh(force){if(!FB()||typeof S==='undefined'||!S)return MAIL;const u=me();if(!u)return MAIL;
  if(LOADING)return LOADING;if(!force&&Date.now()-LAST<60000){dot();return MAIL}
  LOADING=(async()=>{try{const list=await FB().mailList(u.uid),G=got(),now=Date.now();
      MAIL=list.filter(m=>{if(m.scope==='me'&&G.includes(key(m))){FB().mailDelete(u.uid,m.id).catch(()=>{});return false}   // รับไปแล้วแต่ลบไม่ทัน → ลบทิ้งเงียบ ๆ
        return !G.includes(key(m))&&(!m.exp||m.exp>now)}).sort((a,b)=>(b.at||0)-(a.at||0));LAST=Date.now()}catch(e){/* ออฟไลน์/สิทธิ์ไม่พอ: เก็บรายการเดิมไว้ */}
    LOADING=null;dot();if($('mMail')&&$('mMail').classList.contains('on'))render();return MAIL})();
  return LOADING}
function dot(){const b=$('mMailBtn');if(!b)return;b.classList.toggle('dot',MAIL.length>0);const c=b.querySelector('b');if(c)c.textContent=MAIL.length?String(MAIL.length):''}

/* ---------- รับของ ---------- */
function apply(g){const out=[];
  if(g.gems){S.gems+=g.gems;out.push('💎'+g.gems.toLocaleString('en-US'))}
  const st={};['s1','s2','s3'].forEach(k=>{if(g[k])st[k]=g[k]});if(Object.keys(st).length&&window.Items)Items._addStones(st);
  if(g.shards){S.shards=S.shards||{};for(const k in g.shards)S.shards[k]=(S.shards[k]||0)+g.shards[k]}
  if(g.chars)g.chars.forEach(id=>{if(S.own[id]){S.shards=S.shards||{};S.shards[id]=(S.shards[id]||0)+SHARD_DUP;out.push(CH[id].n+' (มีแล้ว → เศษ +'+SHARD_DUP+')')}else{S.own[id]=1;out.push(CH[id].n)}});
  if(g.eq&&window.Items)g.eq.forEach(x=>{const r=Items._newItem(x.c,x.s,x.t);if(!r.auto&&x.p)r.it.p=x.p});
  return out}
async function claim(m){if(typeof SAVE_LOCK!=='undefined'&&SAVE_LOCK){sfx('deny');toast('ตอนนี้บันทึกเซฟไม่ได้ — ยังรับของไม่ได้');return false}
  if(got().includes(key(m))){MAIL=MAIL.filter(x=>x!==m);render();return false}
  const g=clean(m.gift);apply(g);S.mailGot=got().concat(key(m)).slice(-200);
  if(typeof commit==='function'&&commit()===false){sfx('deny');toast('บันทึกเซฟไม่สำเร็จ ลองใหม่อีกครั้ง');return false}
  if(m.scope==='me'){const u=me();if(u)FB().mailDelete(u.uid,m.id).catch(()=>{})}
  MAIL=MAIL.filter(x=>x!==m);dot();if(window.hud)hud();return true}
async function claimOne(m){if(await claim(m)){sfx('drop_item');toast('🎁 ได้รับของจาก "'+esc(m.title)+'" แล้ว')}render()}
async function claimAll(){const L=MAIL.slice();let n=0;for(const m of L)if(await claim(m))n++;if(n){sfx('drop_item');toast('🎁 รับของแล้ว '+n+' ฉบับ')}render()}

/* ---------- หน้ากล่องจดหมาย ---------- */
const fmt=t=>{if(!t)return'';const d=new Date(t);return d.getDate()+'/'+(d.getMonth()+1)+'/'+(d.getFullYear()+543)};
function render(){const m=$('mMail');if(!m)return;
  let h='<div class="res mailr"><h3>📬 กล่องจดหมาย</h3><div class="mlist">';
  if(!MAIL.length)h+='<p class="bempty">ยังไม่มีจดหมาย</p>';
  MAIL.forEach((x,i)=>{h+='<div class="mrow"><div class="mhd"><b><i class="ic gift"></i>'+esc(x.title)+'</b><small>'+(x.scope==='all'?'ถึงทุกคน · ':'')+fmt(x.at)+(x.exp?' · หมดอายุ '+fmt(x.exp):'')+'</small></div>'+
    (x.msg?'<p>'+esc(x.msg).replace(/\n/g,'<br>')+'</p>':'')+'<div class="gifts">'+chips(clean(x.gift))+'</div><button class="lbtn gold mClaim" type="button" data-i="'+i+'" data-sfx="none">รับ</button></div>'});
  h+='</div><div class="rbtns">'+(MAIL.length>1?'<button class="lbtn gold mAll" type="button" data-sfx="none">รับทั้งหมด</button>':'')+(isAdmin()?'<button class="lbtn blue mAdm" type="button">🛠 ส่งของ</button>':'')+
    '<button class="lbtn purple mX" type="button" data-back>ปิด</button></div></div>';
  m.innerHTML=h;m.classList.add('on');
  m.querySelectorAll('.mClaim').forEach(b=>b.onclick=()=>{b.disabled=true;claimOne(MAIL[+b.dataset.i])});
  const a=m.querySelector('.mAll');if(a)a.onclick=()=>{a.disabled=true;claimAll()};
  const ad=m.querySelector('.mAdm');if(ad)ad.onclick=()=>{m.classList.remove('on');openAdmin()};
  m.querySelector('.mX').onclick=()=>m.classList.remove('on')}
function open(){sfx('popup');render();refresh(true)}

/* ---------- แผงแอดมิน ---------- */
const AD={target:'one',uid:'',peek:null,gift:{},exp:7};
function openAdmin(){if(!isAdmin()){toast('เฉพาะบัญชีผู้พัฒนา');return}AD.gift={};AD.peek=null;renderAdmin();loadAll()}
let ALL=[];
async function loadAll(){try{ALL=await FB().adminListAll();ALL.sort((a,b)=>(b.at||0)-(a.at||0))}catch(e){ALL=null}renderAdmin()}
function renderAdmin(){const m=$('mAdmin');if(!m)return;const g=AD.gift,opt=(a,f)=>a.map(f).join('');
  const chO=opt(CH.slice().sort((a,b)=>a.n.localeCompare(b.n,'th')),c=>'<option value="'+c.id+'">'+esc(c.n)+' ('+c.r+')</option>');
  let h='<div class="res admr"><h3>🛠 ส่งของ (แอดมิน)</h3>'+
   '<div class="adsec"><label><input type="radio" name="adT" value="one"'+(AD.target==='one'?' checked':'')+'> ผู้เล่นคนเดียว</label><label><input type="radio" name="adT" value="ALL"'+(AD.target==='ALL'?' checked':'')+'> ทุกคน</label></div>';
  if(AD.target==='one')h+='<div class="adsec"><input id="adUid" placeholder="UID ผู้เล่น (ดูได้ที่หน้าโปรไฟล์)" value="'+esc(AD.uid)+'"><button class="adb" id="adPeek" type="button">ตรวจ</button></div>'+
     '<div class="adpeek">'+(AD.peek===null?'':AD.peek===false?'❌ ไม่พบผู้เล่นนี้ (หรือยังไม่เคยเซฟ)':'✅ '+esc(AD.peek.name||'ผู้เล่น')+' · เวฟสูงสุด '+(AD.peek.best||1)+' · <i class="ic gem"></i>'+(AD.peek.gems||0).toLocaleString('en-US')+' · ตัวละคร '+Object.keys(AD.peek.own||{}).length+' ตัว')+'</div>';
  else h+='<div class="adsec">หมดอายุใน <input id="adExp" type="number" min="1" max="60" value="'+AD.exp+'" style="width:4.5em"> วัน <small>(ผู้เล่นทุกคนรับได้คนละ 1 ครั้ง)</small></div>';
  h+='<div class="adsec col"><input id="adTitle" maxlength="60" placeholder="หัวข้อ" value="ของขวัญจากผู้พัฒนา"><textarea id="adMsg" maxlength="300" rows="2" placeholder="ข้อความ (ไม่ใส่ก็ได้)"></textarea></div>'+
   '<div class="adsec grid"><label>💎 เพชร<input id="adGems" type="number" min="0" value="'+(g.gems||'')+'"></label>'+
   ['s1','s2','s3'].map(k=>'<label>'+stoneName(k)+'<input id="ad_'+k+'" type="number" min="0" value="'+(g[k]||'')+'"></label>').join('')+'</div>'+
   '<div class="adsec"><span>⚔️ ไอเทม</span><select id="adEc">'+opt(ROLES,r=>'<option value="'+r+'">'+RN[r]+'</option>')+'</select><select id="adEs">'+opt(EQ_SLOTS,s=>'<option value="'+s+'">'+EQ_SLN[s]+'</option>')+'</select>'+
     '<select id="adEt">'+opt([1,2,3,4,5],t=>'<option value="'+t+'">T'+t+'</option>')+'</select>+<input id="adEp" type="number" min="0" max="'+EQ_MAXP+'" value="0" style="width:3.2em">×<input id="adEn" type="number" min="1" max="20" value="1" style="width:3.2em"><button class="adb" id="adEq" type="button">เพิ่ม</button></div>'+
   '<div class="adsec"><span><i class="ic shard"></i>เศษ</span><select id="adSc">'+chO+'</select>×<input id="adSn" type="number" min="1" value="30" style="width:4.5em"><button class="adb" id="adSh" type="button">เพิ่ม</button></div>'+
   '<div class="adsec"><span>⭐ ตัวละคร</span><select id="adCc">'+chO+'</select><button class="adb" id="adCh" type="button">เพิ่ม</button></div>'+
   '<div class="adsec col"><b>ของที่จะส่ง</b><div class="gifts">'+(empty(g)?'<small>ยังไม่ได้ใส่ของ</small>':chips(clean(g)))+'</div>'+(empty(g)?'':'<button class="adb" id="adClr" type="button">ล้างรายการ</button>')+'</div>'+
   '<div class="rbtns"><button class="lbtn gold" id="adSend" type="button" data-sfx="none">📤 ส่ง</button><button class="lbtn purple" id="adX" type="button" data-back>ปิด</button></div>';
  if(ALL===null)h+='<p class="adpeek">โหลดรายการจดหมายถึงทุกคนไม่ได้</p>';
  else if(ALL.length){h+='<div class="adsec col"><b>จดหมายถึงทุกคนที่ยังอยู่</b>'+ALL.map(x=>'<div class="adall"><span>'+esc(x.title)+' · '+fmt(x.at)+(x.exp?' → '+fmt(x.exp):'')+(x.exp&&x.exp<Date.now()?' (หมดอายุ)':'')+'<br><small>'+chips(clean(x.gift))+'</small></span><button class="adb del" data-del="'+esc(x.id)+'" type="button">ลบ</button></div>').join('')+'</div>'}
  h+='</div>';
  // เก็บค่าที่พิมพ์ค้างไว้ก่อนวาดใหม่
  const keep={};['adTitle','adMsg','adGems','ad_s1','ad_s2','ad_s3'].forEach(id=>{const e=$(id);if(e)keep[id]=e.value});
  m.innerHTML=h;m.classList.add('on');for(const id in keep){const e=$(id);if(e)e.value=keep[id]}
  const num=id=>{const v=parseInt(($(id)||{}).value);return Number.isFinite(v)&&v>0?v:0};
  const sync=()=>{const n=num('adGems');if(n)g.gems=Math.min(n,1e7);else delete g.gems;['s1','s2','s3'].forEach(k=>{const v=num('ad_'+k);if(v)g[k]=Math.min(v,1e5);else delete g[k]})};
  m.querySelectorAll('input[name=adT]').forEach(r=>r.onchange=()=>{sync();AD.target=r.value;AD.peek=null;renderAdmin()});
  const pk=$('adPeek');if(pk)pk.onclick=async()=>{AD.uid=$('adUid').value.trim();if(!AD.uid)return;pk.disabled=true;try{AD.peek=(await FB().adminPeek(AD.uid))||false}catch(e){AD.peek=false}sync();renderAdmin()};
  const u=$('adUid');if(u)u.oninput=()=>{AD.uid=u.value.trim();AD.peek=null};
  $('adEq').onclick=()=>{sync();const n=Math.max(1,Math.min(20,num('adEn')||1)),x={c:$('adEc').value,s:$('adEs').value,t:+$('adEt').value,p:Math.min(EQ_MAXP,Math.max(0,parseInt($('adEp').value)||0))};g.eq=(g.eq||[]).concat(Array(n).fill(0).map(()=>Object.assign({},x))).slice(0,20);renderAdmin()};
  $('adSh').onclick=()=>{sync();const id=+$('adSc').value,n=Math.max(1,Math.min(1e4,num('adSn')||1));g.shards=g.shards||{};g.shards[id]=Math.min(1e4,(g.shards[id]||0)+n);renderAdmin()};
  $('adCh').onclick=()=>{sync();const id=+$('adCc').value;g.chars=[...new Set((g.chars||[]).concat(id))].slice(0,20);renderAdmin()};
  const cl=$('adClr');if(cl)cl.onclick=()=>{AD.gift={};['adGems','ad_s1','ad_s2','ad_s3'].forEach(id=>{const e=$(id);if(e)e.value=''});renderAdmin()};
  const ex=$('adExp');if(ex)ex.onchange=()=>{AD.exp=Math.max(1,Math.min(60,parseInt(ex.value)||7))};
  m.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('ลบจดหมายถึงทุกคนนี้? (คนที่ยังไม่รับจะรับไม่ได้แล้ว)'))return;try{await FB().adminDeleteAll(b.dataset.del);toast('ลบแล้ว')}catch(e){toast('ลบไม่สำเร็จ: '+esc(e.code||e.message))}loadAll()});
  $('adX').onclick=()=>m.classList.remove('on');
  $('adSend').onclick=async()=>{sync();const gift=clean(g);if(!Object.keys(gift).length){sfx('deny');toast('ยังไม่ได้ใส่ของ');return}
    const title=($('adTitle').value||'').trim().slice(0,60)||'ของขวัญจากผู้พัฒนา',msg=($('adMsg').value||'').trim().slice(0,300);
    let target=AD.target;if(target==='one'){target=($('adUid').value||'').trim();if(!target){sfx('deny');toast('ใส่ UID ผู้เล่นก่อน');return}if(!/^[A-Za-z0-9_-]{6,128}$/.test(target)){sfx('deny');toast('UID ไม่ถูกต้อง');return}}
    const who=target==='ALL'?'ผู้เล่นทุกคน (หมดอายุใน '+AD.exp+' วัน)':'UID '+target+(AD.peek?' ('+(AD.peek.name||'ผู้เล่น')+')':'');
    if(!confirm('ส่งของให้ '+who+' ?'))return;
    const mail={title,msg,gift,at:Date.now()};if(target==='ALL')mail.exp=Date.now()+AD.exp*864e5;
    const btn=$('adSend');btn.disabled=true;
    try{await FB().adminSend(target,mail);sfx('confirm');toast('📤 ส่งแล้ว');AD.gift={};['adGems','ad_s1','ad_s2','ad_s3','adMsg'].forEach(id=>{const e=$(id);if(e)e.value=''});if(target==='ALL')loadAll();else renderAdmin()}
    catch(e){sfx('deny');toast('ส่งไม่สำเร็จ: '+esc(e.code||e.message));btn.disabled=false}}}

window.Mail={refresh,open,openAdmin,isAdmin,dot,_clean:clean,_claim:claim,get list(){return MAIL}};
})();
