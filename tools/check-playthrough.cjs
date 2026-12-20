// npm install --no-save playwright
// node tools/check-playthrough.cjs [http://127.0.0.1:8797/]
// Use the source-module build. Each run starts in a new empty browser context.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url=process.argv[2] || 'http://127.0.0.1:8797/'
const prizes=[65,90,120,160], bonuses=[35,50,70,90], goals=[10,17,26,40]
const rent=108 // VORTEX, stock

async function run(browser) {
  const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1})
  const page=await context.newPage(), errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{if(m.type()==='error') console.error(m.text())})
  // Expose a read-only snapshot in the test tab. Never edit the drive, the wallet or the game files.
  await page.route(/\/src\/drive\.js(?:\?.*)?$/, async route=>{
    const response=await route.fetch(),source=await response.text()
    const body=source.replace(/export\s+function\s+createDrive\s*\(/,'function makeTestDrive(')+`
      export function createDrive(...args){
        const drive=makeTestDrive(...args);
        window.readDrive=()=>{
          const {items,s,u,lateral,elapsed,coins,result,checkpoints}=drive.state;
          const next=items?.find(t=>t.kind==='coin' && t.active && t.s>=s);
          return {elapsed,coins,result,checkpoints,aim:(next?.u??0)-u-lateral*.112};
        };
        return drive;
      }`
    await route.fulfill({response,body})
  })
  // Run the real update loop and renderer. The game caps each frame at 100 ms.
  await page.addInitScript(()=>{
    let now=0,id=0
    const queued=new Map()
    window.requestAnimationFrame=fn=>{queued.set(++id,fn);return id}
    window.cancelAnimationFrame=n=>queued.delete(n)
    window.tick=count=>{
      if(!now)now=performance.now()
      for(let i=0;i<count;i++) {
        now+=100
        const tasks=Array.from(queued.values())
        queued.clear()
        for(const fn of tasks) fn(now)
      }
      return window.readDrive()
    }
  })

  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:40,timeout:30000})
  const view=id=>wait(id=>document.body.dataset.view===id&&document.querySelector('#loading').hidden,id)
  const click=(action,base='',twice=false)=>page.evaluate(([action,base,twice])=>{
    const selector=base+' button[data-do="'+action+'"]',el=document.querySelector(selector)
    if(!el||el.disabled||el.closest('[hidden]'))throw Error('Unavailable button '+selector)
    el.click()
    if(twice)el.click() // repeated taps while a wallet transaction is pending
  },[action,base,twice])
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ns2.profile')))
  const frame=n=>page.evaluate(n=>window.tick(n),n)
  const menu=id=>wait(id=>!document.querySelector('#overlay').hidden &&
    document.querySelector('#overlay .'+id)!==null,id)
  const start=async()=>{
    const before=await profile()
    await click('start','#dock')
    await menu('charge')
    assert.deepEqual(await profile(),before,'A quote must not spend any coins')
    await click('confirm','#overlay',true)
    await view('drive')
    const paid=await profile()
    assert.equal(paid.coins,before.coins-rent)
    assert.equal(Object.keys(paid.leases).length,1)
    return paid
  }
  async function race(follow) {
    let dir='',s=await frame(1)
    await page.keyboard.down('w')
    try {
      for(let i=0;i<310&&!s.result;i++) {
        const next=!follow?'':s.aim<-.93?'a':s.aim>.93?'d':''
        if(next!==dir) {
          if(dir)await page.keyboard.up(dir)
          if(next)await page.keyboard.down(next)
          dir=next
        }
        s=await frame(follow?2:5)
      }
    } finally {
      if(dir)await page.keyboard.up(dir)
      await page.keyboard.up('w')
    }
    assert(s.result,'Drive did not finish')
    await menu('finish')
    return s
  }
  async function verifyWin(id,paid,first) {
    const s=await race(true)
    assert.equal(s.result,'win')
    assert.equal(s.checkpoints,4)
    assert(s.coins>=goals[id])
    const bill=await page.evaluate(()=>document.querySelector('#overlay').textContent)
    const total=prizes[id]+s.coins+(first?bonuses[id]:0)
    assert.equal(bill.includes('首通奖金'),first)
    assert(bill.includes('本次入账'))
    const saved=await profile()
    assert.equal(saved.coins,paid.coins+total)
    assert.equal(saved.records[id].wins,first?1:2)
    assert.equal(Object.keys(saved.leases).length,0)
    await frame(3)
    assert.deepEqual(await profile(),saved,'Result screen must not settle the lease twice')
    console.log('PASS',first?'First clear':'Replay','stage',id+1,s.elapsed.toFixed(2)+'s',s.coins+' collected','+'+total,'balance',saved.coins)
    return saved
  }

  await page.goto(url,{waitUntil:'domcontentloaded'})
  await view('daily')
  await click('claim','#page',true)
  await view('garage')
  assert.equal((await profile()).coins,200)
  await click('wallet','#header')
  await menu('wallet')
  assert.equal(await page.locator('#overlay button[data-do="claim"]').count(),0)
  await click('close','#overlay')
  await click('view:scene','#header')
  await click('level:1','#dock')
  await click('start','#dock')
  assert.equal((await profile()).coins,200)
  assert(await page.locator('#overlay').evaluate(el=>el.hidden),'Locked stages cannot be rented')
  await click('level:0','#dock')
  await click('sound','#header')
  const paid=await start()
  const missed=await race(false)
  assert.equal(missed.result,'short')
  assert.deepEqual(await profile(),paid)
  await click('reset','#overlay')
  await wait(()=>document.querySelector('#overlay').hidden && !window.readDrive().result)
  assert.deepEqual(await profile(),paid)
  console.log('PASS Daily claim, locked course, paid rental and free retry')
  await page.reload({waitUntil:'domcontentloaded'})
  await view('garage')
  assert.deepEqual(await profile(),paid,'Refresh must keep the same lease and daily balance')
  await click('sound','#header')
  await click('start','#dock')
  await view('drive')
  assert.deepEqual(await profile(),paid,'An existing lease must start without a second charge')
  console.log('PASS Reload, same-day reward guard and lease reuse')
  let cleared=await verifyWin(0,paid,true)
  for(let id=1;id<=3;id++) {
    await click('nextStage','#overlay')
    await view('scene')
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ns2.current')).stage),id)
    cleared=await verifyWin(id,await start(),true)
  }
  assert.deepEqual(cleared.records.map(r=>r.wins),[1,1,1,1])
  await click('nextStage','#overlay')
  await view('scene')
  await click('level:0','#dock')
  const final=await verifyWin(0,await start(),false)
  await page.reload({waitUntil:'domcontentloaded'})
  await view('garage')
  assert.deepEqual(await profile(),final)
  assert.deepEqual(errors,[])
  console.log('PASS All four records persist. No duplicate daily or first-clear credit.')
}

;(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  try {await run(browser)} finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
