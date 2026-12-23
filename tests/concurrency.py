from trip import *
from concurrent.futures import ThreadPoolExecutor
a=Client('admin')
c=Client('conductor8')
payload=dict(trip=2,delta=1,reason='Count correction')
def plus(i):
 try:c.api('corrections',payload);return 1
 except AssertionError as e:
  assert '409' in str(e) and 'capacity' in str(e)
  return 0
with ThreadPoolExecutor(4) as pool:assert sum(pool.map(plus,range(4)))==2
assert next(b for b in a.api('arrivals')['buses'] if b['id']==8)['onboard']==28
print('Four concurrent increments at 26/28. Two accepted and two rejected.')
