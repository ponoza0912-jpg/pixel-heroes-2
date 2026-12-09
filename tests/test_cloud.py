from common import *
from playwright.sync_api import sync_playwright
def newacct(br,email='u@hero.gg',pw='secret1',w=430):
    c=newctx(br,w=w); logs=[]; pg=newpage(c,None,logs); ready(pg); reg(pg,email,pw); wait_game(pg); return c,pg,logs
def to_login(pg):
    pg.click('#bset'); pg.click('#setLogout'); dlg_click(pg,1); pg.wait_for_selector('#authPanel:not(.hidden)',timeout=10000)
def fast_login(pg,email,pw='secret1'): login(pg,email,pw); wait_game(pg)
with sync_playwright() as p:
    br=p.chromium.launch(); ALL=[]
    # ===== C1/C3/C4/C5 =====
    c,pg,logs=newacct(br); ALL+=logs; u=uid(pg); d=fsdoc(pg,u)
    rec('C1 บัญชีใหม่: สร้างเซฟเริ่มต้นที่ players/{uid}/saves/main = { saveData, updatedAt } จากข้อมูลเริ่มต้นของเกม',d['saveData']==FRESH and set(d)=={'saveData','updatedAt'} and 'cloudst' and True)
    pg.evaluate("window.__st=[];new MutationObserver(()=>window.__st.push(document.getElementById('cloudst').textContent)).observe(document.getElementById('cloudst'),{childList:true,characterData:true,subtree:true})")
    w0=counter(pg,'__fbm_writes'); pull1(pg); mem=Sx(pg)
    ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']==mem,10); st=pg.evaluate("window.__st")
    rec('C3 Auto Save: สุ่มตัวละครแล้วบันทึกขึ้น Firestore เองหลัง Debounce และตรงกับในเกม',ok and mem['gems']==100 and len(mem['own'])==1,f"writes={counter(pg,'__fbm_writes')-w0}")
    rec('C3b แสดงสถานะ รอบันทึก/กำลังบันทึก → บันทึกขึ้นคลาวด์แล้ว (พร้อมเวลา)',any('รอบันทึก' in x or 'กำลังบันทึก' in x for x in st) and 'บันทึกขึ้นคลาวด์แล้ว' in pg.inner_text('#cloudst') and re.search(r'\d+:\d+:\d+',pg.inner_text('#cloudst')) is not None,pg.inner_text('#cloudst'))
    w0=counter(pg,'__fbm_writes')
    for i in range(6): pg.evaluate("S.gems+=1;commit()"); pg.wait_for_timeout(120)
    waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==mem['gems']+6,10); pg.wait_for_timeout(500); w=counter(pg,'__fbm_writes')-w0
    rec('C4 Debounce: เปลี่ยนข้อมูล 6 ครั้งใน ~0.7 วินาที เขียน Firestore เพียงไม่กี่ครั้ง (ไม่เขียนทุกครั้ง)',w<=2 and fsdoc(pg,u)['saveData']['gems']==mem['gems']+6,f'writes={w}')
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000); pg.click('#startBtn'); wait_game(pg)
    rec('C5 Reload แล้วเข้าเกมอีกครั้ง ข้อมูลยังอยู่ครบ (เพชร/ตัวละคร)',Sx(pg)['gems']==mem['gems']+6 and len(Sx(pg)['own'])==1)
    # ===== C15 pagehide =====
    pg.evaluate("S.gems+=3;commit()"); local_ok=json.loads(ls(pg,'phero4_u_'+u))['gems']==mem['gems']+9
    pg.evaluate("window.dispatchEvent(new Event('pagehide'))"); ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==mem['gems']+9,5)
    rec('C15 ออกจากหน้า/ซ่อนแท็บ: บันทึกในเครื่องทันที และพยายามส่งขึ้นคลาวด์ทันที (เท่าที่เบราว์เซอร์อนุญาต)',local_ok and ok)
    # ===== C13 empty guard =====
    w0=counter(pg,'__fbm_writes'); pg.evaluate("S=fresh();CloudSave.notify()"); pg.wait_for_timeout(2800)
    rec('C13 ห้ามส่งข้อมูลว่างทับเซฟบนคลาวด์ที่มีความคืบหน้า',counter(pg,'__fbm_writes')==w0 and 'ไม่ส่งข้อมูลว่าง' in pg.inner_text('#cloudst') and len(fsdoc(pg,u)['saveData']['own'])==1,pg.inner_text('#cloudst'))
    c.close()
    # ===== C6 UID isolation =====
    c,pg,logs=newacct(br,'a@hero.gg'); ALL+=logs; uA=uid(pg); pull1(pg); waitfor(pg,lambda:fsdoc(pg,uA)['saveData']['gems']==100,10); sA=Sx(pg)
    to_login(pg); reg(pg,'b@hero.gg','secret1'); wait_game(pg); uB=uid(pg); sB0=Sx(pg)
    iso1=(uA!=uB and sB0==FRESH and ls(pg,'phero4_u_'+uA)!=ls(pg,'phero4_u_'+uB))
    pg.evaluate("S.gems+=77;commit()"); waitfor(pg,lambda:fsdoc(pg,uB)['saveData']['gems']==277,10)
    try: bad=pg.evaluate("window.__FB.loadSave(arguments[0])",uA) if False else pg.evaluate("(u)=>window.__FB.loadSave(u).then(()=>'READ',e=>e.code)",uA)
    except Exception as e: bad='err'
    try: bad2=pg.evaluate("(u)=>window.__FB.writeSave(u,{gems:1,wave:1,own:{},team:[]},()=>true).then(()=>'WROTE',e=>e.code)",uA)
    except Exception as e: bad2='err'
    to_login(pg); fast_login(pg,'a@hero.gg')
    rec('C6 แยกข้อมูลตาม UID: บัญชี B ไม่เห็นเซฟของ A, A กลับมายังได้ข้อมูลเดิม, เซฟในเครื่อง/คลาวด์คนละที่',iso1 and Sx(pg)==sA and fsdoc(pg,uA)['saveData']==sA and fsdoc(pg,uB)['saveData']['gems']==277,f'{uA} vs {uB}')
    rec('C6b ตรวจ UID ก่อนอ่าน/เขียนทุกครั้ง: พยายามอ่าน/เขียนเซฟของ UID อื่นถูกปฏิเสธ (ph/uid-mismatch)',bad=='ph/uid-mismatch' and bad2=='ph/uid-mismatch',f'{bad},{bad2}')
    c.close()
    # ===== C2 existing cloud save on fresh device =====
    c,pg,logs=newacct(br,'old@hero.gg'); ALL+=logs; u=uid(pg); to_login(pg)
    fsput(pg,u,A); pg.evaluate("u=>{localStorage.removeItem('phero4_u_'+u);localStorage.removeItem('phero4_cm_'+u);localStorage.removeItem('phero4_u_'+u+'_autobak')}",u)
    w0=counter(pg,'__fbm_writes'); fast_login(pg,'old@hero.gg')
    rec('C2 มีเซฟเดิมบนคลาวด์ (อุปกรณ์ใหม่): โหลดกลับเข้าเกมครบ ตัวละคร/ทีม/ด่าน และไม่เขียนทับคลาวด์',Sx(pg)==A and counter(pg,'__fbm_writes')==w0 and fsdoc(pg,u)['saveData']==A,f"gems={Sx(pg)['gems']}")
    c.close()
    # ===== C7 load failure never writes =====
    c=newctx(br); logs=[]; pg=newpage(c,None,logs); ready(pg); flag(pg,fsNet=True); w0=counter(pg,'__fbm_writes'); reg(pg,'fail@hero.gg','secret1')
    pg.wait_for_selector('#lErr:not(.hidden)',timeout=12000); u=uid(pg); msg=pg.inner_text('#lErrMsg'); btns=pg.evaluate("[...document.querySelectorAll('#lErrBtns button')].map(b=>b.textContent)")
    rec('C7 โหลดเซฟคลาวด์ไม่สำเร็จ (Network Error): แจ้งเตือน ไม่เข้าเกม และ "ไม่สร้าง/เขียนเซฟเริ่มต้นทับ"',('ไม่ได้เขียนอะไรทับ' in msg) and fsdoc(pg,u) is None and counter(pg,'__fbm_writes')==w0 and 'ลองอีกครั้ง' in btns and 'กลับหน้า Title' in btns and not pg.is_visible('#gameRoot'),msg)
    clearflags(pg); pg.click('#lErrBtns button:first-child'); wait_game(pg)
    rec('C7b แก้เครือข่ายแล้วกด "ลองอีกครั้ง": โหลดสำเร็จ จึงสร้างเซฟเริ่มต้นและเข้าเกม',fsdoc(pg,u)['saveData']==FRESH)
    # ===== C8 permission denied =====
    to_login(pg); login(pg,'fail@hero.gg','secret1',submit=False); flag(pg,fsDeny=True); w0=counter(pg,'__fbm_writes'); pg.click('#loginSubmitBtn')
    pg.wait_for_selector('#lErr:not(.hidden)',timeout=12000); m8=pg.inner_text('#lErrMsg')
    rec('C8 Firestore ปฏิเสธสิทธิ์ (permission-denied): แจ้งให้ตรวจกฎ ไม่เข้าเกม ไม่เขียนข้อมูล',('สิทธิ์' in m8) and counter(pg,'__fbm_writes')==w0 and not pg.is_visible('#gameRoot'),m8)
    c.close()
    # ===== C9 write failure =====
    c,pg,logs=newacct(br,'wf@hero.gg'); ALL+=logs; u=uid(pg); flag(pg,fsWriteFail=True); pull1(pg); mem=Sx(pg); pg.wait_for_timeout(3500)
    st=pg.inner_text('#cloudst'); local=json.loads(ls(pg,'phero4_u_'+u))
    rec('C9 บันทึกขึ้น Firestore ไม่สำเร็จระหว่างเล่น: แสดง "บันทึกไม่สำเร็จ" ข้อมูลยังอยู่ในเครื่อง และเซฟบนคลาวด์เดิมไม่เสีย',('ไม่สำเร็จ' in st) and local==mem and fsdoc(pg,u)['saveData']==FRESH,st)
    clearflags(pg); ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']==mem,12)
    rec('C9b เครือข่ายกลับมา: ระบบลองบันทึกซ้ำเองสำเร็จ (Retry/Backoff) สถานะกลับเป็น "บันทึกแล้ว"',ok and 'บันทึกขึ้นคลาวด์แล้ว' in pg.inner_text('#cloudst'))
    c.close()
    # ===== C10 offline / online =====
    c,pg,logs=newacct(br,'off@hero.gg'); ALL+=logs; u=uid(pg); pull1(pg); waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==100,10)
    c.set_offline(True); pg.wait_for_timeout(300); pg.evaluate("S.gems+=5;commit()"); pg.wait_for_timeout(2800)
    meta=json.loads(ls(pg,'phero4_cm_'+u)); loc=json.loads(ls(pg,'phero4_u_'+u))['gems']
    rec('C10 ออฟไลน์: เซฟลงเครื่องต่อ แสดงสถานะออฟไลน์ ไม่ส่งขึ้นคลาวด์ และเก็บ pending ไว้',loc==105 and 'ออฟไลน์' in pg.inner_text('#cloudst') and fsdoc(pg,u)['saveData']['gems']==100,pg.inner_text('#cloudst'))
    c.set_offline(False); ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==105,10)
    rec('C10b กลับมาออนไลน์: ส่งข้อมูลที่ค้างขึ้นคลาวด์เอง',ok)
    # offline start (session valid but network down at verify)
    pg.evaluate("S.gems+=1;commit()"); waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==106,10)
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000); flag(pg,net=True); w0=counter(pg,'__fbm_writes'); pg.click('#startBtn')
    pg.wait_for_selector('#lErr:not(.hidden)',timeout=12000); btns=pg.evaluate("[...document.querySelectorAll('#lErrBtns button')].map(b=>b.textContent)")
    rec('C10c เปิดเกมตอนออนไลน์ไม่ได้: บล็อกไว้ก่อน (ยังไม่ยืนยันบัญชี) และเสนอ "เล่นต่อด้วยสำเนาในเครื่อง" ให้ผู้เล่นเลือกเอง',any('สำเนาในเครื่อง' in b for b in btns) and not pg.is_visible('#gameRoot'),str(btns))
    pg.click('#lErrBtns button:nth-child(2)'); wait_game(pg); un=pg.inner_text('#cloudst'); pg.evaluate("S.gems+=2;commit()"); pg.wait_for_timeout(2800)
    rec('C10d เล่นออฟไลน์ด้วยสำเนาในเครื่อง: ไม่ส่งข้อมูลขึ้นคลาวด์จนกว่าจะยืนยันกับคลาวด์ได้',('ยังไม่ได้ยืนยัน' in un) and counter(pg,'__fbm_writes')==w0 and fsdoc(pg,u)['saveData']['gems']==106,un)
    clearflags(pg); ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==108,20)
    rec('C10e เครือข่ายกลับมา: ยืนยันกับคลาวด์ได้แล้วส่งข้อมูลที่ค้างขึ้นไป โดยไม่ทับข้อมูลใหม่ด้วยข้อมูลเก่า',ok,f"cloud={fsdoc(pg,u)['saveData']['gems']}")
    c.close()
    # ===== C11 conflict =====
    c,pg,logs=newacct(br,'cf@hero.gg'); ALL+=logs; u=uid(pg); pull1(pg); waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==100,10); base=fsdoc(pg,u)['saveData']
    other=json.loads(json.dumps(base)); other['gems']=5000; fsput(pg,u,other)   # จำลอง "อุปกรณ์อื่น" เขียนเซฟใหม่กว่า
    pg.evaluate("S.gems+=1;commit()"); pg.wait_for_selector('#dlg:not(.hidden)',timeout=10000); body=pg.inner_text('#dlgBody')
    dlg_click(pg,1); pg.wait_for_timeout(600); bk=pg.evaluate("getBk().map(b=>b.why)")
    rec('C11 ความขัดแย้ง (อุปกรณ์อื่นแก้เซฟบนคลาวด์ไปก่อน): ไม่เขียนทับเงียบๆ ขึ้นให้เลือก; เลือกคลาวด์ → ใช้ข้อมูลคลาวด์ และสำรองเซฟในเครื่องไว้',('ไม่ตรงกัน' in pg.evaluate("document.getElementById('dlgTitle').textContent") or 'คลาวด์' in body) and Sx(pg)['gems']==5000 and fsdoc(pg,u)['saveData']['gems']==5000 and any('ก่อนใช้ข้อมูลคลาวด์' in w for w in bk),str(bk))
    other['gems']=9000; fsput(pg,u,other); pg.evaluate("S.gems+=1;commit()"); pg.wait_for_selector('#dlg:not(.hidden)',timeout=10000); dlg_click(pg,2)
    ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==5001,10); bk=pg.evaluate("getBk().map(b=>b.why)")
    rec('C11b เลือก "ใช้ข้อมูลในเครื่อง": เขียนทับคลาวด์ได้ และสำรองสำเนาคลาวด์เดิมไว้',ok and any('สำเนาคลาวด์' in w for w in bk))
    c.close()
    # ===== C12 legacy adoption =====
    c=newctx(br); logs=[]; pg=newpage(c,None,logs); ready(pg); pg.evaluate("r=>localStorage.setItem('phero4',r)",json.dumps(A)); legacy=ls(pg,'phero4')
    reg(pg,'leg@hero.gg','secret1'); pg.wait_for_selector('#dlg:not(.hidden)',timeout=12000); t=pg.inner_text('#dlgTitle'); dlg_click(pg,1); wait_game(pg); u=uid(pg)
    ok=waitfor(pg,lambda:fsdoc(pg,u) and fsdoc(pg,u)['saveData']==A,10)
    rec('C12 เซฟเดิมในเครื่อง (Key phero4): ถามก่อนนำขึ้นบัญชีใหม่ → นำขึ้นคลาวด์ครบ ตัวละคร/ทีม/ด่าน และไม่ลบเซฟเดิม',('เซฟเดิม' in t) and ok and Sx(pg)==A and ls(pg,'phero4')==legacy)
    c.close()
    c=newctx(br); logs=[]; pg=newpage(c,None,logs); ready(pg); pg.evaluate("r=>localStorage.setItem('phero4',r)",json.dumps(A)); legacy=ls(pg,'phero4')
    reg(pg,'leg2@hero.gg','secret1'); pg.wait_for_selector('#dlg:not(.hidden)',timeout=12000); dlg_click(pg,2); wait_game(pg); u=uid(pg)
    rec('C12b เลือก "เริ่มบัญชีใหม่": ได้เซฟเริ่มต้น และเซฟเดิมในเครื่องไม่ถูกแตะ',Sx(pg)==FRESH and fsdoc(pg,u)['saveData']==FRESH and ls(pg,'phero4')==legacy)
    c.close()
    errs=[l for l in ALL if l[0]=='pageerror']
    rec('C16 ไม่มี JavaScript error ตลอดการทดสอบ Cloud Save',not errs,str(errs[:2]))
    br.close()
summary()
