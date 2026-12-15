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


## UI ใหม่ (ธีมวัดญี่ปุ่นกลางคืน, 16:9)
- ไฟล์: css/ui.css, js/gameui.js, assets/bg.webp, assets/ui/*  (หน้า Title / เมนู / ต่อสู้ / จัดทีม 3 ทีม×4 / กระเป๋า / กาชา)
- ทีมเก็บใน save เป็น `teams` + `activeTeam` (ฟิลด์ `team` ยังเป็นทีมที่ใช้งานอยู่เพื่อความเข้ากันได้)
- **ต้อง Publish firestore.rules ใหม่** ใน Firebase Console (เพิ่มการรองรับ `teams`)
- tests/ ยังเป็นชุดเก่า (อ้างอิง DOM เดิม) — ยังไม่ได้ปรับให้ตรงกับ UI ใหม่
