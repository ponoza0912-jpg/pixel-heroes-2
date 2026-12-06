/* ตั้งค่าระบบ — ห้ามใส่ Service Role Key ที่ไฟล์นี้หรือไฟล์ Frontend ใดๆ */
window.PH_CONFIG={
  FUNCTION_URL:'https://nakgpsxksresywxqfdmk.supabase.co/functions/v1/player-auth',
  // Publishable/Anon key ของโปรเจกต์ (ใส่เฉพาะกรณีที่ Edge Function เปิด verify_jwt หรือต้องใช้ apikey)
  // เว้นว่างไว้ = ไม่ส่ง header apikey/Authorization
  ANON_KEY:'',
  SESSION_KEY:'phero_session',      // เก็บ { pid, token, name } (ไม่เก็บ Recovery Code)
  META_KEY:'phero4_cloudmeta',      // สถานะซิงค์: { pid, lastHash, rev, pending }
  ACCT_PREFIX:'phero4_acct_',       // สำเนาเซฟในเครื่องแยกตามบัญชี
  PUSH_DEBOUNCE_MS:3000,            // รอข้อมูลนิ่งก่อนส่งขึ้นคลาวด์
  PUSH_MAXWAIT_MS:10000,            // ส่งอย่างช้าไม่เกินนี้ แม้ข้อมูลยังเปลี่ยนต่อเนื่อง
  PULL_CHECK_MS:15000,              // ก่อนส่ง ถ้าไม่ได้ตรวจคลาวด์เกินเวลานี้ จะตรวจก่อนกันทับข้อมูลจากอุปกรณ์อื่น
  REQUEST_TIMEOUT_MS:15000
};
