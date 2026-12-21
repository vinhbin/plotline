"""Check competing tabs and an unavailable IndexedDB without touching a real user profile."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path

url='http://127.0.0.1:4312/'
out=Path('qa-output')
out.mkdir(exist_ok=True)

def open_studio(ctx):
    p=ctx.new_page()
    p.set_default_timeout(6000)
    p.goto(url, wait_until='networkidle')
    return p

def rename(p,title):
    p.get_by_role('button',name='Edit lesson details').click()
    p.get_by_label('Lecture name').fill(title)
    p.get_by_role('button',name='Save details').click()

def saved(p):
    expect(p.locator('.saving')).to_contain_text('Saved in this browser')

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    ctx=browser.new_context()
    first=open_studio(ctx)
    rename(first,'Shared lesson')
    saved(first)
    second=open_studio(ctx)
    expect(second.locator('h1')).to_have_text('Shared lesson')
    rename(first,'First revision')
    saved(first)
    rename(second,'Independent revision')
    expect(second.get_by_role('alert')).to_contain_text('different tab')
    second.get_by_role('button',name='Retry as a copy').click()
    saved(second)
    second.get_by_role('button',name='Library',exact=True).click()
    expect(second.locator('.library-entry')).to_have_count(2)
    expect(second.locator('.library-entry').nth(1)).to_contain_text('First revision')
    ctx.close()

    blocked=browser.new_context()
    blocked.add_init_script("Object.defineProperty(window, 'indexedDB', {value:{open(){throw Error('Storage blocked')}}})")
    unsaved=open_studio(blocked)
    rename(unsaved,'Recover locally')
    expect(unsaved.get_by_role('alert')).to_contain_text('not been saved')
    with unsaved.expect_download() as d:
        unsaved.get_by_role('button',name='Download backup',exact=True).click()
    d.value.save_as(out/'recovery.plotline')
    assert (out/'recovery.plotline').read_bytes()[:4]==b'PLN2'
    blocked.close()
    browser.close()
print('PASS stale tab protection and backup after simulated unavailable storage')
