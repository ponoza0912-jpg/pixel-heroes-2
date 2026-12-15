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
   skill:{id:'twin_gale',name:'พายุดาบคู่',trig:4,mult:.7,hits:3,
   desc:'ฟันดาบคู่เป็นรูปกากบาทสีเขียวใส่เป้าหมายและศัตรูที่อยู่ใกล้ที่สุด 3 ครั้ง ครั้งละ 70% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหลังสุดด้วยดาบคู่ (แสงฟ้าขาว)'},CHP_('hero')),
 Object.assign({id:1,key:'rival',n:'สึกิ',en:'Tsuki',role:'s',r:'R',weapon:'คาตานะ',
   skill:{id:'violet_moon',name:'ดาบจันทร์ม่วง',trig:5,mult:1.3,
   desc:'ปล่อยคลื่นพระจันทร์เสี้ยวสีม่วงกวาดผ่านศัตรูทั้งกลุ่ม ศัตรูทุกตัวโดน 130% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหลังสุดด้วยคาตานะ (เส้นแสงเงินม่วง)'},CHP_('rival')),
 Object.assign({id:2,key:'healer',n:'ฮานะ',en:'Hana',role:'h',r:'R',weapon:'พัด/ยันต์',
   skill:{id:'blossom',name:'พรแห่งบุปผา',trig:4,mult:1.4,targets:2,
   desc:'ส่งลูกแสงรักษาเพื่อน 2 คนที่เลือดเหลือน้อยที่สุด (รวมตัวเอง) คนละ 140% ของพลังโจมตี'},
   normal:'สลับกัน: ปายันต์ทองใส่ศัตรู (0.8 เท่า) / รักษาเพื่อนที่เลือดน้อยสุด (1.6 เท่า)'},CHP_('healer')),
 Object.assign({id:3,key:'guardian',n:'เท็ตสึ',en:'Tetsu',role:'t',r:'R',weapon:'โล่/กระบอง',
   skill:{id:'iron_bulwark',name:'ปราการเหล็ก',trig:5,dur:4,dmgCut:.5,
   desc:'สร้างโดมป้องกัน ยั่วยุศัตรูทุกตัวให้โจมตีตัวเอง 4 วินาที และลดความเสียหายที่ได้รับ 50% (ใช้ซ้ำ = ต่อเวลา)'},
   normal:'กระแทกโล่ใส่ศัตรูแถวหน้าสุด'},CHP_('guardian'))
].map(c=>Object.assign(c,{frames:{idle:4,attack:5,skill:8},fps:FPS}));
const stat=(c,s)=>{const b=RB[c.role],m=RM[c.r]*(1+.3*(s-1));return{hp:Math.round(b[0]*m),atk:Math.round(b[1]*m),spd:b[2]}};
