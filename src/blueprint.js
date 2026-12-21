import {fleet,parts,colors,defaultCar,quote} from './economy.js'
import {stages} from './stages.js'

// Only visual choices are portable. Never import currency, leases or progress.
export const modules=[['霓虹门','#ff65b6','arch'],['导向灯','#4decff','boost'],['路锥阵','#ffb646','cones']]
export function fresh(){
  return {version:2,selected:0,cars:fleet.map(f=>defaultCar(f.id)),stage:0,tiles:{}}
}
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export function carSpec(raw){
  const {model,color,wheels,wing,kit}=raw
  if(!valid(model,7)||!colors.includes(color)||![wheels,wing,kit].every(n=>valid(n,3)))throw Error('未知车型或选装件')
  return {model,color,wheels,wing,kit}
}
export function validate(raw){
  if(raw?.version===1&&Array.isArray(raw.cars)&&raw.cars.length===3&&valid(raw.selected,3)){
    const next=fresh()
    next.cars.splice(0,3,...raw.cars);next.selected=raw.selected
    return validate(next)
  }
  if(raw?.version!==2||!valid(raw.selected,7)||!valid(raw.stage,4)||!Array.isArray(raw.cars)||raw.cars.length!==7||!raw.tiles||typeof raw.tiles!=='object'||Array.isArray(raw.tiles))throw Error('请使用夜驰蓝图')
  const cars=raw.cars.map((c,i)=>{
    if(c.model!==i)throw Error('车型编号错误')
    return carSpec(c)
  })
  const tiles={}
  for(const [key,kind] of Object.entries(raw.tiles)){
    if(!valid(+key,8)||String(+key)!==key||!valid(kind,3))throw Error('未知路段')
    tiles[key]=kind
  }
  return {version:2,selected:raw.selected,cars,stage:raw.stage,tiles}
}
const memory=new Map()
const fallback=new Set()
function raw(key){
  if(!fallback.has(key)){
    try{
      const value=localStorage.getItem('ns2.'+key)
      memory.set(key,value)
      return value
    }catch{fallback.add(key)}
  }
  return memory.get(key)
}
export function read(key,def=null){
  try{
    const value=JSON.parse(raw(key))
    return value?validate(value):def
  }catch{return def}
}
export function write(key,value){
  const raw=JSON.stringify(value)
  memory.set(key,raw)
  try{localStorage.setItem('ns2.'+key,raw);fallback.delete(key)}catch{fallback.add(key)}
  return !fallback.has(key)
}
export const localDay=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
export const ticketKey=car=>[car.model,car.color,...parts.map(([key])=>car[key])].join('.')
export const starter=()=>({coins:0,day:'',leases:{},records:[null,null,null,null],auto:true})
export const unlocked=(p,n)=>valid(n,stages.length)&&(n===0||!!p.records[n-1])
export const due=(p,c)=>p.leases[ticketKey(c)]?0:quote(c).total
export function ledger(){
  try{
    const p=JSON.parse(raw('profile'))
    if(p&&Number.isSafeInteger(p.coins)&&p.coins>=0&&p.leases&&Array.isArray(p.records)&&p.records.length===4)return p
  }catch{}
  return starter()
}
export function claim(p,day=localDay()){
  if(p.day>=day)return 0
  p.coins+=200;p.day=day
  return 200
}
const newToken=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
export function rent(p,c,id){
  if(!unlocked(p,id))throw Error('请先通过前一关')
  const car=carSpec(c),key=ticketKey(car),cost=due(p,car)
  if(cost>p.coins)throw Error('余额不足，试试已租配置或更便宜的车')
  if(cost){
    p.coins-=cost
    p.leases[key]={car,token:newToken()}
  }
  return p.leases[key].token
}
export function endLease(p,car,token){
  const key=ticketKey(car)
  if(!token||p.leases[key]?.token!==token)return false
  delete p.leases[key]
  return true
}
export function award(p,car,token,id,s){
  const key=ticketKey(car),track=stages[id],old=p.records[id]
  if(!s||!Number.isFinite(s.elapsed)||s.elapsed<=0||!Number.isFinite(s.s)||!Number.isSafeInteger(s.coins)||s.coins<0||!Number.isFinite(s.score)||s.score<0)return null
  if(!track||!unlocked(p,id)||!token||p.leases[key]?.token!==token||s.result!=='win'||s.coins<track.goal||s.s<track.length||s.elapsed>track.limit)return null
  const drift=Math.min(20,Math.floor(s.score/60))
  const bonus=old?0:track.bonus
  const total=track.prize+bonus+s.coins+drift
  p.coins+=total
  p.records[id]={time:Math.min(old?.time??Infinity,s.elapsed),coins:Math.max(old?.coins||0,s.coins),wins:(old?.wins||0)+1}
  // Retire the result ticket without ending the paid rental.
  p.leases[key].token=newToken()
  return {total,bonus,drift,record:!old||s.elapsed<old.time}
}
// Serialize writes from multiple tabs where Web Locks are available.
export function transact(fn){
  function commit(){
    const profile=ledger(),result=fn(profile)
    const saved=write('profile',profile)
    return {profile,result,saved}
  }
  return globalThis.navigator?.locks?.request? navigator.locks.request('nightshift-v2-wallet',commit):Promise.resolve().then(commit)
}
