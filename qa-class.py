"""Class workflow. Build first, then run with Python Playwright."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
from shutil import copytree
from playwright.sync_api import sync_playwright,expect
import json, wave

out=Path('qa-output').resolve()
out.mkdir(exist_ok=True)
bad=[]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=directory,**kwargs)
    def log_message(self,*args):
        pass

def button(name):
    return p.get_by_role('button',name=name,exact=True)
def click(name):
    button(name).click()
def download(action,name):
    with p.expect_download() as d:
        action()
    d.value.save_as(out/name)
    return out/name
def shot(name):
    p.screenshot(path=out/(name+'.png'),full_page=True)
def saved():
    p.locator('.saving').filter(has_text='Saved in this browser').wait_for()
def record(req):
    if req.method!='GET' or not req.url.startswith((prefix,'blob:','data:','file:')):
        bad.append((req.method,req.url))
def csv(name,content):
    return {'name':name,'mimeType':'text/csv','buffer':content.encode('utf8')}
def audit(name):
    source=Path('node_modules/axe-core/axe.min.js').read_text(encoding='utf8')
    p.evaluate('(source)=>{(0,eval)(source)}',source)
    result=p.evaluate('async()=> (await axe.run(document)).violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target)])')
    print(name,'axe',result)
    assert not any(item[1] in ('serious','critical') for item in result)
    assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')

with TemporaryDirectory(dir=out) as directory:
    copytree('dist', Path(directory)/'plotline')
    srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=srv.serve_forever,daemon=True).start()
    prefix=f'http://127.0.0.1:{srv.server_port}/plotline/'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True)
            ctx=browser.new_context(viewport={'width':1340,'height':900})
            p=ctx.new_page()
            p.set_default_timeout(4500)
            ctx.on('request',record)
            ctx.on('page',lambda q:q.on('pageerror',lambda e:bad.append(str(e))))
            p.on('pageerror',lambda e:bad.append(str(e)))
            p.on('console',lambda msg:print(msg.text[:260]) if msg.type=='error' else None)
            p.goto(prefix,wait_until='networkidle')
            click('New lecture')
            p.get_by_label('Lecture audio',exact=True).set_input_files('public/lecture.wav')
            p.get_by_label('Graph files').set_input_files(csv('bad.csv','A,B\n3,7\n1,8'))
            click('Match pauses')
            expect(p.get_by_role('alert')).to_contain_text('increase')
            files=[csv('Velocity.csv','Time,Velocity\n0,3\n1,20\n2,17'),csv('Distance.csv','Time,Distance\n0,1\n1,4\n2,11')]
            p.get_by_label('Graph files').set_input_files(files)
            click('Match pauses')
            expect(p.locator('.match')).to_have_count(2)
            shot('matches')
            click('Create lesson')
            saved()
            click('Edit lesson details')
            p.get_by_label('Lecture name').fill('Physics lab')
            p.get_by_label('Assignment for students').fill('Pin a reading and compare it with the peak.')
            p.get_by_label('Lecture transcript').fill('A transcript with literal characters </script><b>plain text</b>.')
            click('Save details')
            saved()
            click('Edit Velocity')
            p.get_by_label('Upload voice clip').set_input_files('public/transit.wav')
            p.locator('.recorded audio').wait_for()
            click('Save cue')
            saved()
            p.reload(wait_until='networkidle')
            saved()
            expect(p.locator('h1')).to_have_text('Physics lab')
            expect(p.locator('.summary')).to_contain_text('Spoken description')
            click('Library')
            shot('library')
            audit('library')
            archive=download(lambda:click('Download backup'),'class.plotline')
            p.get_by_label('Import backup').set_input_files({'name':'bad.plotline','mimeType':'application/octet-stream','buffer':b'bad input'})
            expect(p.get_by_role('alert')).to_contain_text('valid')
            click('Delete Physics lab')
            assert button('Delete permanently').is_disabled()
            p.get_by_label('Type the lecture name to delete').fill('Physics lab')
            click('Delete permanently')
            expect(p.locator('h1')).to_have_text('Hear the missing graph')
            click('Library')
            p.get_by_label('Import backup').set_input_files(archive)
            saved()
            expect(p.locator('h1')).to_have_text('Physics lab')
            click('Student preview')
            frame=p.frame_locator('iframe')
            expect(frame.locator('#heading')).to_have_text('Velocity')
            frame.locator('#graph').click()
            expect(frame.locator('#graph')).to_have_text('Stop')
            shot('student-preview')
            student=download(lambda:p.get_by_role('link',name='Download lesson').click(),'student.html')
            click('Close')
            click('Library')
            click('Save a copy')
            saved()
            expect(p.locator('h1')).to_have_text('Physics lab (copy)')
            click('Library')
            p.locator('.library-open:enabled').first.click()
            expect(p.locator('h1')).to_have_text('Physics lab')
            ctx.set_offline(True)
            p.goto(student.as_uri(),wait_until='load')
            expect(p.locator('#title')).to_have_text('Physics lab')
            expect(p.locator('#task')).to_contain_text('Pin a reading')
            expect(p.locator('#transcript')).to_contain_text('</script><b>plain text</b>')
            assert p.locator('#transcript b').count()==0
            click('Pin reading')
            p.locator('#slider').press('ArrowRight')
            expect(p.locator('#diff')).to_contain_text('+17')
            click('Hear point')
            click('Add current reading')
            click('Next graph')
            expect(p.locator('#heading')).to_have_text('Distance')
            click('Play cue')
            p.wait_for_function("!document.querySelector('audio').paused")
            click('Maximum')
            expect(p.locator('#values')).to_contain_text('11')
            click('Add current reading')
            notes=download(lambda:click('Download notes'),'class-notes.txt')
            assert 'Velocity 20' in notes.read_text(encoding='utf8') and 'Distance 11' in notes.read_text(encoding='utf8')
            shot('student')
            audit('student')
            p.set_viewport_size({'width':360,'height':810})
            shot('student-mobile')
            click('Larger text')
            assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
            print('PASS lecture import, invalid CSV, fitting, assignment, voice clip, reload, backup, delete, recovery, copy, preview, offline student, keyboard, notes')
            assert not bad,bad
            browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
