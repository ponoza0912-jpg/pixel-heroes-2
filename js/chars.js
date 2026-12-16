/* PIXEL HEROES — ข้อมูลตัวละคร/ระดับ/อัตรากาชา (แก้ไขที่ไฟล์นี้ที่เดียว)
   0 Kaze · 1 Tsuki · 2 Hana · 3 Tetsu · 4 Mizu · 5 Hinoka · 6 Kaede · 7 Yuki · 8 Ryuka · 9 Tsukuyomi · 10 Iwao · 11 Shiro · 12 Amane · 13 Raika
   อาชีพมี 5 แบบเท่านั้น: w นักรบ · a นักยิง · t แทงค์ · m นักเวท · h ซัพพอร์ต */
const SCHEMA=5;            // เวอร์ชันโครงสร้างเซฟ (เซฟรุ่นก่อนหน้า = ตัวละครชุดเดิม จะไม่ถูกนำกลับมา)
const START_GEMS=900;      // เพชรเริ่มต้นของผู้เล่นใหม่
const RC={R:'#4af',SR:'#c6f',SSR:'#fc3',SSRP:'#f6c'},RM={R:1.3,SR:1.8,SSR:2.5,SSRP:3.5},rn=r=>r=='SSRP'?'SSR+':r,RO={SSRP:0,SSR:1,SR:2,R:3};
const ROLES=['w','a','t','m','h'];
const RN={w:'นักรบ',a:'นักยิง',t:'แทงค์',m:'นักเวท',h:'ซัพพอร์ต'};
// ค่าพื้นฐาน [HP, ATK, SPD] · t (แทงค์) ≈ HP 1.6x, ATK 0.6x, SPD 0.85x ของค่าเฉลี่ยอาชีพอื่น
const RB={w:[140,26,1.2],a:[130,22,1.1],t:[243,12,.87],m:[120,24,.9],h:[150,12,1]};
// อัตรากาชา (%) — สุ่มระดับก่อน ถ้าไม่มีตัวละครระดับนั้นจะลดระดับลงจนเจอ (SSR+ → SSR → SR → R)
const RATES={SSRP:0.8,SSR:4.2,SR:25,R:70},PITY=150,COST1=300,COST10=2700;
const FPS={idle:3.5,attack:14,skill:12};   // ท่ายืนในฉากต่อสู้สลับช้าลง (เดิม 6) ลดอาการสั่น
/* ระบบดาว + เศษตัวละคร: สุ่มได้ครั้งแรก = 0 ดาว, ได้ตัวซ้ำ = เศษ +30, ใช้เศษอัพดาว (ดาว 1..6 ใช้ 30/60/90/150/240/300)
   ในเซฟ own[id] = ระดับ (1 = 0 ดาว … 7 = 6 ดาว) เพื่อให้ "มีตัวละคร" เป็นค่าจริงเสมอ */
const SHARD_DUP=30,STAR_COST=[30,60,90,150,240,300],MAX_STAR=6;
const CHP_=(k,d)=>(d=d||'assets1',{atlas:d+'/chars/'+k+'.png',portrait:d+'/portraits/'+k+'_256.png',portraitL:d+'/portraits/'+k+'_512.png'});
const CH=[
 Object.assign({id:0,key:'hero',n:'คาเสะ',en:'Kaze',role:'w',r:'R',weapon:'ดาบคู่',
   skill:{id:'twin_gale',name:'พายุดาบคู่',trig:4,mult:.7,hits:3,targets:2,up:{3:{set:{hits:4},txt:'ฟัน 4 ครั้ง (จาก 3)'},6:{set:{targets:3},txt:'ฟันโดนศัตรู 3 ตัว (จาก 2)'}},
   desc:'ฟันดาบคู่เป็นรูปกากบาทสีเขียวใส่เป้าหมายและศัตรูที่อยู่ใกล้ที่สุด 3 ครั้ง ครั้งละ 70% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหน้าด้วยดาบคู่ (แสงฟ้าขาว)'},CHP_('hero')),
 Object.assign({id:1,key:'rival',n:'สึกิ',en:'Tsuki',role:'w',r:'R',weapon:'คาตานะ',
   skill:{id:'violet_moon',name:'ดาบจันทร์ม่วง',trig:5,mult:1.3,up:{3:{set:{mult:1.45},txt:'แรงขึ้นเป็น 145%'},6:{set:{mult:1.6},txt:'แรงขึ้นเป็น 160%'}},
   desc:'ปล่อยคลื่นพระจันทร์เสี้ยวสีม่วงกวาดผ่านศัตรูทั้งกลุ่ม ศัตรูทุกตัวโดน 130% ของพลังโจมตี'},
   normal:'ฟันศัตรูแถวหน้าด้วยคาตานะ (เส้นแสงเงินม่วง)'},CHP_('rival')),
 Object.assign({id:2,key:'healer',n:'ฮานะ',en:'Hana',role:'h',r:'R',weapon:'พัด/ยันต์',
   skill:{id:'blossom',name:'พรแห่งบุปผา',trig:4,mult:1.4,targets:2,up:{3:{set:{targets:3},txt:'รักษา 3 คน (จาก 2)'},6:{set:{targets:4},txt:'รักษาทั้งทีม 4 คน'}},
   desc:'ส่งลูกแสงรักษาเพื่อน 2 คนที่เลือดเหลือน้อยที่สุด (รวมตัวเอง) คนละ 140% ของพลังโจมตี'},
   normal:'สลับกัน: ปายันต์ทองใส่ศัตรู (0.8 เท่า) / รักษาเพื่อนที่เลือดน้อยสุด (1.6 เท่า)'},CHP_('healer')),
 Object.assign({id:3,key:'guardian',n:'เท็ตสึ',en:'Tetsu',role:'t',r:'R',weapon:'โล่/กระบอง',
   skill:{id:'iron_bulwark',name:'ปราการเหล็ก',trig:5,dur:4,dmgCut:.5,up:{3:{set:{dur:5},txt:'ยั่วยุนาน 5 วินาที (จาก 4)'},6:{set:{dmgCut:.6},txt:'ลดความเสียหาย 60% (จาก 50%)'}},
   desc:'สร้างโดมป้องกัน ยั่วยุศัตรูทุกตัวให้โจมตีตัวเอง 4 วินาที และลดความเสียหายที่ได้รับ 50% (ใช้ซ้ำ = ต่อเวลา)'},
   normal:'กระแทกโล่ใส่ศัตรูแถวหน้าสุด'},CHP_('guardian')),
 Object.assign({id:4,key:'mizu',n:'มิซึ',en:'Mizu',role:'m',r:'R',weapon:'คทาลูกแก้วน้ำ',
   skill:{id:'aqua_burst',name:'ระเบิดวารี',trig:6,mult:1.4,targets:2,up:{3:{set:{targets:3},txt:'ระเบิดโดนศัตรู 3 ตัว (จาก 2)'},6:{set:{mult:1.6},txt:'แรงขึ้นเป็น 160%'}},
   desc:'ยิงลูกแก้วน้ำใส่เป้าหมาย แตกกระจายโดนศัตรู 2 ตัว ตัวละ 140% ของพลังโจมตี'},
   normal:'ยิงลูกบอลน้ำใส่ศัตรูแถวหน้าสุด'},CHP_('mizu','assets3')),
 Object.assign({id:5,key:'hinoka',n:'ฮิโนกะ',en:'Hinoka',role:'m',r:'SR',weapon:'ตำราเพลิง',
   skill:{id:'meteor_fall',name:'อุกกาบาตเพลิง',trig:6,mult:1.6,up:{3:{set:{mult:1.7},txt:'แรงขึ้นเป็น 170%'},6:{set:{burn:.15},txt:'ศัตรูโดนไฟลวกเพิ่ม 15% หลังระเบิด'}},
   desc:'เรียกอุกกาบาตไฟตกใส่ศัตรูทุกตัว ตัวละ 160% ของพลังโจมตี'},
   normal:'ปาลูกไฟใส่ศัตรูแถวหน้าสุด'},CHP_('hinoka','assets3')),
 Object.assign({id:6,key:'kaede',n:'คาเอเดะ',en:'Kaede',role:'a',r:'SR',weapon:'ธนูเมเปิล',
   skill:{id:'maple_rain',name:'ฝนธนูเมเปิล',trig:5,mult:.8,hits:2,up:{3:{set:{mult:.88},txt:'แรงขึ้นเป็น 88% ต่อระลอก'},6:{set:{mult:.95},txt:'แรงขึ้นเป็น 95% ต่อระลอก'}},
   desc:'ยิงธนูขึ้นฟ้า กลายเป็นฝนลูกธนูใบเมเปิลตกใส่ศัตรูทุกตัว 2 ระลอก ระลอกละ 80% ของพลังโจมตี'},
   normal:'ยิงธนูใส่ศัตรูแถวหน้า'},CHP_('kaede','assets3')),
 Object.assign({id:7,key:'yuki',n:'ยูกิ',en:'Yuki',role:'m',r:'SSR',weapon:'คทาเกล็ดหิมะ',
   skill:{id:'blizzard',name:'พายุหิมะนิรันดร์',trig:6,mult:2,slow:.3,dur:3,up:{3:{set:{dur:4.5},txt:'ช้าลงนาน 4.5 วินาที (จาก 3)'},6:{set:{mult:2.2,slow:.4},txt:'แรง 220% และช้าลง 40%'}},
   desc:'เรียกพายุหิมะใส่ศัตรูทุกตัว ตัวละ 200% ของพลังโจมตี และทำให้ศัตรูโจมตีช้าลง 30% นาน 3 วินาที'},
   normal:'ยิงเศษน้ำแข็งใส่ศัตรูแถวหน้าสุด'},CHP_('yuki','assets3')),
 Object.assign({id:8,key:'ryuka',n:'ริวกะ',en:'Ryuka',role:'w',r:'SSR',weapon:'ดาบใหญ่หัวมังกร',
   skill:{id:'dragon_wave',name:'คลื่นมังกรผ่าฟ้า',trig:6,mult:2,up:{3:{set:{mult:2.2},txt:'แรงขึ้นเป็น 220%'},6:{set:{mult:2.4},txt:'แรงขึ้นเป็น 240%'}},
   desc:'ฟันปล่อยคลื่นมังกรพุ่งทะลุศัตรูทั้งแถว ศัตรูทุกตัวโดน 200% ของพลังโจมตี'},
   normal:'ฟันดาบใหญ่ใส่ศัตรูแถวหน้า'},CHP_('ryuka','assets3')),
 Object.assign({id:9,key:'tsukuyomi',n:'สึคุโยมิ',en:'Tsukuyomi',role:'m',r:'SSRP',weapon:'คทาดวงดาว',
   skill:{id:'star_fall',name:'ฝนดาวจันทรา',trig:5,mult:2.4,buff:.2,dur:5,up:{3:{set:{buff:.3},txt:'บัฟพลังโจมตีทีม 30% (จาก 20%)'},6:{set:{mult:2.7},txt:'แรงขึ้นเป็น 270%'}},
   desc:'เรียกฝนดาวตกใส่ศัตรูทุกตัว ตัวละ 240% ของพลังโจมตี และเพิ่มพลังโจมตีเพื่อนทั้งทีม 20% นาน 5 วินาที'},
   normal:'ยิงดาวนำวิถีใส่ศัตรูแถวหน้าสุด'},CHP_('tsukuyomi','assets3')),
 Object.assign({id:10,key:'iwao',n:'อิวาโอะ',en:'Iwao',role:'t',r:'SR',weapon:'โล่ศิลา',
   skill:{id:'stone_aegis',name:'โล่ศิลาคุ้มภัย',trig:6,dur:4,shield:.12,up:{3:{set:{dur:5},txt:'ยั่วยุนาน 5 วินาที (จาก 4)'},6:{set:{shield:.16},txt:'โล่หนาขึ้น 16% ของ HP สูงสุด (จาก 12%)'}},
   desc:'ยั่วยุศัตรูทุกตัวให้โจมตีตัวเอง 4 วินาที และให้โล่หินกับเพื่อนทั้งทีม เท่ากับ 12% ของ HP สูงสุดของอิวาโอะ (โล่อยู่ 6 วินาที)'},
   normal:'กระแทกโล่ศิลาใส่ศัตรูแถวหน้าสุด'},CHP_('iwao','assets3')),
 Object.assign({id:11,key:'shiro',n:'ชิโระ',en:'Shiro',role:'t',r:'SSR',weapon:'โล่สิงห์/ดาบศักดิ์สิทธิ์',
   skill:{id:'lion_bulwark',name:'ปราการสิงห์ทอง',trig:6,dur:4,dmgCut:.4,reflect:.4,up:{3:{set:{reflect:.6},txt:'สะท้อนความเสียหาย 60% (จาก 40%)'},6:{set:{dur:5.5,dmgCut:.5},txt:'นาน 5.5 วินาที และลดความเสียหาย 50%'}},
   desc:'ยกโล่สิงห์ทอง ยั่วยุศัตรูทุกตัว 4 วินาที ลดความเสียหายที่ได้รับ 40% และสะท้อนความเสียหาย 40% กลับไปที่ผู้โจมตี'},
   normal:'แทงดาบจากหลังโล่ใส่ศัตรูแถวหน้าสุด'},CHP_('shiro','assets3')),
 Object.assign({id:12,key:'amane',n:'อามาเนะ',en:'Amane',role:'h',r:'SSR',weapon:'คทากระดิ่งคางุระ',
   skill:{id:'sacred_dance',name:'ระบำศักดิ์สิทธิ์',trig:7,mult:1.4,guard:.25,dur:4,up:{3:{set:{mult:1.6},txt:'รักษาแรงขึ้นเป็น 160%'},6:{set:{guard:.35},txt:'ลดความเสียหายทีม 35% (จาก 25%)'}},
   desc:'ร่ายระบำศักดิ์สิทธิ์ รักษาเพื่อนทั้งทีม คนละ 140% ของพลังโจมตี และทำให้ทีมได้รับความเสียหายลดลง 25% นาน 4 วินาที'},
   normal:'สลับกัน: ปายันต์ใส่ศัตรู (0.9 เท่า) / รักษาเพื่อนที่เลือดน้อยสุด (1.4 เท่า)'},CHP_('amane','assets3')),
 Object.assign({id:13,key:'raika',n:'ไรกะ',en:'Raika',role:'a',r:'R',weapon:'ปืนคาบศิลาสายฟ้า',frames:{skill:7},
   skill:{id:'thunder_shot',name:'กระสุนสายฟ้า',trig:6,mult:1.45,targets:2,up:{3:{set:{targets:3},txt:'ทะลุศัตรู 3 ตัว (จาก 2)'},6:{set:{mult:1.6},txt:'แรงขึ้นเป็น 160%'}},
   desc:'ชาร์จสายฟ้าแล้วยิงกระสุนทะลุศัตรู 2 ตัวในแนวเดียวกัน ตัวละ 145% ของพลังโจมตี'},
   normal:'ยิงปืนใส่ศัตรูแถวหน้า'},CHP_('raika','assets3'))
].map(c=>Object.assign(c,{frames:Object.assign({idle:4,attack:5,skill:8},c.frames||{}),fps:FPS}));
/* ===== เลเวล + ดาว =====
   เลเวล (ได้ XP จากการผ่านด่าน) = เพิ่มค่าสเตตัสหลัก +6% ต่อเลเวล
   ดาว (ใช้เศษอัพ, สูงสุด 6★) = เพิ่มพลังสกิล +5% ต่อดาว + ปลดล็อกความสามารถเพิ่มที่ 3★ และ 6★ และเพิ่มสเตตัสเล็กน้อย +4% ต่อดาว
   สมดุลระดับ: พลังสกิลพื้นฐานตามระดับ RSK ตั้งให้ R 6★ (1.0×1.30=1.30) < SR 0★ (1.35), SR 6★ (1.755) < SSR 0★ (1.8), SSR 6★ (2.34) < SSR+ 0★ (2.4)
   → ตัวระดับต่ำอัพดาวเต็มแล้ว สกิลยังไม่แรงกว่าตัวระดับสูงกว่าที่ยังไม่อัพ (ตัวละคร SR ขึ้นไปที่เพิ่มในอนาคตควรตั้ง mult/hits พื้นฐานไม่ต่ำกว่า R) */
const LV_CAP=60,LV_STAT=.06,STAR_STAT=.04,SK_STAR=.05,RSK={R:1,SR:1.35,SSR:1.8,SSRP:2.4};
const xpNeed=L=>Math.round(30*Math.pow(L,1.5));                       // XP ที่ต้องใช้จากเลเวล L → L+1 (Lv1→2 = 30, Lv10→11 ≈ 949, Lv30→31 ≈ 4,930)
const waveXP=w=>Math.round((15+6*w)*(w%5==0?2:1));                   // XP ที่ตัวละครในทีมได้ต่อด่าน (ด่านบอส x2)
/* own = ระดับดาวในเซฟ (1 = 0★ … 7 = 6★), lv = เลเวล */
const stat=(c,own,lv)=>{const b=RB[c.role],st=Math.max(0,(own||1)-1),m=RM[c.r]*(1+LV_STAT*((lv||1)-1))*(1+STAR_STAT*st);return{hp:Math.round(b[0]*m),atk:Math.round(b[1]*m),spd:b[2]}};
/* ค่าสกิลจริงตามดาว: pow = ตัวคูณพลังสกิล, รวมความสามารถที่ปลดล็อก */
function skillParams(c,star){const b=c.skill,p=Object.assign({},b);p.pow=RSK[c.r]*(1+SK_STAR*(star||0));[3,6].forEach(k=>{if((star||0)>=k&&b.up&&b.up[k])Object.assign(p,b.up[k].set)});return p}

/* ===== ของประจำอาชีพ + หินตีบวก + ด่านฟาร์ม (8.0) ===== */
const EQ_SLOTS=['wpn','arm','acc'],EQ_SLN={wpn:'อาวุธ',arm:'ชุด',acc:'เครื่องประดับ'};
const EQ_TN=['','ธรรมดา','ดี','หายาก','มหากาพย์','ตำนาน'],EQ_TC=['','#b9b9c8','#5fd37a','#4aa8ff','#c46bff','#ffc83a'];
const EQ_TMUL=[0,1,1.6,2.4,3.4,4.8],EQ_PLUS=.08,EQ_MAXP=10,INV_CAP=200;   // ตีบวก +1 = +8% ของค่าไอเทม (+10 = ×1.8)
const EQ_NAME={w:{wpn:'ดาบยาว',arm:'เกราะนักรบ',acc:'แหวนเขี้ยว'},a:{wpn:'ธนูโค้ง',arm:'เสื้อคลุมนักล่า',acc:'สร้อยขนนก'},t:{wpn:'โล่กลม',arm:'เกราะหนัก',acc:'กำไลเหล็ก'},
  m:{wpn:'คทาลูกแก้ว',arm:'เสื้อคลุมจอมเวท',acc:'เครื่องรางลอยฟ้า'},h:{wpn:'คทากระดิ่ง',arm:'ชุดนักบวช',acc:'กำไลลูกประคำ'}};
/* ค่าพื้นฐานที่ T1 +0 → คูณ EQ_TMUL[tier] และ (1+EQ_PLUS×บวก)
   อาวุธ = +ATK · ชุด = +HP (แทงค์ ×1.5) · เครื่องประดับ: นักรบ/นักยิง = ตีเร็วขึ้น %, นักเวท/ซัพพอร์ต = โอกาสเกจสกิล +1 เพิ่ม, แทงค์ = ลดดาเมจที่ได้รับ % */
function eqVal(it){const m=EQ_TMUL[it.t]*(1+EQ_PLUS*it.p);
  if(it.s==='wpn')return{atk:Math.round(6*m)};if(it.s==='arm')return{hp:Math.round((it.c==='t'?60:40)*m)};
  if(it.c==='w'||it.c==='a')return{spd:+(.04*m).toFixed(3)};if(it.c==='t')return{dr:+(.03*m).toFixed(3)};return{gx:+(.06*m).toFixed(3)}}
function eqTxt(v){return v.atk?'พลังโจมตี +'+v.atk:v.hp?'HP +'+v.hp:v.spd?'ความเร็วโจมตี +'+Math.round(v.spd*100)+'%':v.dr?'ลดดาเมจที่ได้รับ '+Math.round(v.dr*100)+'%':'โอกาสเกจสกิล +1 เพิ่ม '+Math.round(v.gx*100)+'%'}
const STONES=[['s1','หินตีบวก'],['s2','หินมิธริล'],['s3','หินอาดามันไทต์']];
const REF_RATE=[1,1,1,1,.8,.7,.6,.5,.4,.3];   // โอกาสสำเร็จเมื่อตีจาก +p ไป +p+1
function refCost(p){const n=p+1;return n<=4?['s1',n+1]:n<=7?['s2',n-3]:['s3',n-6]}   // +1~+4 หินธรรมดา 2-5 · +5~+7 มิธริล 2-4 · +8~+10 อาดามันไทต์ 2-4
function salvageOf(it){const r={s1:2*it.t};if(it.t>=3)r.s2=it.t-2;if(it.t>=5)r.s3=1;return r}
const DAILY={cave:10,boss:3};
const CAVE_LV=10,BOSS_LV=10;
const caveNeed=L=>L<=1?0:5*L,bossNeed=L=>L<=1?0:5*L;
/* 8.6 อัตราดรอป tier ของบอสแต่ละระดับ: ระดับแรกของช่วง = tier ใหม่ 40% · ระดับที่สอง = 70% (ที่เหลือได้ tier ก่อนหน้า) */
const BOSS_DROP=[null,[[1,1]],[[1,1]],[[1,.6],[2,.4]],[[1,.3],[2,.7]],[[2,.6],[3,.4]],[[2,.3],[3,.7]],[[3,.6],[4,.4]],[[3,.3],[4,.7]],[[4,.6],[5,.4]],[[4,.3],[5,.7]]];
const bossTier=L=>Math.ceil(L/2),bossWave=L=>5*L+3;   // bossTier = tier สูงสุดที่ระดับนั้นดรอปได้
function bossRoll(L,r){const t=BOSS_DROP[L]||[[bossTier(L),1]];let x=r==null?Math.random():r;for(const [tt,p] of t){if(x<p)return tt;x-=p}return t[t.length-1][0]}
const bossDropShort=L=>(BOSS_DROP[L]||[]).map(([t])=>'<em style="color:'+EQ_TC[t]+'">T'+t+'</em>').join('/');
const bossDropTxt=(L,col)=>(BOSS_DROP[L]||[]).map(([t,p])=>(col?'<em style="color:'+EQ_TC[t]+'">':'')+'T'+t+(BOSS_DROP[L].length>1?' '+Math.round(p*100)+'%':'')+(col?'</em>':'')).join(' · ');
function caveReward(L){const r={s1:4+2*L};if(L>=4)r.s2=L-2;if(L>=8)r.s3=L-6;return r}
const BOSS_NAME={w:'ขุนศึกเงา',a:'นายพรานพายุ',t:'ยักษ์ป้อมปราการ',m:'จอมเวทเพลิงทมิฬ',h:'พระธิดาวิญญาณ'};
/* 8.0 สกิลประจำตัวบอสอาชีพ (เกจ 6 = ใช้สกิลบ่อยกว่าตัวปกติ) + ติดตัวทุกบอส: เลือดต่ำกว่า 50% → คลั่ง โจมตี +25% */
const BOSS_SK={
 w:{n:'ทุบพสุธาเงา',d:'ทุบพื้นโดนทุกคน 90% + แถวหน้าช้าลง 2 วิ'},
 a:{n:'ห่าธนูพายุ',d:'ยิงธนู 3 ดอกใส่แถวหลัง ดอกละ 110%'},
 t:{n:'ป้อมปราการทมิฬ',d:'โล่ 20% ของเลือดสูงสุด 6 วิ + กระแทกแถวหน้า 80%'},
 m:{n:'ฝนเพลิงทมิฬ',d:'เพลิงโดนทุกคน 70% + ไฟเผา 3 วิ (วิละ 20%)'},
 h:{n:'โคมวิญญาณ',d:'ฟื้นเลือดฝั่งบอส 12% + ดูดวิญญาณตัวเลือดน้อยสุด 120%'}};
/* 8.0 ตัวบอสอาชีพ (ภาพ assets4/boss_*) — ไม่อยู่ในกาชา ใช้เฉพาะด่านบอส */
const BOSS_CH={};['w','a','t','m','h'].forEach(k=>{BOSS_CH[k]=Object.assign({id:'b'+k,key:'boss_'+k,n:BOSS_NAME[k],role:k,r:'SSR',boss:true,
  frames:{idle:4,attack:5,skill:8},fps:FPS},CHP_('boss_'+k,'assets4'))});
const BOSS_ASSETS=k=>{const m=window.MANIFEST||{},o=[];const c=(m.chars||{})['boss_'+k];if(c)o.push(c.atlas);
  Object.entries(m.fx||{}).forEach(([n,v])=>{if(n.startsWith('bfx_'+k+'_'))o.push(v.src)});return o};
/* 8.1 มอนสเตอร์ถ้ำหิน (assets4/chars/mob_*) — golem = หัวหน้าเวฟสุดท้าย */
const MOB_CH=[['golem','โกเลมคริสตัล','t'],['crystal','วิญญาณคริสตัล','m'],['mole','ตุ่นนักขุด','w']].map(([k,n,role])=>({id:'m'+k,key:'mob_'+k,n,role,r:'R',mob:k,frames:{idle:4,attack:5,skill:8},fps:FPS}));
const MOB_ASSETS=()=>{const m=window.MANIFEST||{};return MOB_CH.map(c=>((m.chars||{})[c.key]||{}).atlas).filter(Boolean)};
