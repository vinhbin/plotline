"""Run after npm start. Writes local-only proof artifacts into qa-output."""
from pathlib import Path
import json
import wave
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parent
output = base / 'qa-output'
output.mkdir(exist_ok=True)
url = 'http://127.0.0.1:4312'
errors = []
checks = []
def button(name):
    return page.get_by_role('button', name=name, exact=True)
def shot(name):
    page.screenshot(path=output / (name+'.png'), full_page=True)
def audit(name):
    page.add_script_tag(path=base/'node_modules/axe-core/axe.min.js')
    result = page.evaluate('async()=> (await axe.run(document)).violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target)])')
    checks.append([name,result])
    assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),name
    print(name, 'axe findings', result)
def get_download(label, name):
    with page.expect_download(timeout=10000) as d:
        label.click()
    d.value.save_as(output / name)
    return output / name

with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True)
    page=b.new_page(viewport={'width':1390,'height':940})
    page.set_default_timeout(6500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='networkidle')
    button('Play lecture').wait_for()
    shot('desktop')
    audit('desktop')
    button('Play lecture').click()
    page.wait_for_function("document.querySelector('audio').currentTime>0.2")
    button('Pause lecture').click()
    button('Original').click()
    assert page.get_by_text('/ 00:39',exact=True).is_visible()
    button('Described').click()
    button('Hear graph').click()
    page.wait_for_function("document.querySelector('.cursor').style.left !== '50%'")
    button('Stop trace').click()
    slider=page.get_by_role('slider',name='Explore graph points')
    slider.focus()
    slider.press('ArrowRight')
    assert '98.17' in slider.get_attribute('aria-valuetext')
    button('Next graph').click()
    button('View data table').click()
    assert page.locator('tbody tr').count()==49
    page.keyboard.press('Escape')
    button('Previous graph').click()
    for w in [320,375,390,768,1024,1280,1920]:
        page.set_viewport_size({'width':w,'height':844})
        shot('mobile' if w==390 else str(w))
        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
        assert page.locator('.lab-launch').bounding_box()['y'] < 350
        assert page.locator('#compare').bounding_box()['height'] >= 54
        assert page.evaluate('''()=>[...document.querySelectorAll('button,select')].every(b=>!b.offsetWidth||(b.offsetHeight>=44&&b.offsetWidth>=44))''')
    page.set_viewport_size({'width':390,'height':844})
    audit('mobile')
    button('Edit A repeating signal').click()
    button('Load Kepler · TrES-2').click()
    shot('editor')
    audit('editor')
    button('Save cue').click()
    page.get_by_text('Kepler · TrES-2',exact=True).first.wait_for(timeout=17000)
    assert '98.5923' in page.locator('.readout').inner_text()
    shot('kepler-mobile')
    button('View data table').click()
    assert page.locator('tbody tr').count()==433
    page.keyboard.press('Escape')
    page.set_viewport_size({'width':1390,'height':940})
    shot('kepler')
    button('Export').click()
    audit('export')
    wav_file=get_download(page.get_by_text('Described audio',exact=False),'lecture.wav')
    with wave.open(str(wav_file)) as f:
        assert f.getframerate()==22050 and f.getnchannels()==1 and f.getnframes()>22050*40
    report=get_download(page.get_by_text('Timing report',exact=False),'timing.json')
    data=json.loads(report.read_text(encoding='utf8'))
    assert len(data)==3 and data[1]['spoken'] and data[1]['title']=='Kepler · TrES-2'
    sheet=get_download(page.get_by_text('Interactive study sheet',exact=False),'study.html')
    page.keyboard.press('Escape')
    p2=b.new_page()
    p2.goto(sheet.as_uri(),wait_until='load')
    p2.locator('#next').click()
    p2.locator('#graph').click()
    p2.wait_for_function("() => !document.querySelector('audio').paused && document.querySelector('audio').currentTime>10")
    p2.locator('#tableLabel').click()
    p2.locator('table tbody tr').last.wait_for()
    assert p2.locator('table tbody tr').count()==433
    p2.close()
    button('New lecture').click()
    page.get_by_label('Lecture audio').set_input_files(base/'public/lecture.wav')
    button('Open lecture').click()
    button('Add cue').click()
    page.get_by_label('Graph title').fill('Signal test')
    field=page.locator('.csv')
    field.fill('Time,Value\n1,3\n0,4')
    button('Describe min and max from data').click()
    assert 'increase' in page.get_by_role('alert').inner_text()
    page.get_by_label('Load CSV file').set_input_files(base/'research/Kepler.csv')
    page.wait_for_function("document.querySelector('.csv').value.includes('Brightness')")
    button('Describe min and max from data').click()
    page.locator('dialog select').select_option('tone')
    button('Save cue').click()
    assert '98.5923' in page.locator('.summary').inner_text()
    button('Edit Signal test').click()
    button('Remove').click()
    button('Confirm removal').click()
    page.wait_for_timeout(150)
    shot('removed')
    assert button('Export').is_disabled(timeout=2000)
    b.close()
(output/'audits.json').write_text(json.dumps(checks,indent=2),encoding='utf8')
assert not errors,errors
assert not any(i[1] in ('serious','critical') for _,items in checks for i in items)
print('PASS playback, navigation, CSV validation, Kepler, Windows TTS, WAV/JSON/HTML exports, local import, removal')
