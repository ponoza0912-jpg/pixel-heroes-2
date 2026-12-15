# PIXEL HEROES — Firebase Login + Cloud Save (GitHub Pages)

เกม Web RPG 4v4 Auto Battle เดิม + หน้า Title/Login ดีไซน์จาก Gemini + Firebase Authentication + Cloud Firestore

## โครงสร้างไฟล์
```
index.html                หน้าเดียว: Title/Login/Register, Settings, Loading, เกม
css/title.css             สไตล์ Title/การ์ด Login/โมดัล (ไม่พึ่ง Tailwind CDN)   css/game.css  สไตล์เกมเดิม
js/firebase-adapter.js    ตัวเชื่อม Firebase Modular SDK 10.14.1 (โหลดจาก CDN ของ Google) — มี Firebase Config ของโปรเจกต์
js/auth.js                Authentication Manager + UI (Email/Password, Forgot, Logout, Remember — ไม่มี Google Login)
js/cloudsave.js           Cloud Save Manager (Firestore: players/{uid}/saves/main)
js/flow.js                ตัวควบคุมสถานะ TITLE → LOADING → GAME (Progress Bar = ขั้นตอนจริง)
js/title.js               ฉากหลังพิกเซล + เสียง      js/sprites.js  ข้อมูลตัวละคร/ตัววาดสไปรต์
js/game.js                เกมเดิมทั้งหมด (ต่อสู้/กาชา/ตัวละคร/ด่าน/บอส/Save Manager) แก้เฉพาะจุดเชื่อมต่อ
firestore.rules           กฎความปลอดภัยของ Firestore  ·  firebase.json (ไว้ deploy rules ด้วย CLI)
tests/                    สคริปต์ทดสอบ + SDK จำลอง
```

## สิ่งที่ต้องตั้งค่าใน Firebase Console (โปรเจกต์ pixel-heroes-ace94) — ทำครั้งเดียว
1. **Authentication → Sign-in method** เปิดเฉพาะ **Email/Password**
   - ไม่เปิด Anonymous / Facebook
2. **Authentication → Settings → Authorized domains** เพิ่มโดเมนที่ใช้เล่นจริง เช่น `ชื่อผู้ใช้.github.io` (และ `localhost` ถ้าทดสอบในเครื่อง)
   - ถ้าไม่เพิ่ม Google Login จะขึ้น `auth/unauthorized-domain`
3. **Firestore Database → Create database** (เลือกโหมด Production) แล้วไปแท็บ **Rules**
4. **คัดลอกเนื้อหาไฟล์ `firestore.rules` ไปวางทั้งหมด → กด Publish**
   (หรือใช้ CLI: `firebase deploy --only firestore:rules --project pixel-heroes-ace94`)
5. (แนะนำ) Authentication → Settings → ตั้งค่า Password policy / เปิด Email enumeration protection ตามต้องการ

### กฎที่ใช้ (สรุป)
- ต้อง Login และ `request.auth.uid == uid` ใน Path `players/{uid}/saves/main` เท่านั้น
- เขียนได้เฉพาะ field `saveData` (Map ที่มี gems/wave/own/team) กับ `updatedAt` (= เวลาเซิร์ฟเวอร์)
- ห้ามลบเอกสาร, ทุก path อื่นถูกปิด ไม่มี `allow ... if true`

## Deploy GitHub Pages
อัปโหลดทุกไฟล์ในโฟลเดอร์นี้ขึ้น repo (ให้ `index.html` อยู่ราก) → Settings → Pages → Deploy from branch → `main` / `(root)`
ต้องเปิดผ่าน `https://` (หรือ localhost) เพราะใช้ ES Module + Firebase Auth

## การทำงาน
- เปิดเว็บ → ตรวจสถานะ Firebase Auth → ยังไม่ Login: แสดงการ์ด Login/Register · Login แล้ว: แสดงปุ่ม "เริ่มเกม"
- Login/สมัครสำเร็จ (หรือกดเริ่มเกม) → ตรวจบัญชี → โหลดไฟล์เกม → โหลดเซฟจาก Firestore → ตรวจข้อมูล → เตรียมตัวละคร → เข้าเกม (ข้ามขั้นตอนไม่ได้)
- **เซฟ:** เกมบันทึกในเครื่อง (`phero4_u_<uid>`) ทันทีเมื่อข้อมูลเปลี่ยน และส่งขึ้น Firestore หลังข้อมูลนิ่ง ~2 วินาที (อย่างช้า 8 วินาที) · แสดงสถานะ กำลังบันทึก/บันทึกแล้ว/บันทึกไม่สำเร็จ
- **กันเขียนทับ:** เขียนด้วย transaction แบบ compare-and-swap · ถ้าอุปกรณ์อื่นแก้เซฟไปก่อน จะถามให้เลือก (อีกชุดถูกสำรองไว้) · โหลดคลาวด์ไม่สำเร็จ = ไม่เขียนอะไรเลย · ไม่ส่งข้อมูลว่างทับ
- **เซฟเดิมในเครื่อง (`phero4`)**: ไม่ถูกลบ/แก้ ถ้าบัญชีใหม่ยังไม่มีเซฟบนคลาวด์ จะถามว่าจะนำเซฟเดิมขึ้นบัญชีหรือไม่
- **ออฟไลน์:** เก็บในเครื่องแล้วส่งเองเมื่อออนไลน์ · ถ้าเปิดเกมตอนออนไลน์ไม่ได้ จะบล็อกก่อน แต่มีตัวเลือก "เล่นต่อด้วยสำเนาในเครื่อง" (ยังไม่ยืนยันบัญชี ไม่ส่งขึ้นคลาวด์จนกว่าจะยืนยันได้)
- **Logout:** บันทึกข้อมูลล่าสุดก่อนออก → signOut → รีโหลดหน้า (ล้างหน่วยความจำ) → กลับ Title
- ระบบ สำรอง/ย้ายข้อมูล (Export/Import รหัสเซฟ และไฟล์ JSON) ยังอยู่ครบ (เมนู ⚙️ ตั้งค่า → 🧰)

## ข้อจำกัดที่ต้องรู้
- การส่งขึ้นคลาวด์ตอนปิดแท็บ "ทำเต็มที่เท่าที่เบราว์เซอร์อนุญาต" ถ้าส่งไม่ทัน ข้อมูลยังอยู่ในเครื่องและจะส่งต่อเมื่อเข้าเกมครั้งถัดไป
- เกมเดิมไม่มี Gold / Level-EXP ผู้เล่น / ไอเทม / อุปกรณ์ / ภารกิจ จึงไม่มีให้เซฟ (เซฟประกอบด้วย gems, best, wave, own, team, pity, tut)
- ปุ่ม "รีเซ็ต" เดิมถูกซ่อน เพื่อกันล้างเซฟบนคลาวด์โดยไม่ตั้งใจ
- ไม่ได้เปิด Firebase Analytics (ไม่จำเป็นกับระบบนี้)


## UI แนวตั้ง 9:16 (ธีมวัดญี่ปุ่นกลางคืน ม่วง/น้ำเงิน/ทอง)
- สเตจ `#stage` เป็นแนวตั้ง: กว้าง = min(100vw, 100dvh×9/16), สูงเต็มจอได้ถึง 9:20 (มือถือจอยาว) รองรับ safe area (`env(safe-area-inset-*)`)
  บนจอกว้าง/แนวนอนสเตจจะอยู่กึ่งกลาง ไม่มีข้อความให้หมุนจอ (ลบ `#rotate` แล้ว)
- ฉากวาด (Canvas) ใช้พิกัด 540×CH_ (CH_ = 960–1200 ตามความสูงจริงของจอ, ปรับใน `Title.fit()`) ไม่ใช่การยืดภาพ
  ศัตรูอยู่ครึ่งบน ฮีโร่อยู่ครึ่งล่าง (`bpos()` ใน game.js)
- ไฟล์ที่เกี่ยวข้อง: css/ui.css, js/gameui.js, js/title.js, assets/bg.webp, assets/ui/*
- ทีมเก็บใน save เป็น `teams` + `activeTeam` (ฟิลด์ `team` ยังเป็นทีมที่ใช้งานอยู่เพื่อความเข้ากันได้)
- **ต้อง Publish firestore.rules ใหม่** ใน Firebase Console (เพิ่มการรองรับ `teams`) และเปิดเฉพาะ Email/Password
- ปุ่ม Backup/Export/Import/Cloud Save ถูกซ่อนจากหน้าเกม (โค้ดเดิมยังอยู่ใน `#legacy` ที่ซ่อนไว้)

## ทดสอบ (tests/)
รัน `python3 -m http.server 8123` ในโฟลเดอร์โปรเจกต์ แล้วรัน `python3 test_layout.py` (เลย์เอาต์ 360x800 / 390x844 / 432x960),
`test_ui_auth.py`, `test_cloud.py`, `test_game.py` (ใช้ Firebase SDK จำลอง ไม่ใช่ Firebase จริง — แก้พาธ /home/claude/... ในสคริปต์ให้ตรงเครื่องก่อน)

## ตัวละครชุดใหม่ / สนามรบ / กาชา (อัปเดตล่าสุด)
- ตัวละคร 4 ตัว (ระดับ R): คาเสะ (ดาบคู่), สึกิ (คาตานะ), ฮานะ (ผู้รักษา), เท็ตสึ (แทงค์) — แก้ชื่อ/สกิล/ตัวคูณ/อัตรากาชา/เพชรเริ่มต้นที่ `js/chars.js`
- ภาพทั้งหมดสร้างจาก `assets_src/` ด้วย `python3 tools/build_assets.py` (ต้องมี numpy, scipy, Pillow) → `assets/chars|fx|portraits|ui` + `assets/manifest.json` และ `assets/manifest.js`
- สนามรบแนวตั้ง: ฝั่งเรายืนซ้าย ศัตรูยืนขวา หันเข้าหากัน · กาชาใหม่: `js/gacha.js` (ชาร์จ → แฟลช → เปิดการ์ด, ปุ่มข้าม/ยืนยัน)
- แผงดีบัก: เปิดเกมด้วย `?debug=1` (เพิ่มเพชร, ไปเวฟ, สกิลพร้อม, บังคับผลกาชา)
- เซฟรุ่นใหม่ `v:5` (key `phero5_u_<uid>`): เซฟ/รหัสสำรองของตัวละครชุดเดิมจะไม่ถูกนำกลับมา (คลาวด์ที่ไม่ใช่ v5 ถูกเริ่มใหม่และเขียนทับ)
- อัปโหลดขึ้น GitHub Pages ทั้งโฟลเดอร์ (ต้องมีโฟลเดอร์ `assets/` ครบ; `assets_src/` และ `tools/` ไม่จำเป็นต่อการเล่น)

## โฟลเดอร์ภาพ (แยกให้อัปโหลดผ่านเว็บ GitHub ได้ ครั้งละไม่เกิน 100 ไฟล์)
- `assets1/` (29 ไฟล์): ตัวละคร เอฟเฟกต์ ภาพเหมือน พื้นหลัง manifest
- `assets2/` (78 ไฟล์): ชิ้นส่วน UI ทั้งหมด
- ไฟล์โค้ด (index.html, css/, js/ ฯลฯ) 19 ไฟล์
