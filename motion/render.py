from playwright.sync_api import sync_playwright
import pathlib,json,base64,subprocess,sys
root=pathlib.Path(__file__).parent
def read(n):return (root/n).read_text()
mode=sys.argv[1] if len(sys.argv)>1 else 'stills'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page()
 font=base64.b64encode((root/'../node_modules/@fontsource/squada-one/files/squada-one-latin-400-normal.woff2').read_bytes()).decode()
 page.set_content('<style>@font-face{font-family:Squada;src:url(data:font/woff2;base64,'+font+')}</style><canvas width="1280" height="720"></canvas>')
 page.evaluate("async()=>{await document.fonts.load('80px Squada')}")
 page.add_script_tag(content=read('open-mograph-html.min.js')+read('frames.js')+';const tokens='+read('references/tokens.json')+';const c=document.querySelector("canvas").getContext("2d");')
 def grab():return base64.b64decode(page.evaluate("c.canvas.toDataURL().split(',')[1]"))
 if mode=='stills':
  for i,(wave,arms,zone,bus,row,wait) in enumerate([(1,0,0,-360,0,0),(1,1,1,-360,0,1),(.4,1,1,100,1,1),(0,1,1,307,1,1),(0,1,0,307,1,0)]):
   page.evaluate("s=>still(c,s,tokens)",dict(person=673,scale=int(bool(wait or i==0)),wave=wave,arms=arms,zone=zone,bus=bus,row=row,wait=wait,tick=i>0,scan=not wait and i>0))
   (root/f'still{i}.png').write_bytes(grab())
 else:
  page.add_script_tag(content=read('animate.js'))
  size='640:360' if mode=='draft' else '1280:720'
  out=root/('draft.mp4' if mode=='draft' else '../public/ride.mp4')
  ff=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-framerate','60','-f','image2pipe','-i','-','-vf','scale='+size,'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','faststart',str(out)],stdin=subprocess.PIPE)
  for f in range(360):
   page.evaluate("f=>draw(f)",f);ff.stdin.write(grab())
  ff.stdin.close();assert ff.wait()==0
