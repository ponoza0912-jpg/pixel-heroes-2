ชุดทดสอบอัตโนมัติ (Playwright for Python + Chromium)
- ใช้ SDK จำลองใน tests/mock_sdk/ แทน Firebase จริง (ดักคำขอไปที่ www.gstatic.com/firebasejs/10.14.1/*.js)
  จึงทดสอบตรรกะของเกม/ตัวเชื่อม Firebase ได้ แต่ "ไม่ใช่" การทดสอบกับ Firebase จริง
- วิธีรัน: python3 -m http.server 8123 (ในโฟลเดอร์โปรเจกต์) แล้วรัน python3 test_ui_auth.py ฯลฯ
- พาธบางส่วนในสคริปต์ชี้ไปโฟลเดอร์ทำงานของผู้พัฒนา (/home/claude/ph3) ให้แก้ให้ตรงเครื่องคุณก่อนรัน
