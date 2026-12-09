import json,re,time
BASE='http://localhost:8123/'
SDK='https://www.gstatic.com/firebasejs/10.14.1/'
R={}
def rec(n,ok,note=''):
    R[n]=('PASS' if ok else 'FAIL',note); print(('PASS' if ok else 'FAIL'),n,'|',note,flush=True)
MOCK=lambda n:open('/home/claude/ph3/tests/mock_sdk/'+n,encoding='utf-8').read()
INIT="""(()=>{window.__ael=[];const o=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,x){try{window.__ael.push([t,this.id||this.nodeName||(this===window?'window':'?')])}catch(e){}return o.call(this,t,f,x)};
window.__raf=0;const r=window.requestAnimationFrame;window.requestAnimationFrame=function(cb){return r.call(window,function(ts){window.__raf++;cb(ts)})};})()"""
def newctx(br,w=430,h=900,sdk=True,init=True):
    c=br.new_context(viewport={'width':w,'height':h},accept_downloads=True)
    c.route(re.compile(r'https://(fonts\.googleapis\.com|fonts\.gstatic\.com).*'),lambda r:r.abort())
    if sdk:
        for n in('firebase-app.js','firebase-auth.js','firebase-firestore.js'):
            c.route(SDK+n,(lambda r,q,n=n:r.fulfill(body=MOCK(n),content_type='application/javascript',headers={'access-control-allow-origin':'*'})))
    if init: c.add_init_script(INIT)
    return c
def newpage(c,reqs=None,logs=None,wait=True):
    pg=c.new_page()
    if reqs is not None: pg.on('request',lambda r:reqs.append(r.url))
    if logs is not None:
        pg.on('console',lambda m:logs.append(('console.'+m.type,m.text)) if m.type in('error',) else None)
        pg.on('pageerror',lambda e:logs.append(('pageerror',str(e))))
    pg.goto(BASE+'index.html',wait_until='domcontentloaded')
    if wait: pg.wait_for_selector('#authPanel:not(.hidden), #startPanel:not(.hidden), #authChecking:not(.hidden)',timeout=8000)
    return pg
def ready(pg,t=10000): pg.wait_for_selector('#authPanel:not(.hidden), #startPanel:not(.hidden)',timeout=t)
def flag(pg,**kw): pg.evaluate("kw=>{window.__fbflags=Object.assign(window.__fbflags||{},kw)}",kw)
def clearflags(pg): pg.evaluate("window.__fbflags={}")
def reg(pg,email,pw,cf=None,submit=True):
    pg.click('#tabRegisterBtn'); pg.fill('#regEmail',email); pg.fill('#regPassword',pw); pg.fill('#regConfirmPassword',pw if cf is None else cf)
    if submit: pg.click('#registerSubmitBtn')
def login(pg,email,pw,submit=True):
    pg.click('#tabLoginBtn'); pg.fill('#loginEmail',email); pg.fill('#loginPassword',pw)
    if submit: pg.click('#loginSubmitBtn')
def wait_game(pg,t=20000): pg.wait_for_selector('#gameRoot:not(.hidden)',timeout=t)
def uid(pg): return pg.evaluate("JSON.parse(localStorage.getItem('__fbm_cur')||sessionStorage.getItem('__fbm_cur')||'null')&&JSON.parse(localStorage.getItem('__fbm_cur')||sessionStorage.getItem('__fbm_cur')).uid")
def fsdoc(pg,u): return pg.evaluate("u=>{const d=JSON.parse(localStorage.getItem('__fbm_fs')||'{}')['players/'+u+'/saves/main'];return d||null}",u)
def fsput(pg,u,data): pg.evaluate("([u,d])=>{const a=JSON.parse(localStorage.getItem('__fbm_fs')||'{}');a['players/'+u+'/saves/main']={saveData:d,updatedAt:Date.now()};localStorage.setItem('__fbm_fs',JSON.stringify(a))}",[u,data])
def counter(pg,k): return int(pg.evaluate("k=>parseInt(localStorage.getItem(k)||'0')",k))
def calls(pg): return pg.evaluate("JSON.parse(localStorage.getItem('__fbm_calls')||'{}')")
Sx=lambda pg:json.loads(pg.evaluate("JSON.stringify(S)"))
ls=lambda pg,k:pg.evaluate("k=>localStorage.getItem(k)",k)
def waitfor(pg,fn,t=8):
    t0=time.time()
    while time.time()-t0<t:
        try:
            if fn(): return True
        except Exception: pass
        pg.wait_for_timeout(100)
    return False
def pull1(pg):
    pg.click('#bs'); pg.click('text=สุ่ม 1 ครั้ง'); pg.evaluate("document.getElementById('ms').classList.remove('on')")
def dlg_click(pg,n=1,t=8000):
    pg.wait_for_selector('#dlg:not(.hidden)',timeout=t); pg.click(f'#dlgBtns button:nth-child({n})')
A={"gems":1234,"best":12,"wave":7,"own":{"0":2,"1":1,"2":3,"3":1,"4":1,"5":5},"team":[0,1,2,4],"pity":17,"tut":3}
STRONG={"gems":100,"best":1,"wave":1,"own":{"3":5,"4":5,"5":5,"6":5},"team":[3,4,5,6],"pity":0,"tut":3}
FRESH={"gems":200,"best":1,"wave":1,"own":{},"team":[None]*4,"pity":0,"tut":0}
def summary():
    print('\n== SUMMARY ==')
    for k,v in R.items(): print(f'{v[0]:5} | {k} | {v[1]}')
