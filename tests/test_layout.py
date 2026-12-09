from common import *
from playwright.sync_api import sync_playwright
VPS=[('มือถือแนวตั้ง 390x844',390,844,'portrait'),('มือถือแนวนอน 844x390',844,390,'landscape'),('แท็บเล็ต 768x1024',768,1024,'tablet'),('เดสก์ท็อป 1366x768',1366,768,'desktop')]
rect=lambda pg,s:pg.evaluate("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{t:r.top,b:r.bottom,l:r.left,r:r.right,w:r.width,h:r.height}}",s)
noh=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1&&document.body.scrollWidth<=window.innerWidth+1")
with sync_playwright() as p:
    br=p.chromium.launch(); logs=[]
    for name,w,h,tag in VPS:
        c=newctx(br,w=w,h=h); pg=newpage(c,None,logs); ready(pg); pg.wait_for_timeout(500)
        pg.screenshot(path=f'/tmp/t3/title_{tag}.png')
        # logged-out title
        ok_h=noh(pg); head=rect(pg,'.t-head'); card=rect(pg,'#authPanel')
        no_overlap=head['b']<=card['t']+2
        sizes={s:rect(pg,s)['h'] for s in ['#googleAuthBtn','#loginSubmitBtn','#tabLoginBtn','#tabRegisterBtn','#soundBtn','#settingsBtn']}
        pg.locator('#loginSubmitBtn').scroll_into_view_if_needed(); r=rect(pg,'#loginSubmitBtn'); reach=r['t']>=0 and r['b']<=h+1
        pg.click('#tabRegisterBtn'); pg.locator('#registerSubmitBtn').scroll_into_view_if_needed(); r2=rect(pg,'#registerSubmitBtn'); reach2=r2['t']>=0 and r2['b']<=h+1; pg.click('#tabLoginBtn')
        rec(f'L1 Title (ยังไม่ Login) {name}: ไม่มี Horizontal Scroll, โลโก้ไม่ทับการ์ด, ปุ่มกดได้ (สูง≥40px), เลื่อนถึงปุ่มส่งฟอร์มได้',ok_h and no_overlap and all(v>=40 for v in sizes.values()) and reach and reach2,f'overflow-ok={ok_h}, head/card={no_overlap}, min-h={min(sizes.values()):.0f}, reach={reach}/{reach2}')
        pg.click('#forgotLink'); pg.wait_for_timeout(200); fr=rect(pg,'#forgotModal .a-card'); fo=fr['l']>=0 and fr['r']<=w+1 and noh(pg); pg.screenshot(path=f'/tmp/t3/forgot_{tag}.png'); pg.keyboard.press('Escape')
        pg.click('#settingsBtn'); pg.wait_for_timeout(200); sr=rect(pg,'#settingsModal .a-card'); so=sr['l']>=0 and sr['r']<=w+1 and noh(pg); pg.click('#setClose')
        rec(f'L2 หน้าต่างลืมรหัสผ่าน/ตั้งค่า {name}: อยู่ในจอ ไม่ล้น',fo and so)
        reg(pg,f'{tag}@hero.gg','secret1'); wait_game(pg); pg.wait_for_timeout(800)
        pg.screenshot(path=f'/tmp/t3/game_{tag}.png')
        g_ok=noh(pg); team=pg.evaluate("[...document.querySelectorAll('#team .card')].map(e=>{const r=e.getBoundingClientRect();return r.right<=window.innerWidth+1&&r.left>=-1})")
        btn=pg.evaluate("[...document.querySelectorAll('#bar .btn')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect().height)")
        cv=rect(pg,'#cv')
        rec(f'L3 หน้าเกม {name}: ไม่มี Horizontal Scroll, Canvas พอดีจอ, ปุ่มเมนูกดง่าย (สูง≥36px)',g_ok and cv['w']<=w+1 and all(btn_>=36 for btn_ in btn),f'canvas={cv["w"]:.0f}x{cv["h"]:.0f}, ปุ่ม={min(btn):.0f}px, การ์ดในจอ={all(team) if team else "ยังไม่มีทีม"}')
        pg.click('#bset'); pg.wait_for_timeout(200); sr=rect(pg,'#settingsModal .a-card'); inside=sr['l']>=0 and sr['r']<=w+1 and sr['b']<=h+40
        pg.click('#setClose'); pg.click('#bs'); pg.wait_for_timeout(200); gm=pg.evaluate("document.getElementById('ms').scrollWidth<=window.innerWidth+1"); pg.click('#ms button:has-text("ปิด")')
        rec(f'L4 เมนูตั้งค่า/กาชาในเกม {name}: ไม่ล้นจอ',inside and gm)
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000); pg.wait_for_timeout(400); pg.screenshot(path=f'/tmp/t3/start_{tag}.png')
        sb=rect(pg,'#startBtn'); head=rect(pg,'.t-head')
        rec(f'L5 Title (Login แล้ว) {name}: ปุ่มเริ่มเกมอยู่ในจอ ใหญ่กดง่าย ไม่ทับโลโก้',sb['h']>=48 and sb['b']<=h+1 and head['b']<=sb['t']+2 and noh(pg),f'start-h={sb["h"]:.0f}, bottom={sb["b"]:.0f}/{h}')
        c.close()
    pe=[l for l in logs if l[0]=='pageerror']
    rec('L6 ไม่มี JavaScript error ระหว่างทดสอบการแสดงผล',not pe,str(pe[:2]))
    br.close()
summary()
