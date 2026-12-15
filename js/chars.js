/* PIXEL HEROES — ข้อมูลตัวละคร/ระดับ/อัตรากาชา (แก้ไขที่ไฟล์นี้ที่เดียว)
   ชื่อเป็นชื่อชั่วคราว แก้ได้: 0 Kaze · 1 Tsuki · 2 Hana · 3 Tetsu */
const SCHEMA=5;            // เวอร์ชันโครงสร้างเซฟ (เซฟรุ่นก่อนหน้า = ตัวละครชุดเดิม จะไม่ถูกนำกลับมา)
const START_GEMS=3000;     // เพชรเริ่มต้น (ค่าทดสอบ)
const RC={R:'#4af',SR:'#c6f',SSR:'#fc3',SSRP:'#f6c'},RM={R:1.3,SR:1.8,SSR:2.5,SSRP:3.5},rn=r=>r=='SSRP'?'SSR+':r,RO={SSRP:0,SSR:1,SR:2,R:3};
const RN={w:'นักรบ',a:'นักธนู',m:'จอมเวท',h:'นักบวช',s:'นักดาบ',t:'แทงค์'};
// ค่าพื้นฐาน [HP, ATK, SPD] · t (แทงค์) ≈ HP 1.6x, ATK 0.6x, SPD 0.85x ของค่าเฉลี่ยอาชีพอื่น
const RB={w:[220,16,.9],a:[130,22,1.1],m:[120,24,.9],h:[150,12,1],s:[140,26,1.2],t:[243,12,.87]};
// อัตรากาชา (%) — สุ่มระดับก่อน ถ้าไม่มีตัวละครระดับนั้นจะลดระดับลงจนเจอ (SSR+ → SSR → SR → R)
const RATES={SSRP:1.5,SSR:8.5,SR:30,R:60},PITY=60,COST1=100,COST10=900;
const FPS={idle:6,attack:14,skill:12};
/* ระบบดาว + เศษตัวละคร: สุ่มได้ครั้งแรก = 0 ดาว, ได้ตัวซ้ำ = เศษ +30, ใช้เศษอัพดาว (ดาว 1..5 ใช้ 30/60/90/150/240)
   ในเซฟ own[id] = ระดับ (1 = 0 ดาว … 6 = 5 ดาว) เพื่อให้ "มีตัวละคร" เป็นค่าจริงเสมอ */
const SHARD_DUP=30,STAR_COST=[30,60,90,150,240],MAX_STAR=5;
const CHP_=k=>({atlas:'assets1/chars/'+k+'.png',portrait:'assets1/portraits/'+k+'_256.png',portraitL:'assets1/portraits/'+k+'_512.png'});
const CH=[
 Object.assign({id:0,key:'hero',n:'คาเสะ',en:'Kaze',role:'s',r:'R',weapon:'ดาบคู่',
   skill:{id:'twin_gale',name:'พายุดาบคู่',trig:4,mult:.7,hits:3,targets:2,up:{3:{set:{hits:4},txt:'ฟัน 4 ครั้ง (จาก 3)'},5:{set:{targets:3},txt:'ฟันโดนศัตรู 3 ตัว (จาก 2)'}},
   desc:'ฟันดาบคู่เป็นรูปกากบาทสีเขียวใส่เป้าหมายและศัตรูที่อยู่ใกล้ที่สุด 3 ครั้ง ครั้งละ 70% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหลังสุดด้วยดาบคู่ (แสงฟ้าขาว)'},CHP_('hero')),
 Object.assign({id:1,key:'rival',n:'สึกิ',en:'Tsuki',role:'s',r:'R',weapon:'คาตานะ',
   skill:{id:'violet_moon',name:'ดาบจันทร์ม่วง',trig:5,mult:1.3,up:{3:{set:{mult:1.45},txt:'แรงขึ้นเป็น 145%'},5:{set:{mult:1.6},txt:'แรงขึ้นเป็น 160%'}},
   desc:'ปล่อยคลื่นพระจันทร์เสี้ยวสีม่วงกวาดผ่านศัตรูทั้งกลุ่ม ศัตรูทุกตัวโดน 130% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหลังสุดด้วยคาตานะ (เส้นแสงเงินม่วง)'},CHP_('rival')),
 Object.assign({id:2,key:'healer',n:'ฮานะ',en:'Hana',role:'h',r:'R',weapon:'พัด/ยันต์',
   skill:{id:'blossom',name:'พรแห่งบุปผา',trig:4,mult:1.4,targets:2,up:{3:{set:{targets:3},txt:'รักษา 3 คน (จาก 2)'},5:{set:{targets:4},txt:'รักษาทั้งทีม 4 คน'}},
   desc:'ส่งลูกแสงรักษาเพื่อน 2 คนที่เลือดเหลือน้อยที่สุด (รวมตัวเอง) คนละ 140% ของพลังโจมตี'},
   normal:'สลับกัน: ปายันต์ทองใส่ศัตรู (0.8 เท่า) / รักษาเพื่อนที่เลือดน้อยสุด (1.6 เท่า)'},CHP_('healer')),
 Object.assign({id:3,key:'guardian',n:'เท็ตสึ',en:'Tetsu',role:'t',r:'R',weapon:'โล่/กระบอง',
   skill:{id:'iron_bulwark',name:'ปราการเหล็ก',trig:5,dur:4,dmgCut:.5,up:{3:{set:{dur:5},txt:'ยั่วยุนาน 5 วินาที (จาก 4)'},5:{set:{dmgCut:.6},txt:'ลดความเสียหาย 60% (จาก 50%)'}},
   desc:'สร้างโดมป้องกัน ยั่วยุศัตรูทุกตัวให้โจมตีตัวเอง 4 วินาที และลดความเสียหายที่ได้รับ 50% (ใช้ซ้ำ = ต่อเวลา)'},
   normal:'กระแทกโล่ใส่ศัตรูแถวหน้าสุด'},CHP_('guardian'))
].map(c=>Object.assign(c,{frames:{idle:4,attack:5,skill:8},fps:FPS}));
/* ===== เลเวล + ดาว =====
   เลเวล (ได้ XP จากการผ่านด่าน) = เพิ่มค่าสเตตัสหลัก +6% ต่อเลเวล
   ดาว (ใช้เศษอัพ) = เพิ่มพลังสกิล +6% ต่อดาว + ปลดล็อกความสามารถเพิ่มที่ 3★ และ 5★ และเพิ่มสเตตัสเล็กน้อย +4% ต่อดาว
   สมดุลระดับ: พลังสกิลพื้นฐานตามระดับ RSK ตั้งให้ R 5★ (1.0×1.30=1.30) < SR 0★ (1.35), SR 5★ (1.755) < SSR 0★ (1.8), SSR 5★ (2.34) < SSR+ 0★ (2.4)
   → ตัวระดับต่ำอัพดาวเต็มแล้ว สกิลยังไม่แรงกว่าตัวระดับสูงกว่าที่ยังไม่อัพ (ตัวละคร SR ขึ้นไปที่เพิ่มในอนาคตควรตั้ง mult/hits พื้นฐานไม่ต่ำกว่า R) */
const LV_CAP=60,LV_STAT=.06,STAR_STAT=.04,SK_STAR=.06,RSK={R:1,SR:1.35,SSR:1.8,SSRP:2.4};
const xpNeed=L=>Math.round(30*Math.pow(L,1.5));                       // XP ที่ต้องใช้จากเลเวล L → L+1 (Lv1→2 = 30, Lv10→11 ≈ 949, Lv30→31 ≈ 4,930)
const waveXP=w=>Math.round((15+6*w)*(w%5==0?2:1));                   // XP ที่ตัวละครในทีมได้ต่อด่าน (ด่านบอส x2)
/* own = ระดับดาวในเซฟ (1 = 0★ … 6 = 5★), lv = เลเวล */
const stat=(c,own,lv)=>{const b=RB[c.role],st=Math.max(0,(own||1)-1),m=RM[c.r]*(1+LV_STAT*((lv||1)-1))*(1+STAR_STAT*st);return{hp:Math.round(b[0]*m),atk:Math.round(b[1]*m),spd:b[2]}};
/* ค่าสกิลจริงตามดาว: pow = ตัวคูณพลังสกิล, รวมความสามารถที่ปลดล็อก */
function skillParams(c,star){const b=c.skill,p=Object.assign({},b);p.pow=RSK[c.r]*(1+SK_STAR*(star||0));[3,5].forEach(k=>{if((star||0)>=k&&b.up&&b.up[k])Object.assign(p,b.up[k].set)});return p}
