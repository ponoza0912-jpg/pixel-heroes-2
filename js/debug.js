/* แผงดีบัก (เปิดด้วย ?debug=1): เพิ่มเพชร, ข้ามไปเวฟ, ทำให้สกิลพร้อม, บังคับผลกาชา */
(function(){
if(!/[?&]debug=1\b/.test(location.search))return;
window.DEBUG_FORCE=null;
/* 8.3: ใช้ได้เฉพาะบัญชีผู้พัฒนา (ผู้เล่นอื่นเปิด ?debug=1 จะไม่เห็นแผงนี้) */
const OWNERS=['papanggon12@gmail.com'];
const isOwner=()=>{try{const u=window.__FB&&window.__FB.currentUser();return !!(u&&u.email&&OWNERS.includes(String(u.email).toLowerCase()))}catch(e){return false}};
const css='#dbg{position:fixed;right:4px;top:38%;z-index:9999;background:rgba(10,5,30,.92);border:1px solid #fc3;border-radius:8px;color:#fff;font:12px Prompt,sans-serif;padding:6px;display:flex;flex-direction:column;gap:4px;max-width:200px}#dbg button,#dbg select,#dbg input{font:inherit;padding:2px 4px}#dbg .r{display:flex;gap:4px;flex-wrap:wrap}#dbg.min>*:not(b){display:none}';
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const p=document.createElement('div');p.id='dbg';p.className='min';
p.innerHTML='<b style="cursor:pointer">🛠 DEBUG</b><div class="r"><input id="dbgG" type="number" min="1" value="100000" style="width:78px"><button data-a="gem">+💎</button></div><div class="r"><button data-a="skill">สกิลพร้อม</button></div>'+
 '<div class="r"><input id="dbgW" type="number" min="1" value="5" style="width:54px"><button data-a="wave">ไปเวฟ</button></div>'+
 '<div class="r"><select id="dbgR"><option value="">ระดับ: สุ่ม</option><option>R</option><option>SR</option><option>SSR</option><option value="SSRP">SSR+</option></select>'+
 '<select id="dbgC"><option value="">ตัว: สุ่ม</option></select><button data-a="force">ตั้งผลกาชา</button></div><small id="dbgS"></small>';
document.addEventListener('DOMContentLoaded',()=>{document.body.appendChild(p);p.style.display='none';setInterval(()=>{p.style.display=isOwner()?'':'none'},1000);
  const sc=p.querySelector('#dbgC');(window.CH||[]).forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.n;sc.appendChild(o)})});
const ok=()=>typeof S!=='undefined'&&S&&typeof commit==='function';
const msg=t=>{const e=p.querySelector('#dbgS');if(e)e.textContent=t};
p.addEventListener('click',e=>{const a=e.target.dataset&&e.target.dataset.a;if(e.target.tagName==='B'){p.classList.toggle('min');return}if(!a)return;
  if(!isOwner()){msg('เฉพาะบัญชีผู้พัฒนา');return}
  if(!ok()){msg('เข้าเกมก่อน');return}
  if(a==='gem'){const n=Math.max(1,Math.min(10000000,parseInt(p.querySelector('#dbgG').value)||0));S.gems+=n;commit();if(window.hud)hud();msg('เพชร '+S.gems)}
  if(a==='skill'){U.filter(u=>u.side==0&&u.hp>0).forEach(u=>{u.sg=8;u.cd=1.3});msg('ฝั่งเราสกิลพร้อมแล้ว')}
  if(a==='wave'){const w=Math.max(1,parseInt(p.querySelector('#dbgW').value)||1);S.wave=w;S.best=Math.max(S.best,w);commit();if(typeof startWave==='function')startWave();msg('ไปเวฟ '+w)}
  if(a==='force'){const r=p.querySelector('#dbgR').value,c=p.querySelector('#dbgC').value;window.DEBUG_FORCE=(r||c!=='')?{rar:r||null,id:c===''?null:+c}:null;msg(window.DEBUG_FORCE?'บังคับผลกาชา: '+(r||'-')+' / '+(c===''?'-':CH[+c].n):'ยกเลิกการบังคับ')}});
})();
