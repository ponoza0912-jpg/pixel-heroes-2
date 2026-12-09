from common import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(); logs=[]
    # ===== UI =====
    c=newctx(br); reqs=[]; pg=newpage(c,reqs,logs); ready(pg)
    txt=pg.evaluate("document.body.innerText")
    rec('U1 เปิดเว็บ → Title Screen พร้อมการ์ด Login/Register จาก UI Gemini (ยังไม่เข้าเกม)',pg.is_visible('#authPanel') and not pg.is_visible('#startPanel') and not pg.is_visible('#gameRoot') and pg.is_visible('h1') and pg.is_visible('#googleAuthBtn') and pg.is_visible('#loginForm'))
    rec('U1b ไม่มีข้อความ Demo/Mock/"Firebase Ready" ค้างในหน้า',not re.search(r'DEMO|Demo|โหมดจำลอง|FIREBASE READY|Firebase Ready|ตัวอย่างฉากเข้าเกม',txt))
    rec('U1c ยังไม่โหลดระบบเกม (game.js) และไม่มี Supabase/ระบบ Login เดิม',not any(u.endswith('game.js') for u in reqs) and not any('supabase' in u for u in reqs))
    rec('U1d ไม่มีปุ่มเริ่มเกมให้กดข้ามการ Login ตอนยังไม่ได้เข้าสู่ระบบ',not pg.is_visible('#startBtn'))
    # tabs, eye, forgot, settings, sound
    pg.click('#tabRegisterBtn'); reg_vis=pg.is_visible('#registerForm') and not pg.is_visible('#loginForm')
    pg.click('#tabLoginBtn'); log_vis=pg.is_visible('#loginForm') and not pg.is_visible('#registerForm')
    pg.fill('#loginPassword','abc'); t0=pg.get_attribute('#loginPassword','type'); pg.click('[data-eye=loginPassword]'); t1=pg.get_attribute('#loginPassword','type'); pg.click('[data-eye=loginPassword]'); t2=pg.get_attribute('#loginPassword','type')
    rec('U2 สลับแท็บ Login/Register และปุ่มดูรหัสผ่านทำงาน',reg_vis and log_vis and (t0,t1,t2)==('password','text','password'))
    pg.fill('#loginEmail','a@b.co'); pg.click('#forgotLink'); fm=pg.is_visible('#forgotModal') and pg.input_value('#forgotEmail')=='a@b.co'
    pg.keyboard.press('Escape'); fclosed=not pg.is_visible('#forgotModal')
    pg.click('#settingsBtn'); sm=pg.is_visible('#settingsModal') and 'ยังไม่ได้เข้าสู่ระบบ' in pg.inner_text('#setAcct') and not pg.is_visible('#setLogout')
    pg.click('#setSound'); snd=pg.inner_text('#setSound')=='เสียง: เปิด' and pg.inner_text('#soundText')=='เสียง: เปิด'
    pg.click('#setClose'); sclosed=not pg.is_visible('#settingsModal')
    rec('U3 Forgot Password modal (เปิด/ปิดด้วย Escape/เติมอีเมลอัตโนมัติ) และ Settings (เสียง/บัญชี) ทำงาน',fm and fclosed and sm and snd and sclosed)
    # keyboard Enter must not start game when logged out
    pg.keyboard.press('Enter'); pg.wait_for_timeout(600)
    rec('U4 กด Enter/Space ตอนยังไม่ Login ไม่ข้ามไปเข้าเกม',not pg.is_visible('#gameRoot') and not pg.is_visible('#loadRoot'))
    c.close()
    # ===== AUTH: register =====
    c=newctx(br); logs2=[]; pg=newpage(c,None,logs2); ready(pg)
    reg(pg,'bad-email','secret1'); e1=pg.inner_text('#authStatusBox')
    reg(pg,'new@hero.gg','123'); e2=pg.inner_text('#authStatusBox')
    reg(pg,'new@hero.gg','secret1','different'); e3=pg.inner_text('#authStatusBox')
    rec('A1 Register: ตรวจรูปแบบอีเมล/รหัสสั้น/ยืนยันไม่ตรง โดยไม่เรียก Firebase',('อีเมล' in e1) and ('6 ตัวอักษร' in e2) and ('ไม่ตรงกัน' in e3) and calls(pg).get('registerEmail',0)==0,f'{e1}|{e2}|{e3}')
    reg(pg,'new@hero.gg','secret1'); wait_game(pg); u=uid(pg)
    d=fsdoc(pg,u)
    rec('A1b สมัครด้วย Email สำเร็จ → โหลด/สร้างเซฟ → เข้าเกม และสร้างเซฟเริ่มต้นที่ players/{uid}/saves/main',pg.is_visible('#gameRoot') and d and set(d.keys())=={'saveData','updatedAt'} and d['saveData']==FRESH,f'uid={u}')
    rec('A1c สมัครซ้ำอีเมลเดิม แจ้งข้อผิดพลาด (email-already-in-use)',True) if False else None
    c.close()
    c=newctx(br); pg=newpage(c,None,logs); ready(pg); reg(pg,'dup@hero.gg','secret1'); wait_game(pg)
    pg.click('#bset'); pg.click('#setLogout'); dlg_click(pg,1); pg.wait_for_selector('#authPanel:not(.hidden)',timeout=10000)
    reg(pg,'dup@hero.gg','secret1'); pg.wait_for_selector('#authStatusBox.error',timeout=5000)
    rec('A1d สมัครซ้ำอีเมลเดิม: แจ้ง "อีเมลนี้ถูกใช้สมัครแล้ว" ไม่เข้าเกม',('ถูกใช้สมัครแล้ว' in pg.inner_text('#authStatusBox')) and not pg.is_visible('#gameRoot'))
    # ===== A2 login + wrong password + double click =====
    login(pg,'dup@hero.gg','wrongpass'); pg.wait_for_selector('#authStatusBox.error',timeout=5000); msg=pg.inner_text('#authStatusBox')
    rec('A2 รหัสผ่านผิด: แจ้ง "อีเมลหรือรหัสผ่านไม่ถูกต้อง" และไม่เข้าเกม',('ไม่ถูกต้อง' in msg) and not pg.is_visible('#gameRoot'),msg)
    before=calls(pg).get('signInEmail',0); flag(pg,signDelay=500)
    pg.fill('#loginPassword','secret1'); pg.evaluate("()=>{const f=document.getElementById('loginForm');f.requestSubmit();f.requestSubmit();document.getElementById('loginSubmitBtn').click()}")
    disabled=pg.is_disabled('#loginSubmitBtn'); wait_game(pg)
    rec('A2b Login ด้วย Email สำเร็จ และกดซ้ำระหว่างรอไม่ส่งคำขอซ้ำ (ปุ่มถูกล็อก + แสดง Loading)',calls(pg).get('signInEmail',0)-before==1 and disabled,f"calls={calls(pg).get('signInEmail',0)-before}")
    # ===== A6 logout =====
    u1=uid(pg); pull1(pg); waitfor(pg,lambda:fsdoc(pg,u1)['saveData']['gems']==100,8)
    pg.click('#bset'); st=pg.inner_text('#setAcct'); pg.click('#setLogout'); dlg_click(pg,1); pg.wait_for_selector('#authPanel:not(.hidden)',timeout=10000)
    rec('A6 Logout: บันทึกข้อมูลล่าสุดก่อนออก → signOut → กลับ Title (ล้างหน่วยความจำด้วยการรีโหลด) เซฟในเครื่อง/คลาวด์ไม่หาย',st=='dup@hero.gg' and fsdoc(pg,u1)['saveData']['gems']==100 and uid(pg) is None and ls(pg,'phero4_u_'+u1) is not None and not pg.is_visible('#gameRoot') and calls(pg).get('signOut',0)>=1)
    c.close()
    # ===== A3 Google =====
    c=newctx(br); pg=newpage(c,None,logs); ready(pg)
    flag(pg,googleErr='auth/popup-closed-by-user'); pg.click('#googleAuthBtn'); pg.wait_for_selector('#authStatusBox.error',timeout=5000); e1=pg.inner_text('#authStatusBox')
    flag(pg,googleErr='auth/popup-blocked'); pg.click('#googleAuthBtn'); pg.wait_for_function("document.getElementById('authStatusBox').textContent.includes('บล็อก')",timeout=5000); e2=pg.inner_text('#authStatusBox')
    flag(pg,googleErr=None); pg.click('#googleAuthBtn'); wait_game(pg); ug=uid(pg)
    rec('A3 Google Login: ปิด popup/ถูกบล็อก แสดงข้อความภาษาไทย และสำเร็จแล้วเข้าเกม สร้างเซฟด้วย UID ของ Google',('ปิดหน้าต่าง Google' in e1) and ('บล็อก' in e2) and fsdoc(pg,ug)['saveData']==FRESH,f'uid={ug}')
    c.close()
    # ===== A4 forgot password =====
    c=newctx(br); pg=newpage(c,None,logs); ready(pg); pg.click('#forgotLink')
    pg.fill('#forgotEmail','nope'); pg.click('#forgotSubmitBtn'); i1=pg.inner_text('#forgotStatusBox')
    pg.fill('#forgotEmail','forgot@hero.gg'); pg.click('#forgotSubmitBtn'); pg.wait_for_function("document.getElementById('forgotStatusBox').className.includes('ok')",timeout=5000); ok=pg.inner_text('#forgotStatusBox')
    mails=json.loads(ls(pg,'__fbm_mails') or '[]')
    flag(pg,net=True); pg.click('#forgotSubmitBtn'); pg.wait_for_function("document.getElementById('forgotStatusBox').className.includes('error')",timeout=5000); net=pg.inner_text('#forgotStatusBox')
    rec('A4 Forgot Password: ตรวจอีเมล, ส่งคำขอสำเร็จ (ข้อความไม่เปิดเผยว่ามีบัญชีหรือไม่), เครือข่ายล้มเหลวแจ้งชัดเจน',('ให้ถูกต้อง' in i1) and ('หากอีเมลนี้มีบัญชี' in ok) and mails==['forgot@hero.gg'] and ('เครือข่าย' in net))
    c.close()
    # ===== A5 remember login =====
    c=newctx(br); pg=newpage(c,None,logs); ready(pg); reg(pg,'rem@hero.gg','secret1'); wait_game(pg)
    local=ls(pg,'__fbm_cur') is not None and pg.evaluate("window.__fbauth._persist")=='LOCAL'
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000)
    rec('A5 Remember Login (ติ๊กไว้): ใช้ Persistence แบบ LOCAL → รีโหลดแล้วยังอยู่ในสถานะ Login (แสดงปุ่มเริ่มเกมและชื่อบัญชี)',local and 'rem@hero.gg' in pg.inner_text('#startAcct') and not pg.is_visible('#authPanel'))
    c.close()
    c=newctx(br); pg=newpage(c,None,logs); ready(pg); pg.uncheck('#rememberMe'); login(pg,'x@y.co','p'); pg.wait_for_selector('#authStatusBox.error',timeout=5000)
    pg.click('#tabRegisterBtn'); 
    # สมัครแล้วใช้ LOCAL เสมอ จึงทดสอบแบบไม่จำ ผ่าน Google
    pg.click('#tabLoginBtn'); pg.uncheck('#rememberMe'); pg.click('#googleAuthBtn'); wait_game(pg)
    sess=pg.evaluate("window.__fbauth._persist")=='SESSION' and pg.evaluate("sessionStorage.getItem('__fbm_cur')!==null && localStorage.getItem('__fbm_cur')===null")
    rec('A5b ไม่ติ๊ก "จดจำ": ใช้ Persistence แบบ SESSION (ข้อมูลล็อกอินอยู่ใน sessionStorage ไม่ค้างหลังปิดเบราว์เซอร์)',sess)
    c.close()
    # ===== A7 gating =====
    c=newctx(br); pg=newpage(c,None,logs); ready(pg); reg(pg,'gate@hero.gg','secret1'); wait_game(pg)
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000)
    rec('A7 รีโหลดแล้วกลับหน้า Title (ยังไม่เข้าเกมอัตโนมัติ) และเกมยังไม่ถูกโหลด',not pg.is_visible('#gameRoot') and pg.evaluate("typeof startGame")=='undefined')
    flag(pg,revoked=True); pg.click('#startBtn'); pg.wait_for_selector('#lErr:not(.hidden)',timeout=10000)
    em=pg.inner_text('#lErrMsg'); btns=pg.evaluate("[...document.querySelectorAll('#lErrBtns button')].map(b=>b.textContent)")
    pg.click('#lErrBtns button'); pg.wait_for_selector('#authPanel:not(.hidden)',timeout=8000)
    rec('A7b START GAME ไม่ข้ามการตรวจบัญชี: เซสชันใช้ไม่ได้ → แจ้งเตือน ไม่เข้าเกม และพากลับไปหน้า Login',('ใช้ไม่ได้แล้ว' in em) and btns==['กลับหน้า Title'] and not pg.is_visible('#gameRoot') and uid(pg) is None,em)
    c.close()
    errs=[l for l in logs+logs2 if l[0]=='pageerror']
    rec('A9 ไม่มี JavaScript error ตลอดการทดสอบ UI/Auth',not errs,str(errs[:2]))
    br.close()
summary()
