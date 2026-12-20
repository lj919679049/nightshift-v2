import {fleet} from './economy.js';

const tau = Math.PI*2;
const gold = '#ffb340';
const ice = '#bcd5ee';
const panel = '#071323';
const white = '#f8fbff';
function clear(canvas,size) {
  const pixels = Math.ceil((canvas.clientWidth || size) * Math.min(2.4,Math.max(1.6,devicePixelRatio || 1)));
  if (canvas.width !== pixels || canvas.height !== pixels) canvas.width=canvas.height=pixels;
  const c = canvas.getContext('2d');
  c.setTransform(pixels/size,0,0,pixels/size,0,0);
  c.clearRect(0,0,size,size);
  c.lineJoin='round'; c.lineCap='round';
  return c;
}
function circle(c,x,y,r,fill,stroke,width=1) {
  c.beginPath(); c.arc(x,y,r,0,tau);
  if (fill) {c.fillStyle=fill; c.fill();}
  if (stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function line(c,points,color,width=1) {
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function text(c,str,x,y,size,color=white,font='800',family='Arial, "PingFang SC", sans-serif',align='center') {
  c.fillStyle=color;c.font=font+' '+size+'px '+family;
  c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
}
function label(c,str,x,y,size,spacing,col=white) {
  c.save();
  c.shadowBlur=5;c.shadowColor='#000';c.shadowOffsetY=2;
  if ('letterSpacing' in c) c.letterSpacing=spacing+'px';
  text(c,str,x,y,size,col,'italic 900');
  c.restore();
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#060d1900');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function player(c,x,y,yaw,scale=1) {
  c.save();c.translate(x,y);c.rotate(-yaw);c.scale(scale,scale);
  c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath();
  c.strokeStyle='#08111e';c.lineWidth=6;c.stroke();
  c.strokeStyle=white;c.lineWidth=2;c.stroke();c.fillStyle=gold;c.fill();
  c.restore();
}
function speedometer(canvas,s,bp) {
  const c=clear(canvas,280);
  const speed=Math.min(999,Math.round(Math.abs(s.speed)*3.6));
  const rpm=Math.max(.1,Math.min(1,s.rpm||0));
  const gear=s.gear<0?'R':String(s.gear||1);
  c.save();
  c.translate(140,137);
  const g=c.createRadialGradient(0,0,20,0,0,139);
  g.addColorStop(0,'#07101aab');g.addColorStop(.73,'#07101ac2');g.addColorStop(1,'#05081200');
  circle(c,0,0,138,g);
  const start=2.58, span=4.29;
  for(let i=0;i<72;i++) {
    const f=i/71;
    const col=f>.838?'#ff5361':gold;
    c.save();c.rotate(start+span*f);
    c.fillStyle=f<=rpm?col:col+'53';
    c.fillRect(114,-2.48,10,4.96);
    c.restore();
  }
  for(let i=0;i<=45;i++) {
    c.save();
    const a=start+span*i/45;
    c.rotate(a);
    c.fillStyle=i>37?'#fa465d':'#e1edf8c0';
    c.fillRect(i%5===0?102:107,-.72,i%5===0?8:3,1.44);
    c.restore();
    if (i%5===0) text(c,String(i/5),Math.cos(a)*92,Math.sin(a)*92,11,i>37?'#ff626b':ice,'italic 800');
  }
  c.save();c.rotate(start+span*rpm);
  c.shadowColor=white;c.shadowBlur=5;
  c.fillStyle=white;c.fillRect(98,-2,33,4);c.restore();
  const num=String(speed).padStart(3,'0');
  for(let i=0;i<3;i++) {
    const dim=i===0&&speed<100||i===1&&speed<10;
    c.shadowBlur=7;c.shadowColor='#050711cc';c.shadowOffsetY=3;
    text(c,num[i],(i-1)*51-2,4,80,dim?'#8491a455':white,'italic 1000','"Arial Black", Arial, sans-serif');
  }
  c.shadowBlur=0;c.shadowOffsetY=0;
  label(c,'KM/H',-26,62,16,1.5,'#e0e5ef');
  c.transform(1,0,-.22,1,0,0);
  c.fillStyle=rpm>.83?'#ff5c57':gold;c.fillRect(31,46,39,30);
  text(c,gear,50,62,24,'#151322','1000');
  c.restore();
  label(c,fleet[bp.model].name,140,257,16,3.1);
}

const mint='#58f1dc', red='#ff405b';
const palette=['#61ebde','#ff9969','#ffae5b','#9eaeff'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rect(c,x,y,w,h,r,col) {
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);
  c.fillStyle=col;c.fill();
}

function pin(c,kind,x,y,r=1) {
  c.save();c.translate(x,y);c.scale(r,r);
  if(kind==='coin'){
    circle(c,0,0,8,'#ffba22','#653512',2.4);
    circle(c,0,0,5,'#ffad14','#ffed75',2);
    line(c,[[0,-2],[0,2]],'#fff6c0',1.5);
  }else if(kind==='barrier'){
    rect(c,0,0,24,15,3,'#3c1123');
    rect(c,0,0,21,12,2,red);
    line(c,[[-7,4],[-3,-4]],white,2.8);
    line(c,[[2,4],[6,-4]],white,2.8);
  }else if(kind==='traffic'){
    rect(c,0,0,15,24,5,'#071a2b');
    rect(c,0,0,11,20,3,'#cfeaff');
    rect(c,0,-3,9,5,2,'#47688d');
    rect(c,0,5,9,3,1,'#47688d');
  }
  c.restore();
}
function flag(c,x,y,w) {
  c.fillStyle=panel;c.fillRect(x-w/2-1,y-w*.092-1,w+2,w*.184+2);
  const k=w/16;
  c.fillStyle=white;
  for(let i=0;i<16;i++)for(let j=0;j<3;j++)if((i+j)%2===0)c.fillRect(x-w/2+i*k,y+(j-1.5)*k,k,k);
}
function grid(c,size,step,offset=0) {
  for(let i=0;i<size;i+=step){
    line(c,[[i,0],[i,size]],'#b3deff0d');
    line(c,[[0,i+offset],[size,i+offset]],'#b3deff0d');
  }
}

// A forward strip, with lateral space enlarged so the three lanes remain
// distinct even when the display is only 110 CSS pixels wide.
function mini(canvas,state,stage) {
  const c=clear(canvas,256);
  const accent=palette[stage.id],d=state.s,cur=stage.center(d),slope=state.slope;
  const factor=1.14-.17*clamp(state.speed/80,0,1);
  const Y=s=>174-(s-d)*factor;
  const X=s=>128+69*Math.tanh((stage.center(s)-cur-.5*slope*(s-d))*.029);
  const loc=(s,u)=>[X(s)+u*4.38,Y(s)];
  const lo=Math.max(0,d-54),hi=Math.min(stage.length,d+177);
  const points=[];
  for(let j=0;j<=58;j++)points.push(loc(lo+(hi-lo)*j/58,0));
  c.save();
  c.shadowBlur=9;c.shadowColor='#0209169e';
  circle(c,128,112,108,'#091728e8','#0b1323f5',4);
  c.shadowBlur=0;
  circle(c,128,112,105,'#0d2136df',accent+'ac',2);
  c.save();c.clip();
  glow(c,73,61,194,accent+'28');
  grid(c,256,26,(d*factor)%26);
  for(const [col,w] of [['#05101c',100],[accent+'bd',95],['#263951',89]])line(c,points,col,w);
  c.setLineDash([8,9]);c.lineDashOffset=d%17;
  for(const k of [-1,1])line(c,points.map(([x,y])=>[x+k*11.2,y]),'#d3e4f66b',2);
  c.setLineDash([]);
  for(const a of state.items){
    if(a.s<lo||a.s>hi||!a.active||a.passed)continue;
    const [x,y]=loc(a.s,a.u);
    if(a.kind==='gate'){
      if(a.s>=stage.length)flag(c,x,y,89);
      else {
        line(c,[[x-44,y],[x+44,y]],mint+'8c',2.5);
        for(const t of [-42,42])rect(c,x+t,y,5,18,2,mint);
      }
    }
  }
  for(const a of state.items){
    if(a.s<lo||a.s>hi||!a.active||a.kind==='gate')continue;
    c.globalAlpha=a.s<d-3?.38:1;
    pin(c,a.kind,...loc(a.s,a.u),a.kind==='coin'?.846:.899);
  }
  c.globalAlpha=1;
  const px=128+4.38*state.u;
  glow(c,px,174,32,'#ffe3a867');
  player(c,px,174,state.yaw+Math.atan(slope)-Math.atan(.5*slope),1.12);
  c.restore();
  circle(c,128,112,104,null,'#050f1dbf',4);
  circle(c,128,112,106,null,'#c4e8ffbb',1.7);
  // Fine arc tracks total course progress without obscuring the driving line.
  c.beginPath();c.arc(128,112,109,-Math.PI/2,tau*d/stage.length-Math.PI/2);
  c.strokeStyle=mint;c.lineWidth=4;c.stroke();
  label(c,stage.name+'  /  '+Math.ceil(stage.length-d)+' m',128,237,19,.52);
  c.restore();
}

// The overview is a strip map, not an equal-scale orthographic projection.
// Lane positions and coin runs are widened to keep long stages legible.
function overview(canvas,state,stage,config) {
  const c=clear(canvas,768),L=stage.length,accent=palette[stage.id];
  const startY=654,endY=111,span=startY-endY;
  const pct=clamp(state.s/L,0,1);
  c.fillStyle='#081523';c.fillRect(0,0,768,768);
  glow(c,603,135,710,accent+'1c');
  grid(c,768,32);
  const centers=Array.from({length:241},(_,i)=>stage.center(i/240*L));
  const min=Math.min(...centers),max=Math.max(...centers);
  const factor=[302,281,274,254][stage.id]/Math.max(1,max-min),middle=(max+min)/2;
  // Allocate a little more vertical room to long sweeps. The scale remains
  // monotone so every item, progress tick and gate references the same road.
  const arc=[0];
  for(let i=1;i<centers.length;i++)arc.push(arc[i-1]+Math.hypot(1,(centers[i]-centers[i-1])*.58));
  const depth=s=>{
    const f=clamp(240*s/L,0,240),i=Math.floor(f);
    return (arc[i]+(arc[Math.min(i+1,240)]-arc[i])*(f-i))/arc[240];
  };
  const X=s=>384+(stage.center(s)-middle)*factor;
  const Y=s=>startY-span*depth(s);
  const half=55;
  const path=centers.map((a,i)=>[384+(a-middle)*factor,startY-span*arc[i]/arc[240]]);
  c.save();c.beginPath();c.rect(0,83,768,601);c.clip();
  for(let i=0;i<=4;i++){
    const at=i*L/4,y=Y(at);
    line(c,[[32,y],[736,y]],'#adc8e02b',1.5);
    text(c,Math.round(at)+' m',26,y-16,23,ice,'700','Arial','left');
    const col=state.s>=at?mint:white;
    text(c,i===0?'起点':i===4?'终点':(i*25)+'%',730,y-15,23,col,'800','Arial,"PingFang SC"','right');
  }
  // Use offset polylines instead of wide strokes on tight bends. A wide
  // round stroke would merge neighbouring switchbacks on the longest course.
  const band=(w,col)=>{
    c.beginPath();
    path.forEach(([x,y],i)=>i?c.lineTo(x-w,y):c.moveTo(x-w,y));
    for(let i=path.length-1;i>=0;i--)c.lineTo(path[i][0]+w,path[i][1]);
    c.closePath();c.fillStyle=col;c.fill();
  };
  band(half+6,'#04101b');
  band(half+2,accent);
  band(half,'#273d54');
  for(const side of [-1,1])line(c,path.map(([x,y])=>[x+side*half,y]),accent+'dd',1.64);
  c.save();c.beginPath();c.rect(0,Y(state.s),768,768);c.clip();
  band(half,mint+'37');
  line(c,path,mint+'b3',4);
  c.restore();
  c.setLineDash([8,9]);
  for(const k of [-1,1])line(c,path.map(([x,y])=>[x+k*13,y]),'#d7edff72',1.5);
  c.setLineDash([]);
  for(let i=1;i<4;i++){
    const at=i*L/4,x=X(at),y=Y(at);
    for(const t of [-1,1])rect(c,x+t*half,y,7,19,3,mint);
  }
  flag(c,X(L),Y(L),half*2);
  line(c,[[X(0)-half,Y(0)],[X(0)+half,Y(0)]],white,4);

  // Plot each coin separately to retain the lane on consecutive bends.
  for(const a of state.items){
    if(!a.active||a.passed||a.kind==='gate'||a.s>L||a.s<state.s-1)continue;
    const x=X(a.s)+a.u*5.02,y=Y(a.s);
    if(a.kind==='coin')circle(c,x,y,4.8,'#ffce46','#73441e',1.35);
    else pin(c,a.kind,x,y,a.kind==='barrier'?.79:.741);
  }
  const x=X(state.s)+state.u*5.02,y=Y(state.s);
  glow(c,x,y,42,'#ffe8b896');
  player(c,x,y,0,1.23);
  c.restore();
  rect(c,384,44,768,82,0,'#071323d9');
  text(c,stage.name,30,35,32,white,'900','Arial,"PingFang SC"','left');
  text(c,stage.en+'    /    '+fleet[config.model].name,31,66,17,accent,'italic 900','Arial','left');
  text(c,Math.floor(pct*100)+'%',733,35,42,mint,'italic 900','Arial','right');
  text(c,Math.floor(state.s)+' / '+L+' m',733,66,19,ice,'700','Arial','right');
  line(c,[[31,85],[737,85]],'#bfd3eb38',3);
  if(pct>0)line(c,[[31,85],[31+pct*706,85]],mint,3);
  line(c,[[30,688],[738,688]],'#bfd3eb38',1.5);
  const entries=[['player','我的车'],['coin','金币'],['traffic','车流'],['barrier','路障'],['gate','终点']];
  entries.forEach(([kind,caption],i)=>{
    const x=61+i*143,y=727;
    if(i===0)player(c,x,y,0,.91);
    else if(kind==='gate')flag(c,x,y,39);
    else pin(c,kind,x,y,kind==='traffic'?1.29:1.47);
    text(c,caption,x+56,y+1,25,white);
  });
}

export function createHUD(mapCanvas,speedCanvas) {
  return {
    draw(state,stage,config) {
      mini(mapCanvas,state,stage);
      speedometer(speedCanvas,state,config);
    },
    big:overview
  };
}
