// Run with node tools/check-drive.mjs. Only the same controls as a player are used.
import assert from 'node:assert/strict'
import {createDrive} from '../src/drive.js'
import {defaultCar, fleet, stats} from '../src/economy.js'
import {stages} from '../src/stages.js'

const {state:s,reset,update}=createDrive()
const starter=defaultCar(fleet.find(car=>car.name==='PIXEL').id)

function tick(control,frames=1) {
  for(let i=0;i<frames;i++) {
    const {s:distance,coins}=s
    update(1/60,control)
    assert(s.s>=distance && s.coins>=coins && s.coins<=s.totalCoins)
    assert(s.rpm>0 && s.rpm<=1 && s.speed>=0 && Math.abs(s.u)<10)
    assert(Number.isFinite(s.x+s.z+s.yaw) && s.z===-s.s)
  }
}

// Tap left or right at most once every 200 ms, compensating for lateral inertia.
function run(car,stage,follow=true) {
  reset(car,stage)
  tick({},60)
  assert(!s.started && s.elapsed===0 && s.s===0)
  const gates=s.items.filter(t=>t.kind==='gate')
  assert.deepEqual(gates.map(t=>t.variant),[0,1,2,3])
  assert.equal(gates.at(-1).s,stage.length)
  for(let i=0;i<=stage.limit*5 && !s.result;i++) {
    const next=s.items.find(t=>t.kind==='coin' && t.active && t.s>=s.s)
    const e=follow ? (next?.u??0)-s.u-s.lateral*.112 : 0
    tick({gas:1,left:e<-.93,right:e>.93},12)
  }
  assert(s.result)
  if(follow) {
    assert.equal(s.result,'win',fleet[car.model].name+' / '+stage.name)
    assert(s.coins>=stage.goal && s.elapsed<=stage.limit && s.s===stage.length)
    assert(s.checkpoints===4 && gates.every(g=>g.passed))
    assert(Math.abs(s.x-stage.center(s.s)-s.u)<1e-6)
  } else {
    assert.notEqual(s.result,'win','Holding gas alone must not clear '+stage.name)
    assert(s.hits>0)
  }
  const finish=[s.elapsed,s.s,s.coins,s.result]
  tick({gas:1},60)
  assert.deepEqual([s.elapsed,s.s,s.coins,s.result],finish)
  return s.elapsed.toFixed(2)+'s ('+s.coins+'/'+s.totalCoins+')'
}

assert.equal(stages.length,4)
assert.equal(fleet.length,7)
for(const {id,name} of fleet) {
  const car=defaultCar(id)
  console.log(name,...stages.map(stage=>run(car,stage)))
  for(const stage of stages) run(car,stage,false)
}
const fastest=defaultCar(fleet.find(car=>car.name==='ZENITH').id)
run(fastest,stages[0],false)
assert.equal(s.result,'short')
reset(starter,stages[0])
tick({gas:1},180)
tick({drift:1,right:1},30)
assert(s.drift>0 && s.braking)
tick({gas:1},85)
assert(s.score>0 && s.drift===0)
tick({gas:1,left:1},165)
assert(s.hits>0 && s.lastHit==='wall')
tick({brake:1},60*stages[0].limit)
assert.equal(s.result,'timeout')
const tuned={...fastest,wheels:1,kit:2,wing:2}
assert(stats(tuned).accel<stats(fastest).accel)
run(tuned,stages.at(-1))
console.log('PASS • 28 stages, 28 straight runs, frozen results, coin shortfall, drift, wall, timeout, upgrades')
