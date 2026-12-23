def luminance(h):
 rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return sum((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)*w for x,w in zip(rgb,[.2126,.7152,.0722]))
for color in ['0e2f66','132f55','506580','005fac','007047','b42b29','975200']:
 ratio=1.05/(luminance(color)+.05)
 print(color,round(ratio,2))
 assert ratio>=4.5
