import os,json,secrets,subprocess,time,sys,urllib.request as req
env=os.environ.copy()
for x in open('.env.local'):
 if x.startswith('DATABASE_URL='):env['DATABASE_URL']=x.strip().split('=',1)[1]
if not env['DATABASE_URL'].endswith('@127.0.0.1:55432/postgres'):
 raise RuntimeError('Local training cluster only')
env.update(HATID_MODE='field',NEXTAUTH_URL='https://localhost:3217',NEXTAUTH_SECRET=secrets.token_hex(36),DEMO_PASSWORD='',NEXT_TELEMETRY_DISABLED='1')
config=json.load(open('docs/field-template.json'))
config.update(approvedBy='Automated QA fixture',stops=[dict(id='start',name='A Test',lat=14.57,lng=121.08,radius=60),dict(id='end',name='B Test',lat=14.578,lng=121.083,radius=60)],routes=[dict(id='ab',destination='B Test',cycle=40,stops=['start','end'],minutes=[4])])
config['assignments'][0].update(bus=42,capacity=24,device='testphone',route='ab')
passwords={u['id']:secrets.token_hex(16) for u in config['users']}
for u in config['users']:env['STAFF_PASSWORD_'+u['id']]=passwords[u['id']]
name='trial'+secrets.token_hex(4)
subprocess.run(['node','--input-type=module','-e',f"""import pg from 'pg';const c=new pg.Client({{connectionString:process.env.DATABASE_URL}});await c.connect();await c.query("create database {name}");await c.end()"""],env=env,check=True)
env['DATABASE_URL']=env['DATABASE_URL'].rsplit('/',1)[0]+'/'+name
import tempfile
with tempfile.NamedTemporaryFile(mode='w') as f:
 json.dump(config,f)
 f.flush()
 subprocess.run(['node','db/field.mjs',f.name],env=env,check=True)
for user in passwords: del env['STAFF_PASSWORD_'+user]
env['NEXTAUTH_URL']=os.environ['BASE']='http://localhost:3217'
server=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3217'],env=env)
try:
 sys.path.insert(0,'tests')
 import trip
 def login(user):
  trip.pwd=passwords[user]
  return trip.Client(user)
 for i in range(40):
  try:req.urlopen(trip.url+'/api/v1/arrivals');break
  except:time.sleep(.5)
 a,o,d,c=[login(x) for x in ['office','dispatch','crew1','crew2']]
 assert not a.api('arrivals')['buses']
 a.api('telemetry',dict(trip=1),403)
 o.api('commands',dict(trip=1,body='Start at A',confirm=True))
 d.api('receipt',dict(trip=1,command=1))
 for action in ['ack','start']:d.api('trips',dict(trip=1,command=1,action=action,confirm=True))
 print('Isolation and assignment passed')
 from playwright.sync_api import sync_playwright
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844},geolocation={'latitude':14.57,'longitude':121.08,'accuracy':5},permissions=['geolocation'])
  page.on('pageerror',lambda e:print(str(e)[:200]))
  page.goto(trip.url+'/staff/login')
  page.fill('[name=username]','crew2');page.fill('[name=password]',passwords['crew2']);page.click('form button')
  page.get_by_text('Share bus location',exact=True).click(timeout=12000)
  page.get_by_text('Position received',exact=False).wait_for(timeout=15000)
  page.screenshot(path='docs/screens/phone-gps.png')
  page.get_by_text('Stop sharing',exact=True).click()
  browser.close()
 b=a.api('arrivals')['buses'][0]
 assert b['tracking'] and b['etas']['end']==4,b
 print('Browser position to public ETA passed')
 c.api('position',dict(trip=1,sampled=1,accuracy=4,lat=14.57,lng=121.08),409)
 c.api('scans',dict(trip=1,manual=True,kind='board'))
 d.api('trips',dict(trip=1,action='complete',confirm=True),409)
 c.api('scans',dict(trip=1,manual=True,kind='alight'))
 d.api('trips',dict(trip=1,action='complete',confirm=True))
 a.api('repeat',dict(trip=1,confirm=True))
 assert not a.api('arrivals')['buses']
 print('Stale fix rejection, boarding, reconciliation and repeat trip passed')
finally:server.terminate();server.wait()
