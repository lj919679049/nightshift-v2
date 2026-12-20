// Stage scenery is authored in (lateral distance, elevation, negative progress).
// Repeated tiles share UV, index and baked-light buffers. Only their positions
// are warped onto each individual curve, once, when the route is loaded.
import * as THREE from '../lib/three.module.js';
import {randomSource,paintAtlas,Batch,buildBlock,crossing} from './sceneryKit.js';
import {biomeArt} from './sceneryArt.js';

const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
const sides=[-1,1], tileLength=80;
function beam(b,a,d,w,col,zOffset=0) {
  const dx=d[0]-a[0],dy=d[1]-a[1],k=w*.5/Math.max(.01,Math.hypot(dx,dy));
  const p=(v,t)=>[v[0]+dy*k*t,v[1]-dx*k*t,v[2]+zOffset];
  b.quad(p(a,-1),p(d,-1),p(d,1),p(a,1),'flat',col);
}
function rod(b,a,d,r1,r2,col,n=6){
  const A=new THREE.Vector3(...a),D=new THREE.Vector3(...d),v=D.clone().sub(A).normalize();
  const p=new THREE.Vector3(Math.abs(v.y)>.9?1:0,Math.abs(v.y)>.9?0:1,0).cross(v).normalize();
  const q=v.clone().cross(p);
  function vertex(pt,r,i){
    const t=i*tau/n;
    return pt.clone().addScaledVector(p,cos(t)*r).addScaledVector(q,sin(t)*r).toArray();
  }
  for(let j=0;j<n;j++){
    const k=.53+.37*cos(j*tau/n);
    b.quad(vertex(A,r1,j),vertex(A,r1,j+1),vertex(D,r2,j+1),vertex(D,r2,j),'flat',col,k,k*1.18);
  }
}
function lamp(T,x,z,h=6.2) {
  const {near:b,glow:g,id}=T,side=Math.sign(x);
  const light=id===1?0xffdb8f:id===2?0xff9844:0xffdca4;
  const frame=id===3?0x394060:0x665367;
  b.box(x,.57,z,.29,1.14,.29,frame);
  b.box(x,h*.5,z,.122,h,.122,frame);
  b.front(x-.05,h*.45,z+.068,.019,h*.78,'flat',light,.67);
  const l=x-side*1.53;
  beam(b,[x,h-.47,z],[l,h+.26,z],.115,frame);
  b.box(l,h+.18,z,.85,.14,.38,frame);
  b.box(l,h+.08,z,.68,.108,.35,light,1.6);
  g.front(l,h+.07,z+.21,5.63,3.4,'spot',light,.94);
  g.side(l,h+.07,z,4.3,3.5,'spot',light,.7);
  g.deck(x,.097,z,3.1,5.2,'spot',light,.22);
}
function billboard(T,x,y,z,w,key) {
  const {near:b,glow:g,id}=T;
  const h=w*.25;
  for(const s of sides)b.box(x+s*w*.39,(y-.1)*.5,z-.22,.15,y+.2,.18,0x453343);
  b.box(x,y,z,w+.24,h+.2,.35,0x362d41);
  b.front(x,y,z+.19,w,h,'sign'+key,0xffffff,1,1.21);
  b.front(x,y,z-.19,w,h,'sign'+key,0xffffff,1,1.21,true);
  b.front(x,y-h*.5-.082,z+.192,w,.075,'flat',id===3?0x8bffff:0xffc564,1.38);
  g.front(x,y,z+.21,w*1.61,h*2.5,'spot',id===3?0x78aaff:0xff7a38,.24);
}
function band(b,x0,y0,x1,y1,col,tex='flat',lower=1,upper=1,step=4) {
  for(let z=-40;z<40;z+=step){
    b.quad([x0,y0,z],[x0,y0,z+step],[x1,y1,z+step],[x1,y1,z],tex,col,lower,upper);
  }
}
function cluster(T,x,y,z,r,tint=0xffffff){
  const b=T.near;
  b.front(x,y+r*.44,z,r*1.4,r,'shrub',tint,.56,1.18);
  b.side(x,y+r*.45,z,r*1.52,r,'shrub',tint,.61,1.24);
}

function cityTile(T){
  const {v,rects}=T;
  const [far,near,glow]=buildBlock(1,v,rects);
  T.far=far;T.near=near;T.glow=glow;
  if(v%3!==1)T.over=crossing(rects,v%2===0?1:4);
}
function tile(id,v,rects,solid,light){
  const rng=randomSource(465843+v*8071+id*97289);
  const T={id,v,rects,rand:rng,range:(a,b)=>a+(b-a)*rng(),pick:arr=>arr[Math.floor(rng()*arr.length)],
    far:new Batch(rects),near:new Batch(rects),glow:new Batch(rects),over:new Batch(rects),motion:[]};
  [cityTile,coastTile,canyonTile,snowTile][id](T);
  const parts=[];
  for(const [kind,range] of [['far',355],['near',172],['over',234],['glow',133]]){
    const b=T[kind];
    if(b.pos.length)parts.push({geometry:b.build(kind==='glow'?light:solid).geometry,material:kind==='glow'?light:solid,kind,range});
  }
  for(const {b,...motion} of T.motion){
    parts.push({geometry:b.build(solid).geometry,material:solid,kind:'moving',range:256,...motion});
  }
  return parts;
}

export function createScenery(stage) {
  const root=new THREE.Group(),id=Number(stage.id);
  root.name='Route '+(id+1)+' / scenery';
  const {texture,rects}=paintAtlas(id?biomeArt(id):null);
  const params={map:texture,vertexColors:true,side:THREE.DoubleSide,toneMapped:false};
  const solid=new THREE.MeshBasicMaterial({...params,alphaTest:.46});
  const light=new THREE.MeshBasicMaterial({...params,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  light.forceSinglePass=true;
  const templates=new Map(),pieces=[];
  const cache=new Map();
  const center=s=>{
    const k=Math.round(s*32);
    if(!cache.has(k))cache.set(k,stage.center(k/32));
    return cache.get(k);
  };
  const count=Math.ceil((stage.length+352)/tileLength);
  for(let i=-2;i<count;i++){
    const station=i*tileLength+40;
    const v=((i%8)+8)%8;
    if(!templates.has(v))templates.set(v,tile(id,v,rects,solid,light));
    for(const part of templates.get(v)){
      let geo=part.geometry;
      if(part.kind!=='moving'){
        const g=new THREE.BufferGeometry();
        const pos=geo.attributes.position.clone(),a=pos.array;
        for(let n=0;n<a.length;n+=3) a[n]+=center(station-a[n+2]);
        g.setIndex(geo.index);g.setAttribute('position',pos);
        g.setAttribute('uv',geo.attributes.uv);g.setAttribute('color',geo.attributes.color);
        g.computeBoundingSphere();geo=g;
      }
      const mesh=new THREE.Mesh(geo,part.material);
      if(part.kind==='moving'){
        mesh.position.set(center(station-part.z)+part.x,part.y,part.z-station);
        mesh.rotation.order='YXZ';mesh.rotation.y=part.yaw||0;
      }else mesh.position.z=-station;
      mesh.name='S'+i+' '+part.kind;
      root.add(mesh);
      pieces.push({mesh,station,kind:part.kind,range:part.range,omega:part.omega,phase:part.phase||0});
    }
  }
  cache.clear();templates.clear();
  function update(s,time=0,aerial=false){
    for(const p of pieces){
      const dz=p.station-s;
      p.mesh.visible=dz>-125&&dz<p.range+40&&!(aerial&&p.kind==='over'&&Math.abs(dz)<19);
      if(p.mesh.visible&&p.omega)p.mesh.rotation.z=p.phase+time*p.omega;
    }
  }
  function dispose(){
    const geometries=new Set(pieces.map(p=>p.mesh.geometry));
    geometries.forEach(g=>g.dispose());
    texture.dispose();solid.dispose();light.dispose();root.clear();root.removeFromParent();pieces.length=0;
  }
  update(0);
  return {root,update,dispose};
}

// Sunset Bay
function palm(T,x,z,h) {
  const {near:b,range}=T;
  const dx=range(-.72,.72),dz=range(-.63,.63);
  const p=t=>[x+dx*t*t,h*t-.04,z+dz*t];
  rod(b,p(0),p(.55),.205,.133,0xae6750);
  rod(b,p(.55),p(1),.133,.108,0x865449);
  for(let j=0;j<7;j++){
    const t=.1+j*.122;
    rod(b,p(t),p(t+.014),.207-.09*t,.205-.09*t,0x714340,5);
  }
  const a0=range(0,tau);
  for(let j=0;j<13;j++){
    const a=j*2.4+a0,len=range(2.16,3.66),rise=range(.05,1.35);
    const width=range(.57,1.12),drop=range(.71,2.13);
    const edge=(t,s)=>[x+dx+len*t*cos(a)+width*sin(a)*s,h+rise*4*t*(1-t)-drop*t*t,z+dz+len*t*sin(a)-width*cos(a)*s];
    for(let i=0;i<3;i++){
      const t=i/3,u=t+1/3;
      // Crop thirds of the silhouette to the three sections of a bent leaf.
      const key='leaf'+i;
      if(!b.rects[key]){
        const [l,v,r,V]=b.rects.frond;
        b.rects[key]=[l+(r-l)*t,v,l+(r-l)*u,V];
      }
      b.quad(edge(t,-.5),edge(u,-.5),edge(u,.5),edge(t,.5),key,0xffefe4,.81+.5*rise);
    }
  }
}
function suite(T,z,w,h,k) {
  const {far:b,near:n,glow:g,range,pick}=T;
  const ivory=pick([0xffd6ae,0xffb49e,0xeabac7,0x98d2ce]),neon=pick([0x56ffdc,0xff4283,0xff9a60]);
  const x=-17.5;
  b.box(x-7.5,h*.5,z,15,h,w,ivory,1.2,.67);
  b.front(x-7.5,h*.57,z+w*.5+.04,13,h*.77,'glass',0xf8dfed,.58,.92);
  b.side(x+.06,h*.58,z,w-.75,h*.77,'glass',0xffffff,.81,1.02);
  const floors=Math.max(2,Math.round((h-4)/3.45));
  for(let i=0;i<=floors;i++){
    const y=4.17+(h-4.17)*i/floors;
    b.box(x+.39,y,z,1.35,.26,w+.12,ivory);
    b.side(x+1.093,y+.07,z,w+.11,.112,'flat',i%2===0?neon:0xfce7bf,1.4);
    if(i<floors){
      n.side(x+1.058,y+.69,z,w,.09,'flat',0x7e5264);
      n.side(x+1.061,y+.37,z,w,.045,'flat',0xffc490);
    }
  }
  for(const dz of [-.48,-.15,.15,.48]) {
    n.box(x+.32,h*.5,z+w*dz,.82,h,.32,ivory);
  }
  b.box(x+.34,2.1,z,.99,4.14,w,0x53455d);
  b.side(x+.856,1.88,z,w,3.57,'s'+(k%7),0xffe7d6,1.15);
  b.box(x+1,4.07,z,3,.34,w+.33,0xfcb696);
  b.side(x+2.53,4.07,z,w,.11,'flat',neon,1.6);
  b.side(x+1.123,5.61,z,w*.76,2.35,'sign'+k,0xffffff,1.26);
  b.box(x+1.15,6.92,z+w*.42,3.39,3.18,.37,0x793e51);
  b.front(x+1.15,6.92,z+w*.42+.204,3.34,2.92,'p'+(k%4),0xffffff,1.12);
  b.box(x-5,h+.65,z,8,1.31,w*.74,ivory);
  b.front(x-7.7,h+.48,z+w*.5+.1,11.8,2.18,'sign'+k,0xffffff,1.5);
  for(let j=0;j<3;j++)b.front(x-7.5,h-.92-j*.38,z+w*.5+.1,14,.12,'flat',neon,1.2);
  g.side(x+2.72,4.2,z,w*1.2,6.8,'spot',neon,.44);
  g.deck(x+3.85,.13,z,4.09,w,'spot',neon,.3);
}
function ferrisWheel(T,x,z){
  const {far:f,near:n}=T,b=new Batch(T.rects);
  const y=16.85,R=13.9;
  const pt=(a,r,d=0)=>[r*cos(a),r*sin(a),d];
  f.box(x,.56,z,37,1.58,12,0xb46753);
  for(const s of sides){
    for(const d of sides)rod(f,[x+s*9,1,z+d*5],[x,y,z+d*1.87],.5,.28,0xf6b798);
    f.box(x,1.46,z+s*5.87,36.9,.13,.1,0xffe097);
  }
  for(let j=0;j<40;j++){
    const a=tau*j/40,next=tau*(j+1)/40;
    const light=j%2===0?0xff86ad:0xfff3b3;
    for(let d of [-.71,.71]){
      beam(b,pt(a,R,d),pt(next,R,d),.33,light);
      beam(b,pt(a,R-1.24,d),pt(next,R-1.24,d),.21,0xffb27d);
      beam(b,pt(a,R,d),pt(next,R-1.24,d),.12,0xffd98c);
      beam(b,pt(a,1.31,d),pt(a,R-1.22,d),.076,0xfce1cc);
    }
    if(j%2===0){
      const [u,v]=pt(a,R);
      b.box(u,v,0,.23,.19,1.86,0xffd487);
      b.front(u,v,1.18,2.29,2.27,'disc',j%4===0?0xff4778:0x447f9f);
      b.front(u,v,1.205,1.68,1.7,'disc',0xffd887);
      b.front(u,v,1.217,1.2,1.17,'disc',0x693966);
    }
  }
  b.front(0,0,1.21,5.1,5.1,'disc',0xff4a79);
  b.front(0,0,1.28,4.31,4.31,'disc',0xffdc8d);
  b.front(0,0,1.3,3.13,3.13,'disc',0xff467b);
  n.front(x,2.92,z+6.11,14.35,2.93,'sign1');
  for(let j=-16;j<=16;j+=2){
    n.box(x+j,1.63,z+5.86,.1,.88,.12,0xae5365);
    n.front(x+j,2.11,z+5.94,.21,.21,'disc',0xffec94,1.5);
  }
  for(const s of sides){
    n.box(x+s*11.62,2.39,z+4.02,5.2,2.32,3.33,0xcf5251);
    n.front(x+s*11.62,2.57,z+5.699,5.14,2.05,'s0');
    n.box(x+s*11.62,3.62,z+4.02,5.63,.26,3.75,0xffdc84);
  }
  T.motion.push({b,x,y,z,omega:.094});
}
function sailboat(T,x,z,r) {
  const {far:b}=T,y=-1;
  b.box(x,y+.6*r,z,5.8*r,.98*r,1.79*r,0xe8c2c0);
  b.box(x,y+1.13*r,z,3.1*r,.57*r,1.44*r,0x704868);
  b.box(x,y+4.33*r,z,.122*r,8.61*r,.122*r,0x725260);
  const point=(u,v)=>[x+u*r,y+v*r,z];
  for(const s of sides){
    b.quad(point(s*.14,1.86),point(s*2.87,1.86),point(s*1.1,s===1?5.17:5.86),
      point(s*.14,s===1?7.65:8.49),'flat',s===1?0xf97961:0xffe1bd,.77,1.14);
  }
}
function umbrella(T,x,z,tone){
  const {near:b}=T;
  b.box(x,.81,z,.085,3.16,.085,0xd98765);
  const p=(j,r,h)=>[x+cos(j*tau/12)*r,h,z+sin(j*tau/12)*r];
  for(let j=0;j<12;j++){
    const col=j%2?0xffebc3:tone;
    b.quad(p(j,2,1.56),p(j+1,2,1.56),p(j+1,.09,2.47),p(j,.09,2.47),'flat',col,.64,1.05);
  }
  for(const side of sides){
    b.box(x,-.11,z+side*.97,2.5,.18,.72,0xffe7c5);
    b.box(x,-.007,z+side*.97,2.35,.052,.58,tone);
  }
}
function coastTile(T) {
  const {v,far:b,near:n,range,rand,pick}=T;
  band(b,-10.98,.07,-35,.07,0xc98f8c,'pave',2.34,1.48);
  band(b,10.98,.07,15,.081,0xffdac7,'pave',2.83,2.52);
  band(b,15,.08,26,-1.23,0xffebb9,'soil',.93,.74);
  band(b,26,-1.23,31,-1.64,0xa7c4dc,'soil',.78,.64);
  for(let x=24;x<240;x+=27) band(b,x,-1.06,x+27,-1.06,0xffffff,'water',1.05,.93,20);
  for(let j=0;j<160;j++){
    const x=range(26,119),z=range(-40,40);
    n.deck(x,-1.025,z,range(.83,6.65),range(.027,.19),'flat',pick([0xffc693,0xb9dcde,0xff999d]),range(.6,1.17));
  }
  for(let i=0;i<20;i++)n.deck(range(24.8,25.97),-1.027,i*4-38,.19+rand()*.61,4.24,'flat',0xffe6cc,.74);
  for(let j=0;j<4;j++){
    const z=-30+j*20;
    suite(T,z,range(15.7,19.91),range(11,31),Math.floor(rand()*6));
    const H=range(28,78);
    b.side(-39,H*.5,z,19,H,'glass',0xed9dae,.48,.79);
    b.front(-50,H*.5,z+9.72,22,H,'glass',0xf4bdba,.52,.88);
    b.front(-50,H,z+9.75,22,.29,'flat',0xffb98a);
  }
  for(let j=0;j<6;j++)for(const s of sides){
    const z=-34+j*13.3+range(-1.38,1.38),x=s*13.94;
    if((v===0||v===5)&&s===1&&(j===2||j===3))continue;
    palm(T,x,z,range(6.4,10.4));
    n.box(x,.24,z,1.73,.43,1.68,0xe6ad96);
    for(let i=-1;i<=1;i++)cluster(T,x+i*.52,.31,z,range(.65,1.1),0x76bf82);
  }
  if(v===0||v===5)ferrisWheel(T,36,-29);
  else {
    for(let i=0;i<4;i++)umbrella(T,range(17.8,21.1),i*20-29,pick([0xff5362,0x29beba,0xef9155]));
    for(let j=0;j<3;j++)sailboat(T,range(39,84),range(-35,35),range(.78,1.82));
  }
  if(v%3===1)billboard(T,18.7,4.42,8,9.2,0);
  for(const side of sides)for(const z of [-15,18])if(side===-1||v!==0)lamp(T,side*11.68,z,6.47);
}

// Red Canyon
function mesa(T,x,z,w,d,h){
  const {far:b,range}=T;
  const n=11;
  const radius=Array.from({length:n},()=>range(.84,1.07));
  const slope=Array.from({length:n},()=>range(-.016,.016));
  const layers=[[0,1],[.16,.86],[.29,.69],[.33,.61],[.37,.59],[.54,.5],[.81,.48],[.84,.51],[.88,.53],[.95,.49],[1,.42]];
  const shift=range(-.12,.12);
  const rings=layers.map(([height,scale])=>radius.map((r,i)=>{
    const a=i*tau/n,k=scale*r*range(.97,1.05);
    return [x+w*(k*cos(a)+shift*height),height*h+slope[i]*h-.86,z+d*k*sin(a)];
  }));
  const colors=[0xffb584,0xffad86,0xfa9065,0xffd488,0xffcaa3,0xffe2c2,0xfa987c,0xff965c,0xffc794,0xffd896];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,day=.58+.33*cos(i*tau/n+.12);
    for(let k=0;k<rings.length-1;k++){
      const s=day*range(.83,1.12),t=colors[k];
      b.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],'cliff',t,s*.78,s*1.14);
    }
    b.quad(rings.at(-1)[i],rings.at(-1)[j],[x,h-.63,z],[x,h-.63,z],'soil',0xffbc88);
  }
}
function rock(T,x,y,z,r,color) {
  const b=T.near,n=6,f=T.range(.43,.95);
  const p=(i,h)=>[x+r*cos(tau*i/n)*(1-h*.4),y+h*r*f,z+r*sin(tau*i/n)*(1-h*.6)];
  for(let j=0;j<n;j++){
    const l=.55+.23*cos(tau*j/n);
    b.quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),'flat',color,l*.64,l);
    b.quad(p(j,1),p(j+1,1),[x,y+r*f*1.05,z],[x,y+r*f*1.05,z],'flat',color,1.12);
  }
}
function cactus(T,x,z,h){
  const {near:b,range}=T;
  const color=0x759049;
  rod(b,[x,-.1,z],[x,h,z],h*.064,h*.043,color,7);
  rod(b,[x,h,z],[x,h*1.05,z],h*.043,.01,color,7);
  for(const s of sides){
    const y=range(.32,.52)*h,dx=s*h*.21;
    rod(b,[x,y,z],[x+dx,y+.16,z],h*.041,h*.04,color);
    rod(b,[x+dx,y+.056,z],[x+dx,y+h*.36,z],h*.04,h*.029,color);
    rod(b,[x+dx,y+h*.36,z],[x+dx,y+h*.395,z],h*.029,.014,color);
  }
}
function turbine(T,x,z,h){
  const {far:b,range}=T;
  const r=h*.41, hub=new Batch(T.rects);
  rod(b,[x,0,z],[x,h,z],h*.028,h*.012,0xffdbc6,8);
  b.box(x,h,z,h*.039,h*.046,h*.1,0xeec2a6);
  b.front(x,h+h*.027,z+h*.032,.39,.35,'disc',0xff4b3b,1.22);
  const v=(j,l,d)=>[r*(l*cos(j)-d*sin(j)),r*(l*sin(j)+d*cos(j)),0];
  for(let j=0;j<3;j++){
    const a=j*tau/3;
    hub.quad(v(a,0,-.02),v(a,.94,-.04),v(a,.94,-.015),v(a,.22,.063),'flat',0xffcbaf,.76,1.07);
    hub.quad(v(a,.94,-.04),v(a,1,-.044),v(a,1,-.027),v(a,.94,-.015),'flat',0xf65935);
  }
  hub.front(0,0,.24,.12*r,.12*r,'disc',0xffdcc5);
  T.motion.push({b:hub,x,y:h,z:z+h*.051,omega:range(-.93,-.57),phase:range(0,tau)});
}
function station(T,x,z){
  const {near:b,glow:g}=T,s=Math.sign(x);
  b.deck(x,.067,z,18.41,31,'pave',0xffa790,3.18);
  b.box(x+s*4.9,2.21,z,7.82,4.48,24,0xad624e);
  b.side(x+s*.95,1.96,z,23.86,3.61,'s0',0xffd4b6,1.22);
  b.side(x+s*.81,4.46,z,15.89,2,'sign6',0xffffff,1,1,s===1);
  b.front(x+s*4.9,3.04,z+12.05,7.62,2,'sign9');
  b.box(x-s*3,5.1,z,10.59,.62,19.86,0xbe2921);
  b.box(x-s*3,5.48,z,10.93,.23,20.2,0xf4bc7a);
  b.box(x-s*3,4.81,z,10.7,.13,20,0xffe796);
  b.front(x-s*3,5.12,z+10.14,9.85,1.18,'sign7');
  for(const i of [-1,0,1]){
    const xx=x-s*2.86,zz=z+i*7.53;
    b.box(xx,2.46,zz,.45,4.89,.49,0xce352a);
    b.box(xx,.24,zz,1.96,.39,3.28,0x864748);
    for(const j of sides){
      const qz=zz+j*.79;
      b.box(xx,1.16,qz,.83,1.68,.95,0xff502b);
      b.box(xx,1.63,qz,.87,.73,.98,0xffc98b);
      b.side(xx-s*.46,1.67,qz,.75,.48,'flat',0x25444a);
      b.side(xx-s*.48,1.72,qz,.58,.1,'flat',0x54ecbe);
    }
    b.box(xx,4.72,zz,5,.13,.42,0xffe9b7);
    g.side(xx-s*.42,4.51,zz,6,4,'spot',0xffa451,.67);
  }
  billboard(T,x-s*3.28,5.14,z+15.07,7,7);
}
function viaduct(T){
  const b=T.over;
  for(const s of sides){
    b.box(s*16.5,7.15,0,4.61,14.3,6.42,0xa95d48);
    b.box(s*16.5,2.41,0,5.92,4.82,7.54,0x904438);
    b.box(s*16.5,13.7,0,6.13,1.53,7.59,0xd58f65);
  }
  b.box(0,14.79,0,67,1.09,7.72,0x73333b);
  b.box(0,15.45,0,67,.22,7.98,0xeba063);
  for(const s of sides){
    const z=s*3.55;
    b.box(0,19.83,z,63,.46,.45,0xad4538);
    b.box(0,20.14,z,63,.134,.48,0xffac67);
    for(let j=-7;j<7;j++){
      const x=j*4.5;
      b.box(x,17.6,z,.3,4.5,.41,0x953d37);
      beam(b,[x,15.44,z],[x+4.5,19.79,z],.32,0x793138);
      beam(b,[x+4.5,15.44,z+.08],[x,19.79,z+.08],.23,0xc9603e);
      b.box(x,20.36,z,.25,.3,.26,0xffad53);
    }
    for(let j=0;j<18;j++){
      const x=(j-9)*1.71,h=u=>14.34-.034*u*u;
      b.quad([x,h(x),z],[x+1.71,h(x+1.71),z],[x+1.71,14.34,z],[x,14.34,z],'cliff',0xfcb69a,.67,.41);
    }
  }
}
function canyonTile(T) {
  const {v,far:b,near:n,range,rand,pick}=T;
  const gasSide=v===0?-1:v===4?1:0;
  for(const s of sides){
    band(b,s*10.98,.015,s*23,-.17,0xffddb3,'soil',.65,1,8);
    band(b,s*23,-.17,s*64,-.37,0xffc7a4,'soil',1,.88,20);
    band(b,s*64,-.37,s*240,-1.1,0xf4a27b,'soil',.78,.52,40);
    const turbines=(s===1&&[0,2,5].includes(v))||(s===-1&&[3,6].includes(v));
    for(let j=0;j<3;j++){
      mesa(T,s*range(97,145),j*33-35,range(24,46),range(12,20),range(34,91));
    }
    if(turbines){
      turbine(T,s*range(37,44),-23,range(38,52));
      turbine(T,s*range(59,76),16,range(42,55));
    }else{
      for(let j=0;j<3;j++){
        const w=range(9,23),offs=range(3,17)+(s===gasSide?19:0);
        mesa(T,s*(13+w+offs),j*28-28,w,range(12,18),range(14,51));
      }
    }
    if(s===gasSide)station(T,s*21,0);
    for(let i=0;i<27;i++){
      const z=range(-40,40),x=s*range(11.86,23.4);
      if(s===gasSide&&Math.abs(z)<16.7)continue;
      cluster(T,x,-.06,z,range(.32,1.22));
      if(i%4===0)rock(T,x+s*2.63,-.27,z,range(.71,2.74),pick([0xff9858,0xd66f45,0xffb16c]));
      if(i%7===0)cactus(T,x+s*1.36,z,range(1.8,4.37));
    }
    for(let i=-3;i<4;i++){
      const x=s*11.58,z=i*11;
      n.box(x,.53,z,.11,1.05,.125,0xe9bd8c);
      n.box(x,.83,z,.123,.31,.142,0x582e38);
      n.front(x,.85,z+.08,.12,.11,'flat',0xffb94a);
    }
  }
  if(v===1||v===6)viaduct(T);
  if(v===3||v===7)billboard(T,v===3?18:-18,4.52,0,10,v===3?8:6);
  for(let j=0;j<2;j++) {
    const z=-20+40*j,x=14.2;
    n.box(x,5.07,z,.218,10.2,.248,0x653538);
    n.box(x,9.41,z,3.81,.24,.23,0x69373a);
    for(const dx of [-1.6,-.8,.8,1.6]){
      n.box(x+dx,9.68,z,.11,.32,.14,0x35435a);
      for(let k=-4;k<4;k++){
        const h=t=>8.47+1.33*t*t/16;
        const a=z+5*k;
        n.quad([x+dx,h(k),a],[x+dx,h(k+1),a+5],[x+dx,h(k+1)+.044,a+5],[x+dx,h(k)+.044,a],'flat',0x563644);
      }
    }
  }
}

// Polar Summit
function fir(T,x,y,z,h,near=true){
  const b=near?T.near:T.far,w=h*T.range(.42,.61);
  b.front(x,y+h*.49,z,w,h,'fir',0xccdeff,.52,.99);
  b.side(x,y+h*.49,z,w*.92,h*.99,'fir',0xc9ebff,.46,.91);
  if(near){
    b.quad([x-w*.4,y,z-w*.32],[x+w*.4,y,z+w*.32],[x+w*.4,y+h,z+w*.32],[x-w*.4,y+h,z-w*.32],'fir',0xe0edff,.53,.94,true);
    b.deck(x,.196,z,w*.75,w*.62,'spot',0x456591,.47);
  }
}
function summit(T,x,z,r,h) {
  const {far:b,range}=T,n=16;
  const dx=range(-.22,.2)*r,profile=Array.from({length:n},()=>range(.68,1.21));
  const rows=[[-.12,1.09],[.21,.84],[.48,.51],[.66,.41],[.78,.24],[.94,.083],[1,0]];
  const pts=rows.map(([y,k],i)=>profile.map((v,j)=>{
    const a=j*tau/n,t=v*k*range(.89,1.12);
    const alt=i===rows.length-1?1:y+range(-.052,.052);
    return [x+r*t*cos(a)+dx*y,h*alt,z+.73*r*t*sin(a)];
  }));
  for(let j=0;j<n;j++) for(let m=0;m<pts.length-1;m++){
    const l=(j+1)%n,k=.63+.21*cos(j*tau/n-.39),r=range(.82,1.06);
    const color=m<2?0x6e88bf:m===2?0x879ed4:0xc7edff;
    const a=pts[m][j],d=pts[m+1][j],c=pts[m+1][l],p=pts[m][l];
    b.quad(a,p,d,d,'flat',color,k*r*.66,k*r*.89);
    b.quad(p,c,d,d,'flat',m===2||m===3?0xd1e8ff:color,k*r*.75,k*r);
  }
}
function cabin(T,x,z){
  const {near:b,glow:g}=T,frame=0x593041;
  b.box(x,2.22,z,9.6,4.57,11.83,frame);
  for(const s of sides){
    b.front(x,2.32,z+s*5.93,9.59,4.52,'timber',0xc5afff,.59,1);
    b.side(x+s*4.82,2.32,z,11.82,4.56,'timber',0xd7c9ff,.61,.91);
    b.quad([x-4.8,4.51,z+s*5.91],[x+4.8,4.51,z+s*5.91],[x,8.01,z+s*5.91],[x,8.01,z+s*5.91],
      'timber',0xebb6ce,.67,1);
    b.quad([x+s*5.91,4.06,z-6.66],[x+s*5.91,4.06,z+6.66],[x,8.35,z+6.66],[x,8.35,z-6.66],'soil',0xa1c3ff,.71,.96);
    b.box(x+s*5.85,3.93,z,.27,.37,13.32,0xa8c7f6);
    beam(b,[x+s*5.91,3.9,z+6.67],[x,8.19,z+6.67],.42,0xb0d2fa);
    beam(b,[x+s*5.91,3.61,z+6.71],[x,7.9,z+6.71],.095,0xffbd69);
    b.front(x+s*2.85,2.56,z+5.99,2.01,2.14,'pineWindow',0xffcb94);
    g.front(x+s*2.85,2.56,z+6.04,6.73,6.79,'spot',0xff9954,.58);
    for(const d of [-3.91,0,3.91]){
      b.side(x+s*4.89,2.26,z+d,2.24,2.47,'pineWindow',0xffdbb6);
      g.side(x+s*4.97,2.26,z+d,6.4,6.42,'spot',0xff9b58,.61);
    }
    g.deck(x+s*5.92,.19,z,6.17,12.3,'spot',0xffa359,.41);
  }
  b.front(x,1.79,z+5.97,1.77,3.65,'flat',0x301f3c);
  b.front(x,5.71,z+5.99,1.86,1.59,'pineWindow',0xffd496);
  b.box(x+2,7.39,z-2,.91,3.56,1.19,0x653b49);
  b.box(x+2,9.22,z-2,1.14,.27,1.42,0xadc9e7);
  b.box(x,4.25,z+6.78,4.72,1.44,.21,frame);
  b.front(x,4.25,z+6.91,4.69,1.27,'sign11');
}
function grotto(T){
  const {far:b,near:n,glow:g,range}=T;
  const rings=[],half=10;
  for(let k=0;k<=9;k++) {
    const z=-23+5*k;
    const ring=[];
    for(let j=0;j<=half;j++){
      const a=Math.PI*j/half, r=range(.95,1.08);
      ring.push([15.95*r*cos(a),17.39*r*sin(a)-.5,z]);
    }
    rings.push(ring);
    if(k%2===1)for(const side of sides){
      n.box(side*12.1,.92,z,.28,1.81,.28,0x24558a);
      n.box(side*12.1,1.94,z,.33,.98,.33,0x56f7ff);
      g.front(side*12.1,1.94,z+.19,5.97,5.8,'spot',0x64eeff,.93);
    }
  }
  for(let k=0;k<rings.length;k++)for(let j=0;j<half;j++){
    const a=rings[k][j],d=rings[k][j+1];
    if(k<rings.length-1){
      b.quad(a,rings[k+1][j],rings[k+1][j+1],d,'ice',0x79eaff,range(.26,.56),range(.34,.82));
      const h=range(.48,2.79);
      if(a[1]>8)rod(n,a,[a[0],a[1]-h,a[2]],h*.16,.012,0x92e7ff,4);
    }
    if(k===0||k===9){
      const outer=p=>[p[0]*1.92,p[1]*(1.63+.18*cos(p[0])),p[2]];
      b.quad(a,d,outer(d),outer(a),'ice',0x92ecff,.65,.8);
      b.quad(a,d,[d[0]*1.06,d[1]*1.057,d[2]+.1],[a[0]*1.06,a[1]*1.057,a[2]+.1],'flat',0x99f5ff,.76,.98);
    }
  }
  billboard(T,-17,4,33,8.6,13);
}
function snowTile(T) {
  const {v,far:b,near:n,rand,range,pick}=T;
  const tunnel=v===2||v===7,cabinSide=v===0?-1:v===3?1:v===5?-1:0;
  for(const s of sides){
    band(b,s*10.97,.03,s*12.73,.21,0xb8d8ff,'soil',.54,.95);
    band(b,s*12.73,.21,s*32,.12,0xc7d9ff,'soil',.86,.68,8);
    band(b,s*32,.12,s*68,5,0xb2cfff,'soil',.68,.49,10);
    band(b,s*68,5,s*215,14,0xbad9ff,'soil',.57,.43,20);
    summit(T,s*range(76,116),0,range(48,68),range(49,105));
    summit(T,s*range(43,65),range(-19,19),range(18,28),range(16,45));
    for(let j=0;j<23;j++)fir(T,s*range(28,51),.13,range(-40,40),range(8,21),false);
    for(let j=0;j<17;j++){
      const z=j*4.7-38+range(-.98,.98),x=s*range(14.78,25.19);
      if(cabinSide===s&&Math.abs(z)<13)continue;
      if(tunnel&&Math.abs(z)<23)continue;
      fir(T,x,.16,z,range(5.41,15));
      if(j%3===0)rock(T,s*13.74,-.02,z,range(.62,2.21),0xb9d6fa);
    }
    if(cabinSide===s)cabin(T,s*21,0);
    for(let k=0;k<10;k++){
      const z=k*8-36;
      n.box(s*11.72,.91,z,.112,1.68,.11,0xc04352);
      n.box(s*11.72,1.35,z,.124,.35,.12,0xfff7e1);
      n.box(s*11.72,1.68,z,.133,.12,.136,0xffae49);
      if(!tunnel){
        const x=s*13.36;
        n.box(x,.78,z,.16,1.16,.18,0x432948);
        n.box(x,1.09,z,.187,.18,8,0x623c59);
        n.box(x,1.21,z,.198,.08,8,0xa4ccec);
      }
    }
    if(!tunnel)for(const z of [-18,18])lamp(T,s*12.51,z,5.67);
  }
  if(tunnel)grotto(T);
  if(v===0||v===4||v===6)billboard(T,v===0?17:-17,4.19,24,9.26,v===0?10:v===4?12:14);
}
