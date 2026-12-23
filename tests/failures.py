from trip import *
a,d,c,o=[Client(x) for x in ('admin','driver','conductor','dispatcher')]
def adjust(delta,status=200):c.api('corrections',dict(trip=1,delta=delta,reason='Count correction'),status)
def device(action):a.api('devices',dict(device='Bus-12',action=action))
def event(code='P-2',status=200,**kw):return d.api('scans',{'pass':code,'kind':'board','trip':1,**kw},status)
for code in ['P-9999','invalid','P-3001','']:event(code,422)
event(status=409)
event(link=c.api('operations')['corrections'][0]['id'])
assert c.bus()==16
for i in range(12):adjust(1)
assert d.bus()==28
adjust(1,409)
for i in range(28):adjust(-1)
adjust(-1,409)
assert d.bus()==0
print('Invalid, delayed, upper and lower bounds passed')
a.api('telemetry',dict(trip=1),422)
assert not next(b for b in a.api('arrivals')['buses'] if b['id']==12)['tracking']
a.api('telemetry',dict(trip=1,lat=14.577,lng=121.0865,accuracy=5))
for action in ['tamper','power loss','reset','health ok','hotspot down']:device(action)
assert any('tamper' in x['body'] for x in a.api('operations')['alerts'])
id=str(uuid.uuid4())
for _ in range(2):event('P-3',id=id,separate=True)
assert d.bus()==0
device('restore')
d.api('trips',dict(trip=1,action='complete',confirm=True),409)
d.api('sync',dict(trip=1))
assert d.bus()==1
event('P-3',id=id,separate=True)
assert d.bus()==1
event('P-3',kind='alight',separate=True)
assert d.bus()==0
print('GPS, tamper, maintenance, offline replay passed')
d.api('trips',dict(trip=1,action='complete',confirm=True))
adjust(1,409)
assert a.api('operations')['exceptions']
report=a.api('reports')
rows=[r for r in report['rows'] if r['trip']==1]
assert sum(r['boarded'] for r in rows)==18
assert sum(r['boarded']-r['alighted']+r['corrected'] for r in rows)==1
assert sum(r['net_change'] for r in rows)==0
print('Lock, exception, boardings passed. One linked correction expected in gross totals.')
