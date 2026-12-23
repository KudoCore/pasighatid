import urllib.request as u,urllib.error as err,os,re
from html.parser import HTMLParser
from urllib.parse import urljoin
import concurrent.futures
url=os.getenv('BASE','http://localhost:3000')
class Check(HTMLParser):
 def __init__(self):
  super().__init__()
  self.links=set()
 def handle_starttag(self,tag,attrs):
  props=dict(attrs)
  if tag=='a' and props.get('href','').startswith('/'):self.links.add(props['href'])
def check(k):
 resp=u.urlopen(url+k,timeout=60)
 body=resp.read().decode()
 assert resp.status==200 and 'noindex' in body and 'canonical' in body and 'og:image' in body,(k,resp.status)
 page=Check();page.feed(body)
 return page.links
seen=set()
todo={'/','/?lang=en','/contact/thank-you','/contact/thank-you?lang=en'}
with concurrent.futures.ThreadPoolExecutor(3) as pool:
 while todo:
  seen.update(todo)
  todo=set().union(*pool.map(check,todo))-seen
print(len(seen),'public pages and locale variants checked')
for path,code in [('/api/v1/operations',401),('/api/v1/stream?staff=1',401),('/api/v1/passengers',401),('/broken',404),('/robots.txt',200),('/sitemap.xml',200)]:
 try:resp=u.urlopen(url+path)
 except err.HTTPError as e:resp=e
 assert resp.status==code,(path,resp.status)
print('Private API, 404 and metadata endpoints passed')
