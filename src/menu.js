import {icon as i,btn as b,iconBtn as ib,tabs} from './icons.js'
import {colors,paintNames,fleet,parts,order,stats,quote} from './economy.js'
import {modules,read,unlocked,due,localDay} from './blueprint.js'
import {stages} from './stages.js'
export const $=id=>document.getElementById(id)
export const cameras=['追车','广角','驾驶舱','鸟瞰']
const logo='<div class="logo"><i></i>NIGHTSHIFT<sup>II</sup></div>'
const active=x=>x?' on':''
const art=['assets/level0.jpg','assets/level1.jpg','assets/level2.jpg','assets/level3.jpg']
export const coin='<span class="coin" aria-hidden="true"><u>★</u></span>'
const price=n=>coin+'<strong>'+n+'</strong>'
const pick=(s)=>s.bp.cars[s.bp.selected]
const name=s=>fleet[s.bp.selected].name
export const seconds=t=>t.toFixed(2)+' s'
const line=(k,v)=>'<div class="line"><span>'+k+'</span><strong>'+v+'</strong></div>'
function routeCards(s,teaser){
  return '<div class="routes">'+stages.map((stage,k)=>{
    const locked=!unlocked(s.profile,k)
    const body='<img alt="" src="'+art[k]+'"><span><em>0'+(k+1)+'</em>'+stage.name+'</span>'+
      '<small>'+ (stage.length/1000).toFixed(2)+' KM</small>'+
      (teaser?'':locked?i('lock',16):s.profile.records[k]?i('check',18):'')
    return teaser?'<div class="route">'+body+'</div>':b('level:'+k,body,'route'+active(s.bp.stage===k))
  }).join('')+'</div>'
}
function daily(){
  return '<section class="welcome"><div class="eyebrow"><i></i> DAILY BONUS</div><h2>每日登录奖励</h2>'+
    '<div class="bounty">'+coin+'<strong>200</strong><span>金币</span></div>'+
    b('claim','领取并进入车库'+i('arrow',25),'start')+
    '<p>每天可领一次，按本地日期刷新</p></section>'
}
function info(s){
  const c=pick(s),f=fleet[c.model],q=quote(c)
  const {top,accel,grip}=stats(c)
  const bars=[['speed','最高时速',top,'km/h',top/372],['timer','零百加速',+accel.toFixed(2),'s',1.2-accel/8],['grip','抓地力',grip,'%',grip/100]]
  const chart=bars.map(([ic,key,n,u,v])=>'<div class="stat">'+i(ic,17)+key+'<em>'+n+' <small>'+u+'</small></em><div class="bar"><div style="width:'+v*100+'%"></div></div></div>').join('')
  return '<section class="info"><div class="class"><b>'+f.grade+'</b>'+f.type+'<span>/</span>'+price(f.price)+'</div><h1>'+f.name+'</h1><p class="spec">'+f.engine+'<span></span>'+f.layout+'</p><div class="stats">'+chart+'</div>'+
    '<div class="paints">'+colors.map((color,k)=>b('paint:'+k,'<span style="background:'+color+'"></span>','paint'+active(c.color===color),paintNames[k])).join('')+'</div>'+
    '<div class="swatch">'+paintNames[colors.indexOf(c.color)]+' · '+(q.paint?'选装 +'+q.paint:'原厂车漆')+'</div></section>'+
    '<div class="orbit">'+i('spin',21)+'拖动旋转<span>·</span>双击复位</div>'+
    (s.view==='tune'?'<div class="explode">'+b('explode',i('layers')+(s.expand?'合拢组件':'拆解展示'),'outline')+b('factory',i('reset',17)+'恢复原厂','outline')+'</div>':'')
}
function rentals(s,world){
  return '<div class="rental">'+ib('cycle:-1','back','上一辆')+'<div id="fleet">'+order.map(k=>{
    const config=s.bp.cars[k],leased=due(s.profile,config)===0
    return b('car:'+k,'<img src="'+world.portrait(config)+'" alt=""><div>'+fleet[k].name+
       '<span>'+(leased?'已租':price(fleet[k].price))+'</span></div>'+(k===s.bp.selected?'<b>'+i('check',15)+'</b>':''),
       'card'+active(k===s.bp.selected))
  }).join('')+'</div>'+ib('cycle:1','next','下一辆')+'</div>'
}
function tuning(s){
  const c=pick(s)
  return '<div class="parts">'+parts.map(([code,title,options,prices])=>'<div class="part"><h3>'+title+' '+(prices[c[code]]?'<b>+'+prices[c[code]]+'</b>':'· 标配')+'</h3>'+
    b('part:'+code+':-1',i('back'),'left','上一个'+title)+'<strong>'+options[c[code]]+'</strong>'+b('part:'+code+':1',i('next'),'right','下一个'+title)+
    '<div class="dots">'+options.map((_,n)=>'<span class="'+active(n===c[code])+'"></span>').join('')+'</div></div>').join('')+'</div>'
}
function course(s){
  const t=stages[s.bp.stage],r=s.profile.records[t.id]
  return '<section class="info settings"><div class="eyebrow">0'+(t.id+1)+' &nbsp; / &nbsp; '+t.en+'</div><h1>'+t.name+'</h1>'+
    '<div class="course-stats"><span>'+i('timer',18)+t.limit+' 秒</span><span>'+coin+'至少 '+t.goal+' 枚</span><span>'+i('flag',17)+t.length+' m</span></div>'+
    '<p class="course-hint">'+t.hint+'</p><div class="prize">'+(r?'通关奖励':'首通奖励')+' '+price(t.prize+(r?0:t.bonus))+'</div>'+
    '<p class="best">'+(r?'最快 '+seconds(r.time)+' · 最多 '+r.coins+' 枚':unlocked(s.profile,t.id)?'拾取的金币通关后额外结算':'通过「'+stages[t.id-1].name+'」后解锁')+'</p></section>'
}
function editor(s){
  const {bp,tool,slot}=s
  const grid=Array.from({length:8},(_,k)=>{
    const m=modules[bp.tiles[k]]
    return b('tile:'+k,'<span style="--color:'+(m?m[1]:'')+'">'+(m?i(m[2],19):k+1)+'</span>','tile'+(m?' filled':''),'路段 '+(k+1))
  }).join('')
  const slots=[0,1,2].map(k=>{
    const bp=read('slot'+k)
    return b('slot:'+k,'<small>0'+(k+1)+'</small><span>'+(bp?fleet[bp.selected].name+' · '+stages[bp.stage].name:'空蓝图')+'</span>','slot'+active(k===slot))
  }).join('')
  const tools=[...modules,['橡皮擦','#eee','erase']].map(([name,c,ic],k)=>b('tool:'+k,'<span style="color:'+c+'">'+i(ic,22)+'</span>'+name,'module'+active(k===tool))).join('')
  return '<section class="editor"><div class="plan"><h2>赛道布置</h2><p>选择装饰后点路段放置，再点移除。</p><div class="toolbox">'+tools+'</div>'+
    '<div class="grid">'+grid+'</div><div class="line"><span>起点　→　终点</span>'+b('clear','清空布置','text')+'</div></div>'+
    '<div class="edit-tools"><h2>我的蓝图</h2><p>'+name(s)+' · '+stages[bp.stage].name+' · 配置和布置可导出，租约单独结算</p>'+
    '<div class="slots">'+slots+'</div><div class="actions">'+b('save',i('save',17)+' 保存到 0'+(slot+1),'pill on')+b('restore','读取','pill')+ib('export','down','导出蓝图')+ib('import','up','导入蓝图')+'</div></div></section>'
}
export function menu(s,world){
  const {bp,view,sound,profile}=s
  const level=stages[bp.stage],cost=due(profile,pick(s)),locked=!unlocked(profile,level.id)
  const dailyView=view==='daily'
  $('header').innerHTML=logo+(dailyView?'':'<nav>'+tabs.map(([id,title,ic])=>b('view:'+id,i(ic)+title,'tab'+active(view===id))).join('')+'</nav>')+
    '<aside>'+(dailyView?'':b('wallet',price(profile.coins),'wallet','金币与租约'))+ib('help','help','操作说明')+ib('sound',sound?'sound':'mute',sound?'关闭声音':'打开声音')+ib('full','expand','切换全屏')+'</aside>'
  $('page').innerHTML=dailyView?daily():view==='scene'?course(s):view==='blue'?editor(s):info(s)
  if(dailyView){$('dock').innerHTML=routeCards(s,true);return}
  const options=view==='tune'?tuning(s):view==='scene'?routeCards(s,false):view==='garage'?rentals(s,world):''
  const point=view==='scene'?b('view:garage',i('car')+'<div>'+name(s)+'<small>返回租车</small></div>','location'):
    b('view:scene',i('pin')+'<div>'+level.name+'<small>0'+(level.id+1)+' / 04 · '+level.limit+' 秒</small></div>'+i('next',15),'location')
  const label=locked?i('lock')+'待解锁':cost?'租车出发 '+price(cost):'已租 · 出发 '+i('arrow',19)
  $('dock').innerHTML=options+'<div class="start-row">'+point+b('start',label,'start')+'</div>'
  if(view==='garage'){
    const row=$('fleet'),selected=row.querySelector('.on')
    row.scrollLeft=selected.offsetLeft+selected.offsetWidth/2-row.clientWidth/2
  }
}
export function driveScreen(s){
  const t=stages[s.bp.stage]
  const key=(action,label)=>'<button class="pad" data-key="'+action+'" aria-label="'+action+'">'+label+'</button>'
  $('hud').innerHTML='<div class="hudtop"><div class="event"><b>0'+(t.id+1)+'</b>'+t.name+'</div><div id="counter">'+coin+'<span id="picked">0</span><small> / '+t.goal+'</small></div></div>'+
   '<div class="timing"><strong id="time"></strong><div><i id="progress"></i></div><small id="distance"></small></div>'+
   '<div class="hudright">'+ib('map','map','路线')+ib('cam','camera','视角')+ib('pause','pause','暂停')+'</div>'+
   '<canvas id="mini"></canvas><canvas id="speed"></canvas><div id="drift"></div><div id="signal"></div>'+
   '<div class="controls"><span><kbd>W</kbd> 油门</span><span><kbd>A D</kbd> 转向</span><span><kbd>S</kbd> 刹车</span><span><kbd>空格</kbd> 漂移</span><span><kbd>Esc</kbd> 暂停</span></div>'+
   '<div class="touch"><div>'+key('left',i('back',29))+key('right',i('next',29))+'</div><div>'+key('drift','漂移')+key('brake','刹车')+key('gas',s.profile.auto?'启程':'油门')+'</div></div>'
}
function charge(s){
  const car=pick(s),q=quote(car),t=stages[s.bp.stage],cost=due(s.profile,car)
  const details=parts.map(([k,n,options,v])=>v[car[k]]?line(n+' · '+options[car[k]],'+'+v[car[k]]):'').join('')
  const lack=cost-s.profile.coins
  return '<div class="eyebrow">0'+(t.id+1)+' / '+t.name+'</div><h2>确认租车</h2>'+
    '<div class="receipt">'+line(name(s)+' 租金',q.rent)+(q.paint?line(paintNames[colors.indexOf(car.color)]+' 车漆','+'+q.paint):'')+details+
    line('合计',price(cost))+line('当前余额',s.profile.coins)+'</div>'+
    '<p>租金和选装费只付一次，同一配置可连续闯关、重玩，直到在金币钱包里结束体验。</p><p>'+t.limit+' 秒内抵达终点并收集 '+t.goal+' 枚金币。</p>'+
    (lack>0?'<p class="warn">还差 '+lack+' 金币</p>'+b('wallet','查看已租车辆','pill on confirm'):
    b('confirm','支付 '+cost+' 并出发 '+i('arrow',20),'pill on confirm'))
}
function leaseName(car){
  const options=parts.filter(([key])=>car[key]).map(([key,,names])=>names[car[key]])
  return '<span class="lease-name">'+fleet[car.model].name+' · '+paintNames[colors.indexOf(car.color)]+
    '<small>'+(options.join(' / ')||'原厂套件')+'</small></span>'
}
function wallet(s){
  const p=s.profile
  const leases=s.walletLeases.map(({car},k)=>'<div class="lease-row">'+
    b('resume:'+k,leaseName(car)+'使用 '+i('next',15),'lease')+
    b('end:'+k,'结束体验','end-lease')+'</div>').join('')
  return '<div class="eyebrow">MY GARAGE</div><h2>金币与租约</h2><div class="receipt">'+line('余额',price(p.coins))+line('每日 200 金币',p.day>=localDay()?'今日已领':b('claim','领取','text'))+'</div>'+
    '<p>通关可获得关卡奖励、沿途金币和漂移奖励。每关首次通关有额外奖金。</p><h3>有效租约</h3>'+
    (leases?'<p>同一配置只付一次，换关、重玩和刷新均不扣费。</p>'+leases:'<p>暂无租约。入门车 PIXEL 每次 25 金币。</p>')
}
function endPrompt(s){
  const car=s.ending.car
  const low=s.walletLeases.length===1&&s.profile.coins<Math.min(...fleet.map(f=>f.price))
  return '<div class="eyebrow">MY GARAGE</div><h2>结束本次体验？</h2>'+
    '<div class="receipt">'+leaseName(car)+line('下次租用',price(quote(car).total))+'</div>'+
    '<p>剩余金币和通关记录会保留。再次使用这套配置需重新付费。</p>'+
    (low?'<p class="warn">余额不足以再租一辆车。建议先继续闯关赚取金币。</p>':'')+
    '<div class="choices">'+b('close','保留租约')+b('confirmEnd','确认结束')+'</div>'
}
function results(s,d){
  const a=s.award,t=stages[s.bp.stage],win=d.result==='win'
  const title=win?(t.id===3?'全线通关':'挑战成功'):d.result==='short'?'金币不足':'时间耗尽'
  return '<div class="eyebrow">0'+(t.id+1)+' / '+t.name+'</div><h2>'+title+'</h2><div class="receipt">'+line('用时',seconds(d.elapsed)+' / '+t.limit+' s')+line('拾取金币',d.coins+' / '+t.goal)+
    (a?line('关卡奖励',t.prize)+(a.bonus?line('首通奖金',a.bonus):'')+line('漂移奖励',a.drift)+line('本次入账',price(a.total)):'')+'</div>'+
    '<p>'+(a?'余额 '+s.profile.coins+' 金币。'+(a.record?'刷新本关最佳时间！':''):win?'本局未重复发奖，请在车库查看租约。':'本次未结算金币，原租约可免费重试。'+(d.result==='short'?'跟随金币串及时变道。':'尽量少碰路障，提前转向。'))+'</p>'+
    '<div class="choices">'+(win?b('nextStage',t.id<3?'下一关 · 免租金':'查看关卡纪录'):b('reset','免费重试'))+b('view:garage','返回车库')+'</div>'
}
export function popup(type,s,drive){
  const close=ib('close','close','关闭')
  if(type==='photo'){
    $('overlay').innerHTML='<section class="shoot">'+b('close',i('back',18)+'继续驾驶','outline')+'<div>'+ib('zoomIn','boost','拉近镜头')+ib('zoomOut','boost','拉远镜头')+b('snap',i('camera')+'保存照片','pill on')+'</div></section>'
    $('overlay').hidden=false;return
  }
  const help='<h2>操作说明</h2><p>沿金币串变道，同时达成限时和金币目标才能通关。碰撞会减速，每 60 漂移分加奖 1 金币，最多 20。</p><div class="keys">'+[['W / S','油门 / 刹车'],['A D / ← →','左右转向'],['空格 + 转向','手刹漂移'],['C / Tab','视角 / 路线'],['P / M / Esc','摄影 / 声音 / 暂停']].map(([k,v])=>'<div><kbd>'+k+'</kbd>'+v+'</div>').join('')+'</div><p>触屏默认点启程后自动加速，可从暂停菜单切换手动。轻点方向键换一条车道，长按连续转向，按住刹车可减速。</p>'
  const pause='<div class="eyebrow">NIGHTSHIFT II</div><h2>暂停驾驶</h2><div class="choices">'+[
    ['close','继续驾驶'],['reset','免费重试'],['auto','触屏油门 · '+(s.profile.auto?'自动':'手动')],['cam','视角 · '+cameras[s.cam]],['sound','声音 · '+(s.sound?'开':'关')],['photo','街头摄影'],['map','关卡路线'],['help','操作说明'],['view:garage','返回车库']
  ].map(([a,t])=>b(a,t+i('next',16))).join('')+'</div>'
  const html=type==='wallet'?wallet(s):type==='end'?endPrompt(s):type==='charge'?charge(s):type==='help'?help:type==='pause'?pause:type==='map'?'<canvas id="bigmap"></canvas>':results(s,drive.state)
  $('overlay').innerHTML='<section class="popup '+type+'">'+(type==='finish'?'':close)+html+'</section>'
  $('overlay').hidden=false
}
