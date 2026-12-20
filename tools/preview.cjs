// Record the live game at 25 Hz. The camera, steering and wallet go through
// the regular game controls, with a separate browser context for this trailer.
// npm install --no-save playwright
// node tools/preview.cjs [http://127.0.0.1:8797/]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {join}=require('node:path')

;(async()=>{
  const {createDrive}=await import('../src/drive.js')
  const {stages}=await import('../src/stages.js')
  const {defaultCar,quote}=await import('../src/economy.js')
  const url=process.argv[2]||'http://127.0.0.1:8797/'
  const output=join(__dirname,'../preview/逐光竞速-实机演示.mp4')
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-unsafe-swiftshader']})
  const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','25','-vcodec','mjpeg',
    '-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','5','-preset','medium',
    '-crf','16','-maxrate','5750k','-bufsize','7200k','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit']})
  const end=once(ff,'close')
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',err=>{errors.push(err.message);console.error(err)})
    await page.addInitScript(()=>{
      // A returning player can select each of the four routes. Only this
      // temporary browser profile is seeded, before loading the game.
      localStorage.setItem('ns2.profile',JSON.stringify({coins:350,day:'',leases:{},auto:true,
        records:[{time:33,coins:18,wins:1},{time:40,coins:29,wins:1},{time:46,coins:39,wins:1},null]}))
      const queue=[]
      let now=500
      window.requestAnimationFrame=fn=>queue.push(fn)
      performance.now=()=>now
      window.advance=()=>{now+=40;queue.splice(0).forEach(fn=>fn(now))}
    })
    await page.goto(url,{waitUntil:'networkidle'})
    const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:25,timeout:30000})
    const view=id=>wait(id=>document.body.dataset.view===id&&document.querySelector('#loading').hidden,id)
    const cash=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ns2.profile')).coins)
    const click=(id,base='')=>page.evaluate(([id,base])=>{
      const btn=document.querySelector(base+' [data-do="'+id+'"]')
      if(!btn||btn.closest('[hidden]'))throw Error('Missing button '+id)
      btn.click()
    },[id,base])
    const step=()=>page.evaluate(()=>window.advance())
    let count=0
    async function capture(){
      const jpg=await page.screenshot({type:'jpeg',quality:96})
      if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')
      count++
    }
    async function run(frames,move) {
      for(let i=1;i<=frames;i++){
        if(move) await move(.5-.5*Math.cos(Math.PI*i/frames))
        await step()
        await capture()
      }
    }
    async function turn(dx,dy,frames) {
      await page.mouse.move(848,353)
      await page.mouse.down()
      await run(frames,t=>page.mouse.move(848+t*dx,353+t*dy))
      await page.mouse.up()
    }
    await view('daily')
    await page.evaluate(()=>document.fonts.ready)
    await turn(-47,5,34)
    await click('claim')
    await view('garage')
    assert.equal(await cash(),550)
    await turn(-58,4,26)
    for(const [model,dx,dy] of [[3,59,-11],[4,-52,9],[5,74,2],[6,-34,6]]) {
      await click('car:'+model)
      await turn(dx,dy,22)
    }
    await click('view:tune','#header')
    await click('explode')
    await turn(-54,13,29)
    await click('part:wing:1')
    await run(9)
    console.log('Garage',count)

    // Predict steering with the same fixed-rate model. Only recorded keyboard
    // events drive the browser. Pre-roll and cuts discard frames, never distance.
    function schedule(config,stage) {
      const d=createDrive(),s=d.state,keys=[]
      d.reset(config,stage)
      for(let i=0;i<1600&&!s.result;i++){
        const target=s.items.find(it=>it.active&&it.kind==='coin'&&it.s>=s.s)
        const e=(target?.u??0)-s.u-s.lateral*.118
        const key=e<-.53?'a':e>.53?'d':''
        keys.push({key,s:s.s})
        d.update(.04,{gas:1,left:key==='a',right:key==='d'})
      }
      assert.equal(s.result,'win')
      return keys
    }
    let camera=0
    async function changeCamera(index) {
      if(camera===index)return
      await page.keyboard.press('Escape')
      while(camera!==index){await click('cam','#overlay');camera=(camera+1)%4}
      await click('close','#overlay')
    }
    for(const [id,model,start,frames,cam] of [[0,6,49,91,0],[1,5,187,90,1],[2,4,309,90,0],[3,0,-1,96,0]]) {
      const car=defaultCar(model)
      if(!id)car.wing=1
      else {
        await page.keyboard.press('Escape')
        await click('view:garage','#overlay')
        await click('car:'+model)
        await click('view:scene','#header')
        await click('level:'+id,'#dock')
        await step()
      }
      const balance=await cash()
      await click('start','#dock')
      if(!id)await run(27)
      await click('confirm','#overlay')
      await view('drive')
      assert.equal(await cash(),balance-quote(car).total)
      await changeCamera(cam)
      const keys=schedule(car,stages[id])
      const first=start<0?keys.length-frames:keys.findIndex(t=>t.s>=start)
      assert(first>=0 && first+frames<=keys.length)
      let dir='',picked
      await page.keyboard.down('w')
      for(let i=0;i<first+frames;i++) {
        const {key}=keys[i]
        if(id===2&&i===first+46) {
          // The pause menu releases all inputs, so press the pedals again.
          if(dir)await page.keyboard.up(dir)
          dir=''
          await page.keyboard.up('w')
          await changeCamera(2)
          await page.keyboard.down('w')
        }
        if(dir!==key){
          if(dir)await page.keyboard.up(dir)
          if(key)await page.keyboard.down(key)
          dir=key
        }
        if(i===first)picked=Number(await page.locator('#picked').textContent())
        await step()
        if(i>=first)await capture()
      }
      if(dir)await page.keyboard.up(dir)
      await page.keyboard.up('w')
      const gain=Number(await page.locator('#picked').textContent())-picked
      assert(gain>0)
      console.log(stages[id].name,count,'frames, coins collected in shot',gain)
    }
    await wait(()=>!!document.querySelector('#overlay .finish')&&!document.querySelector('#overlay').hidden)
    assert((await page.locator('#overlay h2').textContent()).includes('通关'))
    await run(28)
    assert.deepEqual(errors,[])
    console.log('Trailer',count,'frames',count/25,'seconds')
  }finally{
    ff.stdin.end()
    await browser.close()
    if((await end)[0]!==0)throw Error('ffmpeg failed')
  }
})().catch(err=>{console.error(err);process.exitCode=1})
