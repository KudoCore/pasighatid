import urllib.request as u, urllib.parse as p,urllib.error as err,json,uuid,http.cookiejar,time,os
url=os.getenv('BASE','http://localhost:3000')
pwd=next(l.split('=')[1].strip() for l in open('.env.local') if l.startswith('DEMO_PASSWORD='))
class Client:
 def __init__(self,name):
  self.o=u.build_opener(u.HTTPCookieProcessor(http.cookiejar.CookieJar()))
  token=json.load(self.o.open(url+'/api/auth/csrf'))['csrfToken']
  data=p.urlencode(dict(csrfToken=token,username=name,password=pwd,json='true')).encode()
  self.o.open(url+'/api/auth/callback/credentials',data)
  assert self.api('operations')['user']['id']==name
 def api(self,k,b=None,status=200):
  data=None if b==None else json.dumps({'id':str(uuid.uuid4()),**b}).encode()
  req=u.Request(url+'/api/v1/'+k,data,headers={'Origin':url,'Content-Type':'application/json'})
  try:r=self.o.open(req)
  except err.HTTPError as e:r=e
  j=json.load(r)
  assert r.status==status,(k,r.status,str(j)[:140])
  return j
 def bus(self):return next(b for b in self.api('arrivals')['buses'] if b['id']==12)['onboard']
 def count(self):return next(s for s in self.api('arrivals')['stops'] if s['id']=='maybunga')['waiting']
if __name__=='__main__':
 a,d,c,o=[Client(x) for x in ('admin','driver','conductor','dispatcher')]
 n=a.count()
 presence=dict(rider='P-1',lat=14.577,lng=121.0865,consent=True,accuracy=4)
 for _ in range(2):a.api('presence',presence)
 assert d.count()==n+1 and d.bus()==15
 d.api('passengers',status=403);o.api('passengers',status=403);d.api('corrections',dict(trip=1,delta=1),403)
 d.api('trips',dict(trip=2,action='complete',confirm=True),403)
 print('Presence deduplication and role checks passed')
 o.api('commands',dict(trip=1,body='Proceed to Rosario',confirm=True))
 cmd=d.api('operations')['commands'][0]['id']
 d.api('receipt',dict(trip=1,command=cmd))
 print('Delivered, waiting for alert',time.time())
 time.sleep(121)
 alerts=[r for r in o.api('operations')['alerts'] if r['key']=='ack-'+str(cmd)]
 assert len(alerts)==1
 print('One overdue alert')
 d.api('messages',dict(trip=1,body='Confirm stop?'))
 o.api('messages',dict(trip=1,body='Rosario confirmed'))
 for action in ['ack','start']:d.api('trips',dict(trip=1,action=action,command=cmd,confirm=True))
 boarding={'trip':1,'pass':'P-1','kind':'board','id':str(uuid.uuid4())}
 for _ in range(2):d.api('scans',boarding)
 d.api('scans',{**boarding,'id':str(uuid.uuid4())},409)
 assert d.bus()==16 and d.count()==n
 c.api('corrections',dict(trip=1,delta=1,reason='Missed scan'))
 d.api('scans',{**boarding,'kind':'alight','id':str(uuid.uuid4())})
 for client in (a,d,c,o):assert client.bus()==16
 print('Trip passed 15 → 16 → 17 → 16')
