// Run with node tools/check-economy.mjs. All storage and tab locks are local to this process.
import assert from 'node:assert/strict'
import {colors, defaultCar, fleet, quote} from '../src/economy.js'
import {stages} from '../src/stages.js'
import {fresh, validate, read, write, starter, ledger, localDay, claim, unlocked,
  ticketKey, due, rent, endLease, award, transact} from '../src/blueprint.js'

const storage=new Map()
globalThis.localStorage={
  getItem:k=>storage.get(k)??null,
  setItem:(k,v)=>storage.set(k,v)
}
const first='2026-12-31', second='2027-01-01', pixel=defaultCar(3)
const win=id=>({result:'win',s:stages[id].length,elapsed:stages[id].limit,coins:stages[id].goal,score:0})
const newDay=()=>{const p=starter();claim(p,first);return p}
async function check(name,test) {
  try {await test();console.log('PASS',name)}
  catch(e) {console.error('FAIL',name,e);process.exitCode=1}
}

await check('本地日期、跨年发放、同日重开与时间回拨',()=>{
  assert.equal(localDay(new Date(2026,11,31,23,59,59)),first)
  assert.equal(localDay(new Date(2027,0,1)),second)
  const p=starter()
  assert.deepEqual([first,first,second,first,second].map(day=>claim(p,day)),[200,0,200,0,0])
  assert.equal(p.coins,400)
  assert.equal(p.day,second)
})

await check('7 车型 × 9 车色 × 27 选装组合的明细、余额和首日重试',()=>{
  // Independent expected price table. No production pricing helpers on the expected side.
  const prices=[108,62,78,25,44,142,188], paint=[0,6,5,2,8,1,3]
  const seen=new Set()
  for(const {id:model} of fleet) {
    assert.equal(defaultCar(model).color,colors[paint[model]])
    for(const [i,color] of colors.entries()) for(let wheels=0;wheels<3;wheels++)
      for(let wing=0;wing<3;wing++) for(let kit=0;kit<3;kit++) {
        const c={model,color,wheels,wing,kit},p=newDay()
        const dye=i===paint[model]?0:[7,8,6,11,10,13,9,5,12][i]
        const extras=dye+[0,18,12][wheels]+[0,25,9][wing]+[0,16,32][kit]
        const total=prices[model]+extras
        assert.deepEqual(quote(c),{rent:prices[model],extras,paint:dye,total})
        seen.add(ticketKey(c))
        if(total>p.coins) {
          assert.throws(()=>rent(p,c,0))
          assert.deepEqual(p,newDay())
          continue
        }
        const token=rent(p,c,0)
        assert.equal(due(p,c),0)
        for(const result of ['timeout','short']) {
          assert.equal(award(p,c,token,0,{...win(0),result}),null)
          assert.equal(rent(p,{...c},0),token)
          assert.equal(p.coins,200-total)
        }
        assert(award(p,c,token,0,win(0)))
        assert.equal(due(p,c),0)
        assert(p.coins>=due(p,pixel),'首关结算后应能租用入门车')
      }
  }
  assert.equal(seen.size,1701)
})

await check('首日余额清零仍可重试，跨日保留租约',()=>{
  const p=newDay(),car={...defaultCar(6),wheels:2}
  const token=rent(p,car,0)
  assert.equal(p.coins,0)
  assert.equal(rent(p,car,0),token)
  assert.throws(()=>rent(p,pixel,0))
  assert.equal(claim(p,second),200)
  assert.equal(rent(p,car,0),token)
  assert.equal(p.coins,200)
})

await check('逐关解锁、凭证归属、首通奖励、漂移上限、最快纪录与防重复结算',()=>{
  const p=newDay()
  for(const {id,prize,bonus,goal} of stages) {
    assert(unlocked(p,id))
    if(id+1<stages.length) {
      assert(!unlocked(p,id+1))
      assert.throws(()=>rent(p,pixel,id+1))
    }
    const token=rent(p,pixel,id), before=p.coins, state=win(id)
    assert.equal(award(p,defaultCar(0),token,id,state),null)
    assert.equal(award(p,pixel,token+'x',id,state),null)
    const payment=award(p,pixel,token,id,state)
    assert.deepEqual(payment,{total:prize+bonus+goal,bonus,drift:0,record:true})
    assert.equal(award(p,pixel,token,id,state),null)
    assert.equal(p.coins,before+payment.total)
    const secondToken=rent(p,pixel,id)
    assert.notEqual(secondToken,token)
    assert.equal(award(p,pixel,token,id,state),null)
    const replay={...state,elapsed:state.elapsed-1,coins:goal+2,score:2500}
    assert.deepEqual(award(p,pixel,secondToken,id,replay),
      {total:prize+goal+2+20,bonus:0,drift:20,record:true})
    const last=award(p,pixel,rent(p,pixel,id),id,{...state,score:119})
    assert(!last.record && last.drift===1)
    assert.deepEqual(p.records[id],{wins:3,coins:goal+2,time:replay.elapsed})
  }
})

await check('租金和选装只付一次，跨关、重玩和换回原配置均不扣费，主动结束后才重新收费',()=>{
  const p=newDay(),car={...pixel,wheels:1,wing:2,kit:2,color:colors[0]}
  const cost=quote(car).total
  let balance=200-cost
  const original=rent(p,car,0)
  for(const id of [0,1,2,3,0]){
    const token=rent(p,{...car},id)
    assert.equal(p.coins,balance)
    const reward=award(p,car,token,id,win(id))
    balance+=reward.total
    assert.equal(p.coins,balance)
    assert.equal(award(p,car,token,id,win(id)),null)
  }
  const other=rent(p,pixel,0)
  balance-=quote(pixel).total
  const current=rent(p,car,2)
  assert.equal(p.coins,balance)
  assert(!endLease(p,car,original))
  assert(!endLease(p,car,other))
  assert(endLease(p,car,current))
  assert.equal(p.coins,balance)
  assert.equal(due(p,car),cost)
  assert.equal(rent(p,pixel,0),other)
  assert.notEqual(rent(p,car,3),current)
  assert(!endLease(p,car,current))
  assert.equal(award(p,car,current,3,win(3)),null)
  assert.equal(due(p,car),0)
  assert.equal(p.coins,balance-cost)
  assert.deepEqual(p.records.map(r=>r.wins),[2,1,1,1])
})

await check('关卡下标越界不收费',()=>{
  const p=newDay()
  p.records.fill({wins:1,time:20,coins:32})
  for(const id of [-1,4,1.5,'1']) assert.throws(()=>rent(p,pixel,id))
  assert.equal(p.coins,200)
})

await check('无效胜利数据不消耗租约、不污染余额',()=>{
  const p=newDay(),token=rent(p,pixel,0),before=structuredClone(p),s=win(0)
  for(const patch of [{s:s.s-1},{coins:s.coins-1},{elapsed:s.elapsed+.1},
    {coins:NaN},{score:-1},{elapsed:-1},{s:Infinity},{score:undefined}]) {
    assert.equal(award(p,pixel,token,0,{...s,...patch}),null)
    assert.deepEqual(p,before)
  }
})

await check('蓝图导入只接受外观，拒绝越界与异常结构，兼容 V1',()=>{
  const bp=fresh()
  bp.tiles={0:1,7:2}
  bp.cars[0].kit=2
  const extra={coins:1e6,leases:{},records:[1,1,1,1],day:first,auto:false}
  const dirty={...bp,...extra,cars:bp.cars.map(c=>({...c,price:0}))}
  assert.deepEqual(validate(dirty),bp)
  const legacy={version:1,selected:2,cars:dirty.cars.slice(0,3),...extra}
  assert.deepEqual(validate(legacy),{...bp,selected:2,tiles:{}})
  for(const bad of [{version:0},{stage:4},{selected:7},{cars:[]},{tiles:{8:1}},
    {tiles:{'01':1}},{tiles:{0:3}},{tiles:JSON.parse('{"__proto__":0}')}])
    assert.throws(()=>validate({...bp,...bad}))
  for(const bad of [{model:1},{wheels:3},{wing:-1},{kit:'1'},{color:'#abcdef'}])
    assert.throws(()=>validate({...bp,cars:[{...bp.cars[0],...bad},...bp.cars.slice(1)]}))
  assert(write('current',dirty))
  assert.deepEqual(read('current'),bp)
  assert.deepEqual(ledger(),starter())
})

await check('存档事务、并发领币与租车、重复结算、抛错回滚',async()=>{
  storage.clear()
  // Emulate Web Locks with a FIFO. Callbacks must read the latest profile inside the lock.
  let fifo=Promise.resolve(),calls=0
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:(name,fn)=>{
    assert.equal(name,'nightshift-v2-wallet')
    calls++
    const result=fifo.then(fn)
    fifo=result.catch(()=>{})
    return result
  }}}})
  const pair=fn=>Promise.all([transact(fn),transact(fn)]).then(xs=>xs.map(x=>x.result))
  assert.deepEqual(await pair(p=>claim(p,first)),[200,0])
  const [a,b]=await pair(p=>rent(p,pixel,0))
  assert(a && a===b)
  assert.equal(ledger().coins,175)
  const [credit,again]=await pair(p=>award(p,pixel,a,0,win(0)))
  assert(credit && again===null)
  const saved=ledger()
  assert.equal(saved.coins,175+credit.total)
  await assert.rejects(transact(p=>{p.coins=0;throw Error('rollback')}),/rollback/)
  assert.equal(calls,7)
  assert.deepEqual(ledger(),saved)
})

await check('本地存储写满后，已读取的余额与租约在当前会话中仍可用',async()=>{
  const existing=newDay(),token=rent(existing,pixel,0)
  storage.set('ns2.profile',JSON.stringify(existing))
  assert.deepEqual(ledger(),existing)
  localStorage.setItem=()=>{throw Error('quota')}
  assert.equal(write('current',fresh()),false)
  assert.deepEqual(ledger(),existing)
  const {saved,result}=await transact(p=>rent(p,pixel,0))
  assert(!saved && result===token)
  assert.deepEqual(ledger(),existing)
})
