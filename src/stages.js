// Progress s is measured along the forward axis. The exact same function bends
// the road, verges, traffic, minimap, camera and steering model.
const courses=[
  ['霓虹中环','CENTRAL',1050,38,10,65,35,0x29324c,.0085,1,[[25,117,0],[8,52,1.4],[3,35,-.7]],'雨夜商街','沿金币线穿过施工区，避开车流。'],
  ['落日海岸','SUNSET BAY',1400,46,17,90,50,0xeea283,.005,.27,[[39,112,1.9],[10,48,-1.35],[5,39,.45]],'海滨大道','留意连续长弯，提前向内侧收线。'],
  ['赤岩峡谷','RED CANYON',1700,50,26,120,70,0xd59368,.0046,.05,[[43,101,0],[15,59,2.62],[5,34,-.84]],'荒漠黄昏','避开密集路障，用短刹修正弯道。'],
  ['极光雪岭','POLAR SUMMIT',2200,57,40,160,90,0x6884a9,.0068,.61,[[34,87,2.2],[14,49,-.76],[5,32,.5]],'雪夜山道','连续反向弯，留出足够的制动距离。']
]
export const stages=courses.map(([name,en,length,limit,goal,prize,bonus,fog,density,wet,waves,weather,hint],id)=>{
  const center=s=>waves.reduce((x,[a,p,b])=>x+a*(Math.sin(s/p+b)-Math.sin(b)),0)
  const slope=s=>(center(s+.1)-center(s-.1))*5
  return {id,name,en,length,limit,goal,prize,bonus,fog,density,wet,weather,hint,center,slope}
})
