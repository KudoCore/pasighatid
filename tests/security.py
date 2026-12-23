from pathlib import Path
import json,os,urllib.request as u
values={line.split('=',1)[0]:line.split('=',1)[1] for line in Path('.env.local').read_text().splitlines() if '=' in line}
secrets=[values[k].encode() for k in ('NEXTAUTH_SECRET','DEMO_PASSWORD','DATABASE_URL')]
files=[f for f in Path('.next/static').rglob('*') if f.is_file()]+list(Path('../scratch').glob('*.log'))
for f in files:
 data=f.read_bytes()
 assert all(v not in data for v in secrets),f.name
body=u.urlopen(os.getenv('BASE','http://localhost:3000')+'/api/v1/arrivals').read()
assert all(v not in body for v in secrets)
def inspect(obj):
 if isinstance(obj,dict):
  assert not {'hash','driver','conductor','email','rider','pass_name','body','actor'}.intersection(obj)
  for v in obj.values():inspect(v)
 if isinstance(obj,list):
  for v in obj:inspect(v)
inspect(json.loads(body))
print(len(files),'bundle and log files checked for configured secret values. Public projection passed.')
