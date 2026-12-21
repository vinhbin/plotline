"""Exercise the production bundle under a nested path. No external server needed."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copytree
import json
from playwright.sync_api import sync_playwright

bad=[]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=directory,**kwargs)
    def log_message(self,*args):
        pass

Path('qa-output').mkdir(exist_ok=True)
with TemporaryDirectory(dir='qa-output') as directory:
    copytree('dist', Path(directory)/'plotline')
    srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=srv.serve_forever,daemon=True).start()
    prefix=f'http://127.0.0.1:{srv.server_port}/plotline/'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True)
            page=browser.new_page(viewport={'width':390,'height':844})
            page.set_default_timeout(4000)
            def record(req):
                if req.method!='GET' or not req.url.startswith((prefix,'blob:','data:')):
                    bad.append((req.method,req.url))
            page.on('request', record)
            page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
            page.on('pageerror',lambda e:bad.append(str(e)))
            page.goto(prefix,wait_until='networkidle')
            page.get_by_role('link',name='Judge guide').click()
            assert page.url==prefix+'judge.html'
            for width in (320,390,1280):
                page.set_viewport_size({'width':width,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.screenshot(path=f'qa-output/guide-{width}.png')
            page.set_viewport_size({'width':390,'height':844})
            page.get_by_role('link',name='Back to demo').click()
            page.locator('#compare').wait_for()
            assert page.url==prefix
            def click(text):
                page.get_by_role('button',name=text,exact=True).click()
            click('Play lecture')
            page.wait_for_function('document.querySelector("audio").currentTime>0.1')
            click('Pause lecture')
            click('Edit A repeating signal')
            click('Load Kepler · TrES-2')
            click('Save cue')
            page.get_by_text('Kepler · TrES-2',exact=True).first.wait_for()
            assert '98.5923' in page.locator('.readout').inner_text()
            assert page.locator('.summary').inner_text().startswith('Spoken description')
            page.screenshot(path='qa-output/hosted.png',full_page=True)
            click('Edit Planet size')
            page.locator('dialog textarea:not(.csv)').fill('A new written description.')
            assert page.locator('dialog select').input_value()=='tone'
            click('Save cue')
            click('Export')
            with page.expect_download() as d:
                page.get_by_text('Timing report',exact=False).click()
            report=json.loads(d.value.path().read_text(encoding='utf8'))
            assert [c['spoken'] for c in report]==[True,True,False]
            assert not bad,bad
            browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
print('Static /plotline/ prefix passed. Audio, Kepler preset, custom pitch-only conversion and JSON export. No external requests or writes.')
