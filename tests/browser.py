"""Run from repository root after bash stage.sh. Uses disposable public files."""
import json, tempfile, subprocess, threading, shutil, os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright,expect

plan=json.loads(Path('training.json').read_text())
assert len(plan['sessions'])==3 and plan['version']==1
ids=set()
for session in plan['sessions']:
    assert sum(a['minutes'] for a in session['activities'])==30
    for a in session['activities']:
        assert a['exerciseId'] in plan['exercises']
        assert a['id']==session['id']+'-'+a['exerciseId'] and a['id'] not in ids
        ids.add(a['id'])

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    root=Path(tmp)/'alli-on-ice'
    shutil.copytree('_site',root)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/alli-on-ice/'
    for ext in ['mp4','gif']:
        subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=blue:s=96x96:d=1',tmp+'/test.'+ext],check=True)
    b=pw.webkit.launch() if os.getenv('WEBKIT') else pw.chromium.launch(executable_path=shutil.which('chromium'))
    c=b.new_context(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    L=p.locator
    click=p.click
    p.goto(url)
    expect(L('#status')).to_have_text('Ready for offline training')
    p.screenshot(path='/tmp/training.png')
    click("nav button:nth-child(2)")
    p.screenshot(path="/tmp/balance.png")
    for i,s in enumerate(plan['sessions']):
        L('nav button').nth(i).click()
        total=0
        for a in s['activities']:
            box=L('#'+a['id'])
            box.check()
            total+=a['minutes']
            expect(L('progress')).to_have_attribute('value',str(total))
        expect(L('#progress')).to_contain_text('Great work')
        for box in L('input').all(): box.uncheck()
    click('#next')
    cross='#training-a-backward-crossovers'
    click(cross)
    click('#prev')
    assert not L('#training-c-backward-crossovers').is_checked()
    click('#training-c-warm-up')
    p.reload()
    expect(L('#training-c-warm-up')).to_be_checked()
    click('#reset');click('#cancel');click('#next')
    expect(L(cross)).to_be_checked()
    def manage():
        click('#settings');click('#manage')
        p.select_option('select','backward-crossovers')
    manage()
    network=[]
    p.on('request',lambda r:network.append(r.url) if r.url.startswith('http') else None)
    p.set_input_files('#file',dict(name='x.txt',mimeType='text/plain',buffer=b'bad'))
    expect(L('#feedback')).to_contain_text('Choose')
    for ext in ['gif','mp4']:
        p.set_input_files('#file',tmp+'/test.'+ext)
        expect(L('#save')).to_be_enabled()
        click('#save')
        expect(L('#feedback')).to_contain_text('Saved')
        if ext=='gif':
            click('#close');p.reload();manage()
            expect(L('figure img')).to_be_visible()
            network.clear()
    p.evaluate("()=>{IDBObjectStore.prototype.put=()=>{throw Error()}}")
    p.set_input_files("#file",tmp+"/test.gif")
    click("#save")
    expect(L("#feedback")).to_contain_text("Cannot change")
    assert not network,network
    click('#close');click('#reset');click('#confirm')
    assert not L(cross).is_checked()
    click('#prev')
    assert not L('#training-c-warm-up').is_checked()
    c.set_offline(True)
    p.reload()
    click('.row:nth-child(3) button')
    p.wait_for_function('document.querySelector("video")?.currentTime>0')
    click('#close');click('#next')
    click('.row:nth-child(2) button')
    expect(L('animateMotion').first).to_be_attached()
    p.screenshot(path='/tmp/exercise.png')
    p.keyboard.press('Escape')
    click(cross)
    p.evaluate("""()=>{let s=JSON.parse(localStorage['alli:daily:v1']);s.day='2020-01-01';localStorage['alli:daily:v1']=JSON.stringify(s)}""")
    p.reload()
    expect(L(cross)).not_to_be_checked()
    manage();expect(L('video')).to_be_visible()
    click('#restore');expect(L('#feedback')).to_contain_text('restored')
    click('#close')
    for w,h in [(320,560),(430,932),(1280,900)]:
        p.set_viewport_size(dict(width=w,height=h))
        for i in range(3):
            L('nav button').nth(i).click()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if w==320:
            p.evaluate('scrollTo(0,200)')
            assert p.evaluate('scrollY>0')
    p.evaluate("""()=>{for(const [type,x] of [['touchstart',300],['touchend',100]]){
      const target=document.querySelector('main'),t=new Touch({identifier:1,target,clientX:x,clientY:100})
      target.dispatchEvent(new TouchEvent(type,{touches:[t],changedTouches:[t]}))}}""")
    expect(L(cross)).to_be_visible()
    c.set_offline(False)
    click(cross)
    p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error()}}")
    click('#training-a-free')
    expect(L('#notice')).to_contain_text('unavailable')
    p.reload()
    expect(L(cross)).to_be_checked()
    # Simulate a release containing a temporarily unavailable public clip
    plan['exercises']['warm-up']['media']='public.mp4'
    (root/'training.json').write_text(json.dumps(plan))
    assets=root/'assets.js'
    assets.write_text(assets.read_text().replace('2.0.0','2.1.0'))
    p.evaluate('navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)')
    expect(L('#update')).to_be_visible()
    click('#update')
    expect(L('#status')).to_contain_text('incomplete')
    shutil.copy(tmp+'/test.mp4',root/'public.mp4')
    click('#settings');click('#retry')
    expect(L('#offline')).to_contain_text('Ready')
    click('#close')
    expect(L(cross)).to_be_checked()
    c.set_offline(True)
    click('.row:first-child button')
    p.wait_for_function('document.querySelector("video")?.currentTime>0')
    assert not errors,errors
    print('Browser checks passed')
    b.close()
