import subprocess,glob,os
from common import *
from playwright.sync_api import sync_playwright
def acct_with(br,state,email='g@hero.gg',w=430,h=900):
    c=newctx(br,w=w,h=h); logs=[]; reqs=[]; pg=newpage(c,reqs,logs); ready(pg); reg(pg,email,'secret1'); wait_game(pg); u=uid(pg)
    pg.click('#bset'); pg.click('#setLogout'); dlg_click(pg,1); pg.wait_for_selector('#authPanel:not(.hidden)',timeout=10000)
    fsput(pg,u,state); pg.evaluate("u=>{['phero4_u_','phero4_cm_'].forEach(p=>localStorage.removeItem(p+u))}",u)
    login(pg,email,'secret1'); wait_game(pg); return c,pg,u,logs,reqs
with sync_playwright() as p:
    br=p.chromium.launch(); LOGS=[]; REQS=[]
    # G1 battle
    c,pg,u,logs,reqs=acct_with(br,STRONG); LOGS+=logs; REQS+=reqs
    pg.click('#sp'); pg.click('#sp')
    g0=Sx(pg)['gems']; ok1=waitfor(pg,lambda:pg.evaluate("U.filter(x=>x.side==0).length")==4 and pg.evaluate("U.some(x=>x.side==1)")  or pg.evaluate("S.wave")>1,5)
    ok2=waitfor(pg,lambda:pg.evaluate("S.gems")>g0,30); ok3=waitfor(pg,lambda:pg.evaluate("S.wave")>=2 or pg.evaluate("U.some(x=>(x.n||0)>=9)"),40)
    rec('G1 ระบบต่อสู้ 4v4 Auto Battle ทำงาน: ตัวละครโจมตี ศัตรูล้ม ได้เพชร ใช้สกิลได้',ok1 and ok2 and ok3,f"gems {g0}→{pg.evaluate('S.gems')}, wave={pg.evaluate('S.wave')}")
    ok=waitfor(pg,lambda:pg.evaluate("S.wave")>=2,40); w=pg.evaluate("S.wave")
    rec('G4 ระบบด่าน/Wave: ผ่านด่านแล้ว Wave เพิ่ม และบันทึกขึ้นคลาวด์',ok and waitfor(pg,lambda:fsdoc(pg,u)['saveData']['wave']>=2,10),f'wave={w}')
    c.close()
    # G4b boss wave
    st=dict(STRONG); st['wave']=5; st['best']=5
    c,pg,u,logs,reqs=acct_with(br,st,'boss@hero.gg'); LOGS+=logs; REQS+=reqs
    rec('G4b ด่านบอส (Wave 5): มีบอสปรากฏ และแสดง BOSS WAVE',pg.evaluate("U.some(x=>x.boss)") and 'BOSS' in pg.inner_text('#bw'),pg.inner_text('#bw'))
    c.close()
    # G2/G3 gacha + stars + team
    rich={"gems":5000,"best":1,"wave":1,"own":{"0":1},"team":[0,None,None,None],"pity":0,"tut":3}
    c,pg,u,logs,reqs=acct_with(br,rich,'gacha@hero.gg'); LOGS+=logs; REQS+=reqs
    for i in range(3): pg.click('#bs'); pg.click('text=สุ่ม 10 ครั้ง'); pg.evaluate("document.getElementById('ms').classList.remove('on')")
    s=Sx(pg); cnt=len(s['own']); stars=sum(s['own'].values())
    rec('G2 กาชา: สุ่ม 10 ครั้ง x3 (หักเพชร 900 ต่อครั้ง) ได้ตัวใหม่และตัวซ้ำเพิ่มดาว (อัปเกรด)',2300<=s['gems']<=2700 and cnt>=3 and stars>cnt,f'ตัวละคร={cnt}, ดาวรวม={stars}, pity={s["pity"]}')
    ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']==Sx(pg),10)
    rec('G2b ผลกาชา (เพชร/ตัวละคร/ดาว/pity) บันทึกขึ้นคลาวด์ตรงกับในเกม',ok)
    ids=list(s['own'].keys()); nm=pg.evaluate("i=>CH[i].n",int(ids[1] if ids[0]=='0' else ids[0]))
    pg.click('#bh'); pg.click(f'#hg .t:has-text("{nm}")'); pg.wait_for_timeout(200); team=Sx(pg)['team']; pg.click('#mh button:has-text("ปิด")'); pg.wait_for_timeout(300)
    rec('G3 จัดทีม: เพิ่มตัวละครเข้าทีมแล้วบันทึกขึ้นคลาวด์ และรีเฟรชแล้วทีมเหมือนเดิม',len([x for x in team if x is not None])==2 and waitfor(pg,lambda:fsdoc(pg,u)['saveData']['team']==Sx(pg)['team'],10))
    tm=Sx(pg)['team']; pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#startPanel:not(.hidden)',timeout=10000); pg.click('#startBtn'); wait_game(pg)
    rec('G3b รีเฟรช → เริ่มเกมใหม่ ทีมและตัวละครยังอยู่',Sx(pg)['team']==tm and len(Sx(pg)['own'])==cnt)
    # G5 export/import (หยุดการต่อสู้ชั่วคราวเพื่อให้ข้อมูลนิ่งขณะเทียบ)
    pg.click('#pa'); pg.click('#bv'); pg.click('#svex'); code=pg.input_value('#svco'); pg.click('#svcl'); keep=Sx(pg)
    pg.evaluate("S.gems=1;commit()"); waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==1,8)
    pg.click('#bv'); pg.fill('#svin',code); pg.click('#svim'); warn='คลาวด์' in pg.inner_text('#mcp'); pg.click('#mcok')
    ok=waitfor(pg,lambda:fsdoc(pg,u)['saveData']==keep,10); pg.click('#svcl')
    rec('G5 Export/Import รหัสเซฟยังใช้ได้ และเซฟที่นำเข้าถูกส่งขึ้นคลาวด์ (มีคำเตือนว่าจะทับคลาวด์)',warn and ok and Sx(pg)==keep)
    pg.click('#bv')
    with pg.expect_download() as d: pg.click('#svdl')
    path='/tmp/t3/'+d.value.suggested_filename; d.value.save_as(path); body=json.load(open(path))
    pg.evaluate("S.gems=2;commit()"); waitfor(pg,lambda:fsdoc(pg,u)['saveData']['gems']==2,8)
    pg.set_input_files('#svfile',path); pg.wait_for_timeout(300); pg.click('#mcok')
    rec('G5b Download/Upload ไฟล์สำรอง JSON กู้คืนได้ และไฟล์ผิดรูปแบบถูกปฏิเสธโดยเซฟไม่เสียหาย',body['data']==keep and waitfor(pg,lambda:Sx(pg)==keep,8))
    before=ls(pg,'phero4_u_'+u); open('/tmp/t3/bad.json','w').write('{"app":"x"}'); pg.set_input_files('#svfile','/tmp/t3/bad.json'); pg.wait_for_timeout(400)
    pg.fill('#svin','PH1.xxxx.zzzzzzzz'); pg.click('#svim'); pg.wait_for_timeout(300)
    rec('G5c ไฟล์/รหัสที่ผิด ถูกปฏิเสธ และเซฟเดิมไม่เปลี่ยน',ls(pg,'phero4_u_'+u)==before and not pg.is_visible('#mc') and Sx(pg)==keep)
    c.close()
    # items / resources existence honest report
    gj=open('/home/claude/ph3/js/game.js',encoding='utf-8').read()+open('/home/claude/ph3/js/sprites.js',encoding='utf-8').read()
    rec('G6 ระบบไอเทม/Level-EXP ผู้เล่น/Gold: ตรวจแล้วเกมเดิมไม่มีระบบเหล่านี้ (มีเฉพาะเพชร ตัวละคร ดาว ทีม ด่าน กาชา)',not re.search(r'inventory|playerLevel|\bexp\b|gold',gj,re.I),'ไม่ได้เพิ่มระบบใหม่ตามข้อห้าม')
    # compare untouched systems with backup
    bk=open('/home/claude/ph_backup/js/game.js',encoding='utf-8').read(); cur=gj
    def seg(t,a,b): i=t.index(a); return t[i:t.index(b,i)]
    same=[]
    for nm_,a,b in [('roll (อัตราสุ่ม)','function roll(){','const pityTxt'),('pull (ค่าใช้จ่ายกาชา)','function pull(n){','// ---------- events'),('stat (สถานะ)','const stat=','const zip='),('RB/RM (ค่าพื้นฐาน)','const RB=','// [ชื่อ')]:
        try: same.append((nm_,seg(bk,a,b)==seg(cur,a,b)))
        except Exception as e: same.append((nm_,False))
    cha=seg(bk,'const CH=[','].map(')==seg(cur,'const CH=[','].map('); sk=seg(bk,'function skill(','function act(')==seg(cur,'function skill(','function act(')
    ac=seg(bk,'function act(','function tick(')==seg(cur,'function act(','function tick(') ; mk=seg(bk,'function mkEnemy(','function startWave')==seg(cur,'function mkEnemy(','function startWave')
    rec('G7 ค่าสมดุลเกมเดิมไม่ถูกแก้ (ตัวละคร 14 ตัว/อัตราสุ่ม/ค่าใช้จ่ายกาชา/สถานะ/สกิล/AI ต่อสู้/ศัตรู เหมือนไฟล์สำรองทุกตัวอักษร)',all(x[1] for x in same) and cha and sk and ac and mk,str(same)+f' CH={cha} skill={sk} act={ac} enemy={mk}')
    # technical
    bad=[f for f in glob.glob('/home/claude/ph3/js/*.js')+glob.glob('/home/claude/ph3/tests/mock_sdk/*.js') if subprocess.run(['node','--check',f],capture_output=True).returncode!=0]
    rec('T1 ตรวจ JavaScript Syntax ทุกไฟล์',not bad,str(bad))
    html=open('/home/claude/ph3/index.html',encoding='utf-8').read(); refs=re.findall(r'(?:src|href)="([^"#]+)"',html); missing=[r for r in refs if not r.startswith('http') and not os.path.exists('/home/claude/ph3/'+r)]
    rec('T2 ไฟล์ที่ index.html เรียกใช้มีอยู่จริงทั้งหมด',not missing,f'{len(refs)} รายการ; หาย={missing}')
    code_all=''.join(open(f,encoding='utf-8').read() for f in glob.glob('/home/claude/ph3/js/*.js'))+html
    leftovers=re.findall(r'supabase|player-auth|recovery_code|PlayerAPI|firebase-admin|service_account|private_key|SERVICE_ROLE|FacebookAuthProvider|signInAnonymously|signInWithCredential',code_all,re.I)
    rec('T3 ไม่มี Supabase/Recovery Code/Admin SDK/Service Account/Facebook/Anonymous หลงเหลือในโค้ด',not leftovers,str(leftovers[:3]))
    urls=set(re.sub(r'\?.*','',u_) for u_ in REQS); ext=[u_ for u_ in urls if not u_.startswith(('http://localhost:8123','data:'))]
    rec('T4 คำขอเครือข่ายทั้งเซสชัน: มีเฉพาะไฟล์ของเกม + ฟอนต์ + Firebase SDK (ไม่มี Supabase/API อื่น)',all(('gstatic.com/firebasejs' in u_ or 'fonts.g' in u_) for u_ in ext),str(sorted(ext)))
    pe=[l for l in LOGS if l[0]=='pageerror']
    rec('T5 ไม่มี JavaScript error ในหน้าเว็บตลอดการทดสอบระบบเกม',not pe,str(pe[:2]))
    # inline handlers exist
    c=newctx(br); pg=newpage(c,None,None); ready(pg); reg(pg,'h@hero.gg','secret1'); wait_game(pg)
    names=set(re.findall(r'([A-Za-z_]\w*)\(',' '.join(re.findall(r'onclick="([^"]+)"',html)))); names-= {'classList','remove','add'}
    miss=[n for n in names if pg.evaluate("n=>{try{return typeof eval(n)}catch(e){return 'undefined'}}",n)!='function']
    rec('T6 ฟังก์ชันที่ปุ่มใน HTML เรียกใช้ มีอยู่จริงทั้งหมด (ไม่มีการเรียกฟังก์ชันที่ไม่มี)',not miss,f'{sorted(names)}; ขาด={miss}')
    c.close(); br.close()
summary()
