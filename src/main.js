import {createDrive} from './drive.js'
import {createWorld} from './world.js'
import {createCockpit} from './cockpit.js'
import {createHUD} from './hud.js'
import {fleet,colors,order,defaultCar} from './economy.js'
import {stages} from './stages.js'
import {read,write,validate,fresh,localDay,claim,ledger,rent,endLease,award,due,unlocked,transact,ticketKey} from './blueprint.js'
import {$,menu,driveScreen,popup,cameras} from './menu.js'

const state={profile:ledger(),bp:read('current',fresh()),sound:true,cam:0,tool:0,slot:0,view:'garage',expand:false}
const drive=createDrive(), cockpit=createCockpit($('cockpit')),canvas=$('scene')
const config=()=>state.bp.cars[state.bp.selected],stage=()=>stages[state.bp.stage]
const moving=()=>state.view==='drive', daily=()=>state.view==='daily'
const input={},pointers=new Map(),pads=new Map()
let laneAim=null,gesture=null
let world,hud,dialog='',parent='',last=0,time=0,timer,invalidate=0,token='',busy=false,autoGo=false
function toast(msg){
  $('toast').textContent=msg;$('toast').classList.add('show')
  clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),1650)
}
function save(){
  if(!write('current',state.bp))toast('浏览器未开启存储，请导出蓝图')
}
function drawMenu(){
  menu(state,world)
  invalidate=performance.now()+1400
}
function clearInput(){
  for(const k in input)input[k]=0
  document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
  pointers.clear();pads.clear();laneAim=null;gesture=null
}
function resetOrbit(){ Object.assign(world.orbit,{yaw:2.25,height:0,zoom:1,streetAngle:0}) }
function openPage(view){
  delete document.body.dataset.photo
  dialog=parent='';$('overlay').hidden=true;clearInput()
  drive.pause()
  state.view=view;document.body.dataset.view=view
  $('hud').hidden=!moving()
  $('shell').hidden=moving()
  $('cockpit').hidden=true
  world.load(config())
  if(view==='scene'||moving()){
    drive.reset(config(),stage());world.start(stage(),state.bp.tiles)
  }
  if(moving()){
    drive.setAudio(state.sound)
    autoGo=false;state.award=null
    driveScreen(state)
    hud=createHUD($('mini'),$('speed'))
    document.body.classList.remove('active-drive')
    $('toast').classList.remove('show')
  }else drawMenu()
}
function show(type){
  clearInput()
  if(type==='charge')$('toast').classList.remove('show')
  if(dialog==='pause'&&['map','help'].includes(type))parent='pause'
  if(type==='wallet')state.walletLeases=Object.values(state.profile.leases)
  if(dialog==='wallet'&&type==='end')parent='wallet'
  dialog=type
  if(type==='photo'){
    parent=''
    document.body.dataset.photo='1'
    Object.assign(world.photo,{angle:2.25,zoom:1,tilt:.23})
  }else delete document.body.dataset.photo
  invalidate=performance.now()+220
  if(!type){$('overlay').hidden=true;return}
  drive.pause()
  popup(type,state,drive)
  if(type==='map')hud.big($('bigmap'),drive.state,stage(),config())
}
function closeDialog(){
  if(dialog==='finish'){openPage('scene');return}
  const dest=parent;parent=''
  show(dest)
}
async function change(fn){
  busy=true
  try{
    const {profile,result,saved}=await transact(fn)
    state.profile=profile;if(!saved)toast('存储不可用，本次进度只在当前页面有效')
    return result
  }finally{busy=false}
}
async function start(confirmed=false){
  state.profile=ledger()
  if(!unlocked(state.profile,stage().id)){toast('先通过上一关即可解锁');return}
  if(due(state.profile,config())&&!confirmed){
    if(moving())openPage('scene')
    show('charge');return
  }
  drive.setAudio(state.sound)
  token=await change(p=>{
    if(due(p,config())&&!confirmed)throw Error('本次体验已结束，请重新确认')
    return rent(p,config(),stage().id)
  })
  save();openPage('drive')
}
async function finish(){
  const s=drive.state
  clearInput();drive.pause()
  if(s.result==='win')state.award=await change(p=>award(p,config(),token,stage().id,s))
  show('finish')
}
function pick(model){
  state.bp.selected=model
  resetOrbit();save();world.load(config());drawMenu()
}
async function action(str){
  if(busy)return
  const [id,a,b]=str.split(':'),k=+a,bp=state.bp
  switch(id){
    case 'claim':{
      const n=await change(p=>claim(p))
      openPage('garage');toast(n?'+200 金币 · 今日已领取':'今天已经领过啦');return
    }
    case 'view':openPage(a);return
    case 'start':case 'reset':await start();return
    case 'confirm':if(dialog==='charge')await start(true);return
    case 'nextStage':
      if(bp.stage===stages.length-1||!unlocked(ledger(),bp.stage+1)){openPage('scene');return}
      bp.stage++;await start();return
    case 'wallet':state.profile=ledger();show(id);return
    case 'end':
      if(dialog!=='wallet')return
      state.ending=state.walletLeases[k]
      if(state.ending)show('end')
      return
    case 'confirmEnd':{
      if(dialog!=='end'||!state.ending)return
      const {car,token:ref}=state.ending
      const done=await change(p=>endLease(p,car,ref))
      state.ending=null
      openPage('garage');toast(done?'本次体验已结束':'租约已更新，请重新确认');return
    }
    case 'resume':{
      const lease=state.walletLeases[k]
      if(!lease)return
      const c=lease.car;bp.cars[c.model]={...c};bp.selected=c.model
      if(!unlocked(state.profile,bp.stage))bp.stage=0
      save();openPage('garage');return
    }
    case 'photo':case 'pause':case 'help':case 'map':show(id);return
    case 'close':closeDialog();return
    case 'zoomIn':case 'zoomOut':
      world.photo.zoom=clamp(world.photo.zoom*(id==='zoomIn'?.89:1.125),.63,1.8);return
    case 'snap':{
      world.driving(0,time,4,weather())
      const link=document.createElement('a')
      link.href=canvas.toDataURL('image/jpeg',.97)
      link.download='Nightshift-II-'+fleet[bp.selected].name+'-'+Date.now()+'.jpg'
      link.click();return
    }
    case 'auto':
      await change(p=>{p.auto=!p.auto})
      autoGo=state.profile.auto&&drive.state.started
      updatePedal();show('pause');return
    case 'cam':
      state.cam=(state.cam+1)%cameras.length;world.orbit.streetAngle=0
      if(dialog)show(dialog);else toast(cameras[state.cam])
      return
    case 'sound':
      state.sound=!state.sound
      if(moving())drive.setAudio(state.sound)
      if(dialog)show(dialog)
      if(!moving())drawMenu()
      toast(state.sound?'声音已开启':'声音已关闭');return
    case 'full':
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else toast('当前浏览器可将游戏添加到主屏幕')
      return
    case 'car':pick(k);return
    case 'cycle':pick(order[(order.indexOf(bp.selected)+7+k)%7]);return
    case 'paint':config().color=colors[k];break
    case 'factory':bp.cars[bp.selected]=defaultCar(bp.selected);break
    case 'part':config()[a]=(config()[a]+3+Number(b))%3;break
    case 'explode':state.expand=!state.expand;drawMenu();return
    case 'level':bp.stage=k;save();openPage('scene');return
    case 'tool':state.tool=k;drawMenu();return
    case 'slot':state.slot=k;drawMenu();return
    case 'tile':
      if(state.tool===3||bp.tiles[k]===state.tool)delete bp.tiles[k]
      else bp.tiles[k]=state.tool
      break
    case 'clear':bp.tiles={};break
    case 'save':toast(write('slot'+state.slot,bp)?'蓝图已保存 · 0'+(state.slot+1):'本地保存失败，请导出文件');break
    case 'restore':{
      const found=read('slot'+state.slot)
      if(!found){toast('这个位置还没有蓝图');return}
      state.bp=found;toast('已载入蓝图 0'+(state.slot+1));break
    }
    case 'export':{
      const link=document.createElement('a')
      link.download='Nightshift-II-'+fleet[bp.selected].name+'.json'
      link.href=URL.createObjectURL(new Blob([JSON.stringify(bp,null,2)],{type:'application/json'}))
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);return
    }
    case 'import':$('input').click();return
  }
  save();world.load(config());drawMenu()
}
const run=id=>action(id).catch(e=>{toast(e.message);console.error(e)})
$('input').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return
  try{
    if(file.size>100000)throw Error()
    const raw=JSON.parse(await file.text())
    state.bp=validate(raw)
    save();openPage('blue');toast(raw.version===1?'已导入 V1 的三款车配置':'蓝图已导入')
  }catch{toast('蓝图无效，请检查 JSON 文件')}
  e.target.value=''
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-do]')
  if(btn){btn.blur();run(btn.dataset.do)}
  else if(e.target===$('overlay')&&!busy)closeDialog()
})
const binds={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'drift'}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||busy)return
  const c=e.code
  if(moving()&&(c==='Tab'||c in binds))e.preventDefault()
  if(e.repeat)return
  if(c==='Escape'){if(dialog)closeDialog();else if(moving())show('pause');else if(!daily())openPage('garage');return}
  if(dialog){if((c==='Tab'&&dialog==='map')||(c==='KeyP'&&dialog==='photo'))closeDialog();return}
  if(c==='KeyM'){run('sound');return}
  if(!moving()){
    if(document.activeElement?.tagName==='BUTTON'&&['Space','Enter'].includes(c))return
    if(c==='Enter')run(daily()?'claim':'start')
    else if(state.view==='garage'&&['ArrowLeft','ArrowRight'].includes(c))run('cycle:'+(c==='ArrowLeft'?-1:1))
    return
  }
  if(c in binds){input[binds[c]]=1;if(['left','right'].includes(binds[c]))laneAim=null}
  else if(c==='KeyC')run('cam')
  else if(c==='KeyR')run('reset')
  else if(c==='Tab')show('map')
  else if(c==='KeyP')show('photo')
})
addEventListener('keyup',e=>{if(e.code in binds)input[binds[e.code]]=0})
function updatePedal(){
  const btn=$('hud').querySelector('[data-key=gas]')
  if(!btn)return
  btn.textContent=state.profile.auto?(autoGo?'松油':'启程'):'油门'
  btn.classList.toggle('auto-on',autoGo)
}
document.addEventListener('pointerdown',e=>{
  const btn=e.target.closest('[data-key]')
  if(!btn||dialog||busy)return
  e.preventDefault();btn.setPointerCapture(e.pointerId)
  const key=btn.dataset.key
  if(key==='left'||key==='right'){
    const start=laneAim?.target??drive.state.u
    gesture={id:e.pointerId,stamp:performance.now(),target:clamp(Math.round(start/5.1)+(key==='left'?-1:1),-1,1)*5.1}
    laneAim=null
  }
  if(key==='gas'&&state.profile.auto){autoGo=!autoGo;updatePedal()}
  else {pads.set(e.pointerId,btn);btn.classList.add('held')}
})
function lift(e){
  const btn=pads.get(e.pointerId)
  if(gesture?.id===e.pointerId){
    if(e.type==='pointerup'&&performance.now()-gesture.stamp<210)laneAim={target:gesture.target,remaining:1.6}
    gesture=null
  }
  pads.delete(e.pointerId)
  if(btn&&![...pads.values()].includes(btn))btn.classList.remove('held')
  pointers.delete(e.pointerId)
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,lift)
function pauseIfAway(){clearInput();if(moving()&&!dialog&&!busy)show('pause')}
addEventListener('blur',pauseIfAway)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfAway()})
canvas.onpointerdown=e=>{
  if((dialog&&dialog!=='photo')||state.view==='blue')return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,[e.clientX,e.clientY])
}
const gap=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
canvas.onpointermove=e=>{
  const prior=pointers.get(e.pointerId)
  if(!prior)return
  const before=pointers.size===2?gap():0
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  const dx=e.clientX-prior[0],dy=e.clientY-prior[1],o=world.orbit
  if(dialog==='photo'){
    const p=world.photo
    if(before)p.zoom=clamp(p.zoom*before/gap(),.63,1.8)
    else{p.angle+=dx*.009;p.tilt=clamp(p.tilt+dy*.004,.015,1.2)}
  }else if(state.view==='scene'||moving()){
    if(state.cam!==2||!moving())o.streetAngle-=dx*.009
  }else if(before)o.zoom=clamp(o.zoom*before/gap(),.79,1.19)
  else{o.yaw+=dx*.009;o.height=clamp(o.height+dy*.0011,-.098,.18)}
  invalidate=performance.now()+200
}
canvas.onwheel=e=>{
  e.preventDefault()
  if(dialog==='photo'){world.photo.zoom=clamp(world.photo.zoom+e.deltaY*.0009,.63,1.8);return}
  world.orbit.zoom=clamp(world.orbit.zoom+e.deltaY*.0006,.79,1.19);invalidate=performance.now()+200
}
canvas.ondblclick=()=>{resetOrbit();invalidate=performance.now()+350}
addEventListener('resize',()=>{
  world.resize();invalidate=performance.now()+500
  if(dialog==='map')show('map')
  if(state.view==='garage')drawMenu()
})
function sync(){
  if(busy)return
  state.profile=ledger()
  if(moving()){
    const lease=state.profile.leases[ticketKey(config())]
    if(!drive.state.result&&lease?.token!==token){
      openPage('garage');toast(lease?'本局已在另一页面结算':'另一页面已结束本次体验')
    }
    return
  }
  if(!dialog&&daily()!==(state.profile.day<localDay()))openPage(daily()?'garage':'daily')
  else if(!dialog)drawMenu()
}
addEventListener('storage',e=>{if(e.key==='ns2.profile')sync()})
addEventListener('focus',sync)
setInterval(()=>{if(!document.hidden&&!moving()&&!dialog&&state.profile.day<localDay()&&!daily())sync()},15000)
function updateHud(s){
  const t=stage()
  hud.draw(s,t,config())
  $('picked').textContent=s.coins
  $('counter').classList.toggle('met',s.coins>=t.goal)
  $('counter').style.transform='scale('+(1+s.coinFlash*.13)+')'
  $('time').textContent=Math.max(0,t.limit-s.elapsed).toFixed(1)+' s'
  $('time').classList.toggle('warn',t.limit-s.elapsed<=8)
  $('distance').textContent='剩余 '+Math.ceil(t.length-s.s)+' m'
  $('progress').style.width=(s.s/t.length*100)+'%'
  $('drift').textContent=s.drift>1?'DRIFT +'+Math.round(s.drift):''
  $('signal').textContent=!s.started?'限时 '+t.limit+' 秒  ·  收集 '+t.goal+' 枚金币':s.hit>.18?'碰撞减速':s.checkFlash>.3?'通过检查点 '+s.checkpoints+' / 4':s.coinFlash>.57?'+1':''
  document.body.classList.toggle('active-drive',s.started)
}
const weather=()=>[0,2,2,2][stage().id]
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-last)*.001));last=now
  const s=drive.state
  if(dialog&&dialog!=='photo'&&now>invalidate){requestAnimationFrame(frame);return}
  if(!dialog)time+=dt
  if(moving()||state.view==='scene'){
    if(moving()&&!dialog&&!busy){
      const keys={...input}
      for(const btn of pads.values())keys[btn.dataset.key]=1
      // A quick tap aims one lane over. Holding a pad steers continuously.
      if(laneAim&&!keys.left&&!keys.right){
        const dx=laneAim.target-s.u-s.lateral*.12
        laneAim.remaining-=dt
        if(laneAim.remaining<=0||Math.abs(dx)<.3)laneAim=null
        else keys[dx>0?'right':'left']=Math.min(1,Math.abs(dx)*.85)
      }
      if(autoGo)keys.gas=1
      drive.update(dt,keys)
      if(s.result)finish().catch(e=>{console.error(e);show('finish')})
    }
    if(!pointers.size&&moving())world.orbit.streetAngle*=Math.exp(-dt*5)
    const view=dialog==='photo'?4:moving()?state.cam:0
    world.driving(dialog?0:dt,time,view,weather(),!moving())
    if(moving()){
      $('cockpit').hidden=view!==2
      if(view===2)cockpit.draw(s,config())
      updateHud(s)
    }
  }else if(now<invalidate)world.showroom(dt,state.view==='tune'&&state.expand)
  requestAnimationFrame(frame)
}
try{
  world=createWorld(canvas,drive)
  openPage(state.profile.day<localDay()?'daily':'garage')
  frame(performance.now())
  $('loading').hidden=true
  window.addEventListener('load',()=>{invalidate=performance.now()+1500})
}catch(err){
  $('loading').querySelector('span').textContent='3D 初始化失败，请使用启用 WebGL 2 的浏览器。'
  console.error(err)
}
