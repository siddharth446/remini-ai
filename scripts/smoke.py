import os, tempfile
work=tempfile.TemporaryDirectory()
os.chdir(work.name)
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
im=Image.new('RGB',(400,300),'white');d=ImageDraw.Draw(im);d.ellipse((50,30,350,260),fill='#864542');d.line((133,50,133,200),'white');im.save('in.png')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport=dict(width=1350,height=900));p.set_default_timeout(10000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('https://images.unsplash.com/**',lambda r:r.abort())
 p.goto(os.getenv('BASE_URL','http://localhost:3000/'))
 print(p.url,p.title(),errors)
 def click(id):p.locator('#'+id).click()
 def idle():p.wait_for_selector('#download:enabled')
 idle();p.screenshot(path='screen.png')
 p.set_input_files('#file','in.png');p.wait_for_selector('#name:text("in.png")');idle()
 for i in range(28):
  if i==6:p.click('[data-tab=filters]')
  p.click('[data-id="'+str(i)+'"]');idle()
  assert p.evaluate('before.toDataURL()!==after.toDataURL()'),i
  if i==5:assert p.evaluate("after.getContext('2d').getImageData(0,0,1,1).data[3]")==0
 print('28 effects changed pixels')
 click('apply');click('undo');click('redo');click('reset')
 p.click('[data-tab=adjust]');p.locator('#a0').press('ArrowRight');click('rotate');click('flip')
 for fmt in ['PNG','JPEG','WebP']:
  p.select_option('#type',label=fmt);p.select_option('#scale','2')
  with p.expect_download() as dl:click('download')
  out=Image.open(dl.value.path());print(out.format,out.size);assert out.format==fmt.upper() and out.size==(600,800)
 click('recent');p.locator('#body button.row').first.click();p.wait_for_selector('#name:text("PicShine-")');idle()
 click('recent');p.get_by_text('Clear history').click();assert p.inner_text('#count')=='0'
 click('camera');p.wait_for_selector('#snap:enabled');click('snap');idle();assert p.inner_text('#name')=='Camera.jpg'
 for w in [320,375,768,1024]:
  p.set_viewport_size({'width':w,'height':850});p.wait_for_timeout(150);assert p.evaluate('document.documentElement.scrollWidth')<=w
  if w==375:p.screenshot(path='mobile.png',full_page=True)
 print(errors);assert not errors
