from playwright.sync_api import sync_playwright
from trip import pwd,url
import os
os.makedirs("docs/screens",exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 failures=[]
 def new():
  page=b.new_page(viewport={'width':1440,'height':900})
  page.set_default_timeout(40000)
  page.on('pageerror',lambda e:failures.append(str(e)[:180]))
  return page
 page=new()
 external=[]
 page.on('request',lambda r:external.append(r.url.split('/')[2]) if r.url.startswith('http') and not r.url.startswith(url) else None)
 def go(path):
  resp=page.goto(url+path,wait_until='domcontentloaded')
  page.wait_for_timeout(1200)
  if page.locator('form button.primary').count():page.locator('form button.primary:enabled').first.wait_for()
  return resp.status
 assert go('/')==200
 page.wait_for_selector(".leaflet-marker-icon")
 assert not external
 page.get_by_text('Tanggihan',exact=True).click()
 assert not external
 for action in ['Tanggapin','Tanggihan']:
  page.get_by_text('Mga setting ng cookie',exact=True).click()
  page.get_by_text(action,exact=True).click()
  page.wait_for_timeout(200)
  assert not external
 print('Consent traffic passed (unconfigured)')
 page.locator('#stop').focus()
 page.keyboard.type('Mangg')
 page.keyboard.press('Enter')
 page.wait_for_selector('h1:text-is("Manggahan")')
 page.get_by_text('Palitan ang hintuan').click()
 assert page.evaluate('document.activeElement.id')=='stop'
 page.keyboard.press('Escape')
 page.locator('.leaflet-marker-icon[title="Rosario"]').click()
 page.wait_for_selector('h1:text-is("Rosario")')
 print('Keyboard selection, return focus and map passed')
 for w in [320,390,768,1024,1440]:
  page.set_viewport_size({'width':w,'height':850})
  page.wait_for_timeout(300)
  assert page.evaluate('document.documentElement.scrollWidth')<=w
 page.set_viewport_size({'width':390,'height':844})
 page.locator('.hamburger').click()
 page.locator('nav a').first.click()
 page.wait_for_selector('.routeLink')
 page.locator('.routeLink').first.click()
 page.wait_for_selector('ol li a')
 page.locator('ol li a').first.click()
 page.wait_for_selector('.departures')
 print('Widths and mobile links passed')
 for lang in ['','?lang=en']:
  assert go('/how-it-works'+lang)==200
  assert page.locator('details').count()==5
  assert page.locator('video').evaluate('v=>v.paused')
  page.locator('article button').first.click()
  page.wait_for_function("document.querySelector('video').currentTime>0",timeout=12000)
  page.locator('article button').first.click()
  assert page.locator('video').evaluate('v=>v.paused')
 assert go('/contact?lang=en')==200
 page.locator('[name=email]').fill('qa@example.invalid')
 page.locator('textarea').fill('Example for the local test')
 page.route('**/api/v1/enquiries',lambda r:r.fulfill(status=503),times=1)
 page.locator('form button').click()
 page.wait_for_selector('form [role=alert]')
 assert page.locator('textarea').input_value().startswith('Example')
 page.locator('form button').click()
 page.wait_for_url('**/contact/thank-you?lang=en')
 print('Video, FAQs, failed and saved enquiry passed')
 assert go('/no-such-page')==404
 page.wait_for_selector('#stop')
 assert go('/staff')==200 and '/staff/login' in page.url
 print('404 and redirect passed')
 page.close()
 sessions={}
 for name in ['dispatcher','admin','driver','conductor']:
  page=new();sessions[name]=page
  go('/staff/login')
  page.locator('[name=username]').fill(name);page.locator('[name=password]').fill(pwd)
  page.locator('form button').click()
  page.wait_for_selector('.tabs')
  page.wait_for_timeout(1000)
  page.screenshot(path=f'docs/screens/{name}.png')
  print(name,page.locator('h1').inner_text())
  if name=='admin':
   for tab in ['Reports','Heatmap','Stops','Devices','Users','Audit','Passengers','Simulator']:
    page.locator('.tabs').get_by_text(tab,exact=True).click()
    page.wait_for_timeout(1200)
    if tab=='Reports':
     page.wait_for_selector('table')
     page.screenshot(path='docs/screens/reports.png')
    assert 'Data unavailable' not in page.locator('body').inner_text()
 assert not failures,failures[:3]
 print('Staff views passed')
