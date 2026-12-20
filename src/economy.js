export const colors=['#ff6225','#dd163c','#f5c434','#1fd8c5','#2968ed','#7638bf','#dfe8f2','#242635','#6f9263']
export const paintNames=['落日橙','绯红','柠檬黄','翡翠','湛蓝','紫晶','珍珠白','曜石黑','松石绿']
export const fleet=[
  ['VORTEX','超级跑车','V8 双涡轮','中置后驱','S',0,108,307,3.2,83],
  ['KAIRO','街头跑车','直列六缸','前置四驱','A',6,62,241,4.5,89],
  ['RAVEN','美式肌肉车','V8 自然吸气','前置后驱','A',5,78,288,3.8,63],
  ['PIXEL','轻巧掀背车','直列四缸','前置前驱','C',2,25,185,6.7,82],
  ['TORQUE','越野拉力车','V6 增压','全时四驱','B',8,44,216,5.3,94],
  ['APEX','敞篷赛车','V10 自然吸气','中置后驱','S+',1,142,326,2.9,95],
  ['ZENITH','电动超跑','四电机','矢量四驱','X',3,188,354,2.2,88]
].map(([name,type,engine,layout,grade,paint,price,top,accel,grip],id)=>({id,name,type,engine,layout,grade,paint,price,top,accel,grip}))
export const order=[3,4,1,2,0,5,6]
export const parts=[
  ['wheels','轮毂',['石墨双五辐','金色密辐','银色六辐'],[0,18,12]],
  ['wing','尾翼',['原厂低翼','赛道高翼','轻量无翼'],[0,25,9]],
  ['kit','包围',['原厂套件','街头碳纤','赛道风刀'],[0,16,32]]
]
export function defaultCar(model){
  return {model,color:colors[fleet[model].paint],wheels:0,wing:0,kit:0}
}
export function stats({model,wheels=0,wing=0,kit=0}){
  const car=fleet[model]
  return {top:car.top+[0,3,-2][wheels]+[0,-6,5][wing]+[0,5,8][kit],
    accel:Math.max(1.8,+(car.accel-[0,.24,.1][wheels]-[0,0,.06][wing]-[0,.14,.25][kit]).toFixed(2)),
    grip:Math.min(99,car.grip+[0,2,5][wheels]+[0,7,-4][wing]+[0,1,3][kit])}
}
export function paintPrice(model,color){
  return colors[fleet[model].paint]===color?0:[7,8,6,11,10,13,9,5,12][colors.indexOf(color)]
}
export function quote(car){
  const rent=fleet[car.model].price,paint=paintPrice(car.model,car.color)
  const extras=paint+parts.reduce((sum,[key,,,prices])=>sum+prices[car[key]],0)
  return {rent,extras,paint,total:rent+extras}
}
