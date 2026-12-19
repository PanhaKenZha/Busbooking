from playwright.sync_api import sync_playwright
from pathlib import Path
import imageio_ffmpeg, subprocess,base64
out=Path('public/assets/waybus')
out.mkdir(exist_ok=True)
ff=imageio_ffmpeg.get_ffmpeg_exe()
src=Path('public/coach.js').read_text().replace('height*((mobile?.09:.135)*(1-open)+.037*open*(1-inside))','0').replace('Math.max(24,28/aspect)','23.3')
src=src.replace('if(!reduced)start();',"""
const result=document.createElement('canvas');
result.width=width;result.height=height;
const context=result.getContext('2d');
const fill=context.createRadialGradient(width/2,height*.44,20,width/2,height*.44,width*.59);
fill.addColorStop(0,'#575b63');fill.addColorStop(.65,'#22252a');fill.addColorStop(1,'#07080a');
window.drawFrame=([clip,n])=>{
    orbit=clip===0?orbitAt(n/30):0;
    progress=clip===0?0:clip===1?Math.min(1,n/66):1+Math.min(1,n/69);
    focus=berths.find(b=>b.label==='9U');
    turn=clip===2?smooth((n-72)/26)*.82:0;
    render();
    context.fillStyle=fill;
    context.fillRect(0,0,width,height);
    context.drawImage(canvas,0,0);
    return result.toDataURL('image/jpeg',.97).split(',')[1];
}
""")
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 a=b.new_page(viewport=dict(width=1600,height=1200),reduced_motion='reduce')
 a.route('**/coach.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
 a.on('pageerror',lambda e:print(e,flush=True))
 a.goto('http://127.0.0.1:8124')
 a.wait_for_function('typeof drawFrame==="function"')
 for clip,(name,count) in enumerate([('01-orbit',219),('02-decks',75),('03-berth',105)]):
  print(name,flush=True)
  enc=subprocess.Popen([ff,'-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(out/(name+'.mp4'))],stdin=subprocess.PIPE)
  for n in range(count):
   if not (clip==0 and 45<n<=174):
    data=base64.b64decode(a.evaluate('args=>drawFrame(args)',[clip,n]))
   enc.stdin.write(data)
   if n==0 and clip==0:(out/'poster.jpg').write_bytes(data)
  enc.stdin.close()
  assert enc.wait()==0
 b.close()
manifest=Path('storage/bus-concat.txt')
manifest.write_text(''.join("file '"+f.resolve().as_posix()+"'\n" for f in sorted(out.glob('0*.mp4'))))
subprocess.run([ff,'-v','error','-y','-f','concat','-safe','0','-i',str(manifest),'-c','copy','-movflags','+faststart',str(out/'full-tour.mp4')],check=True)