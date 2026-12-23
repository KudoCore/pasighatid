from playwright.sync_api import sync_playwright
import os
os.makedirs("docs/screens",exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page()
 page.on('pageerror',lambda e:print(str(e)[:240]))
 page.goto('http://localhost:3000',timeout=60000,wait_until='domcontentloaded')
 page.wait_for_selector('.leaflet-marker-icon',timeout=60000)
 page.wait_for_timeout(1700)
 for w in [1440,390,320,768,1024]:
  page.set_viewport_size({'width':w,'height':900 if w!=390 else 844})
  page.wait_for_timeout(600)
  print(w,page.evaluate('document.documentElement.scrollWidth'))
  page.screenshot(path='docs/screens/finder-%s.png'%w)
