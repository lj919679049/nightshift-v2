import * as THREE from '../lib/three.module.js';

// All stations are measured from the car centre. Front is negative Z.
// Body stations [z, half beam, centreline height, flare height].
const bodyProfiles = [
  [[-2.3,.84,.544,.61],[-2.21,.921,.58,.67],[-1.99,.981,.647,.748],[-1.6,1.015,.739,.845],[-1.37,1.02,.77,.856],[-1,1.001,.794,.834],[-.59,.957,.808,.786],[.28,.946,.826,.824],[.67,.976,.837,.853],[1.04,1.014,.844,.889],[1.45,1.043,.846,.92],[1.83,1.04,.836,.904],[2.13,1.008,.821,.87],[2.3,.946,.827,.847]],
  [[-2.3,.862,.676,.713],[-2.12,.957,.736,.784],[-1.73,.984,.803,.84],[-1.38,.999,.826,.87],[-.87,.97,.852,.851],[-.47,.951,.853,.842],[.37,.947,.868,.866],[.99,.98,.901,.903],[1.45,1.014,.927,.959],[1.92,1.001,.949,.943],[2.3,.938,.95,.94]],
  [[-2.3,.91,.803,.815],[-2.19,.976,.825,.854],[-1.81,1.008,.859,.903],[-1.39,1.02,.874,.913],[-.99,.983,.891,.897],[-.54,.968,.917,.886],[.31,.966,.93,.912],[.85,1,.95,.97],[1.39,1.041,.97,1.008],[1.94,1.027,.96,.996],[2.23,1.008,.95,.974],[2.3,.96,.94,.962]],
  // PIXEL, TORQUE, APEX and ZENITH respectively.
  [[-2.3,.829,.838,.837],[-2.2,.947,.888,.892],[-1.94,.982,.908,.954],[-1.41,.995,.949,.982],[-1.05,.967,.981,.978],[-.48,.959,.994,.994],[.59,.96,1.007,1.014],[1.37,1.002,1.021,1.043],[1.94,.982,1.032,1.035],[2.2,.947,1.027,1.018],[2.3,.856,1.018,1.01]],
  [[-2.3,.884,.886,.911],[-2.19,.973,.935,.956],[-1.87,.997,.983,.998],[-1.49,1.036,1.012,1.058],[-1.18,1.011,1.021,1.037],[-.8,.965,1.023,1.012],[.43,.973,1.035,1.018],[.924,1.002,1.052,1.044],[1.443,1.048,1.068,1.084],[1.933,1.016,1.061,1.044],[2.21,.971,1.049,1.029],[2.3,.925,1.035,1.015]],
  [[-2.3,.728,.412,.551],[-2.21,.848,.465,.614],[-1.92,.968,.529,.761],[-1.481,1.017,.622,.865],[-1.19,1.012,.663,.852],[-.811,.948,.719,.784],[-.426,.887,.687,.742],[.23,.872,.651,.727],[.612,.908,.673,.766],[1.16,1.016,.744,.868],[1.484,1.04,.752,.903],[1.902,1.01,.729,.852],[2.169,.956,.719,.817],[2.3,.866,.725,.765]],
  [[-2.3,.819,.459,.581],[-2.139,.961,.549,.692],[-1.812,1.013,.625,.808],[-1.41,1.04,.682,.885],[-1.123,1.007,.735,.869],[-.79,.968,.772,.799],[-.138,.947,.788,.757],[.568,.979,.788,.799],[1.113,1.038,.806,.879],[1.426,1.061,.822,.923],[1.873,1.055,.829,.892],[2.126,1.013,.814,.851],[2.3,.945,.805,.799]],
];
// Canopy stations [z, belt half width, belt height, top half width, edge height, crown].
const tops = [
  [[-1.18,.788,.747,.744,.761,.773],[-1.04,.816,.761,.715,.826,.851],[-.66,.846,.773,.64,1.003,1.051],[-.28,.85,.79,.611,1.146,1.199],[-.04,.847,.804,.61,1.193,1.236],[.36,.833,.824,.606,1.19,1.237],[.6,.824,.846,.6,1.152,1.2],[1.02,.787,.853,.592,1.063,1.097],[1.52,.743,.86,.55,.943,.963],[1.96,.681,.82,.503,.846,.855]],
  [[-.99,.79,.81,.73,.827,.848],[-.87,.83,.83,.723,.893,.91],[-.43,.861,.841,.684,1.176,1.22],[-.14,.868,.845,.673,1.297,1.35],[.27,.87,.857,.676,1.337,1.377],[.6,.861,.874,.664,1.32,1.358],[.87,.836,.891,.634,1.25,1.297],[1.25,.798,.897,.618,1.083,1.12],[1.59,.775,.92,.618,.946,.962],[1.72,.736,.921,.57,.922,.928]],
  [[-.827,.814,.878,.736,.883,.892],[-.67,.844,.881,.732,.962,.99],[-.23,.863,.909,.712,1.221,1.264],[.009,.863,.921,.697,1.303,1.362],[.28,.85,.936,.703,1.326,1.386],[.636,.842,.937,.689,1.318,1.376],[.872,.848,.941,.662,1.256,1.303],[1.254,.833,.947,.601,1.081,1.116],[1.58,.735,.948,.573,.966,.976]],
  [[-1.212,.841,.93,.764,.934,.948],[-1.068,.871,.94,.748,1.066,1.108],[-.68,.874,.951,.731,1.393,1.462],[-.431,.872,.959,.736,1.483,1.555],[-.096,.875,.964,.742,1.515,1.579],[.65,.877,.981,.742,1.518,1.578],[1.439,.883,.996,.744,1.497,1.555],[1.735,.867,.993,.743,1.47,1.529],[1.899,.854,.992,.737,1.421,1.48],[2.096,.845,.995,.748,1.233,1.264],[2.272,.826,.989,.766,1.004,1.012]],
  [[-1.031,.84,.976,.777,.996,1.007],[-.893,.862,.971,.758,1.104,1.137],[-.42,.884,.985,.72,1.441,1.498],[-.191,.877,.988,.726,1.513,1.573],[.325,.877,.989,.737,1.527,1.582],[1.14,.876,1.008,.726,1.497,1.555],[1.479,.865,1.017,.688,1.446,1.496],[1.711,.858,1.017,.676,1.318,1.363],[2.079,.813,1.011,.656,1.029,1.048],[2.153,.762,1.012,.608,1.022,1.027]],
  [[-.883,.716,.665,.646,.703,.712],[-.664,.754,.678,.663,.789,.869],[-.362,.769,.669,.669,.941,1.043],[-.208,.772,.659,.653,.994,1.12],[.37,.769,.646,.636,.676,.69],[.833,.726,.663,.606,.723,.745]],
  [[-1.31,.764,.654,.727,.682,.69],[-1.151,.814,.674,.697,.78,.82],[-.803,.883,.698,.655,.917,.981],[-.429,.894,.705,.612,1.051,1.127],[-.147,.885,.708,.591,1.113,1.195],[.268,.884,.715,.581,1.126,1.209],[.641,.878,.752,.579,1.096,1.169],[1.137,.838,.793,.559,1.012,1.053],[1.764,.745,.808,.494,.868,.887],[2.075,.659,.801,.46,.809,.816]]
];
const V=THREE.Vector3, pi=Math.PI, Tau=2*pi, sides=[-1,1];
const mix=(a,b,t)=>a+(b-a)*t;
const sat=x=>Math.max(0,Math.min(x,1));
function section(rows,z) {
  const j=rows.findIndex(row=>row[0]>=z);
  if(j<1) return rows[j===0?0:rows.length-1];
  const a=rows[j-2]||rows[j-1],b=rows[j-1],c=rows[j],d=rows[j+1]||c;
  const dz=c[0]-b[0],t=(z-b[0])/dz;
  return b.map((x,i)=>{
    const k=(c[i]-a[i])*dz/(c[0]-a[0]),h=(d[i]-x)*dz/(d[0]-b[0]);
    return mix(x,c[i],t*t*(3-2*t))+t*(1-t)*(k*(1-t)-h*t);
  });
}

// Bake local primitive transforms and batch by material, keeping wheel and
// exploded-view pivots live. UV-bearing plates stay separate.
function batch(group, bend) {
  const bins=new Map();
  for(const item of group.children.slice()) {
    if(!item.isMesh || item.material.map) continue;
    item.updateMatrix();
    const g=item.geometry; g.applyMatrix4(item.matrix);
    if(bend) {
      const p=g.attributes.position;
      let changed=false;
      for(let j=0;j<p.count;j++) {
        const z=p.getZ(j);
        if(Math.abs(z)<1.825)continue;
        p.setZ(j,bend(p.getX(j),p.getY(j),z));
        changed=true;
      }
      if(changed)g.computeVertexNormals();
    }
    if(!bins.has(item.material)) bins.set(item.material,{p:[],n:[],i:[]});
    const {p,n,i}=bins.get(item.material),offset=p.length/3;
    for(const f of g.attributes.position.array)p.push(f);
    for(const f of g.attributes.normal.array)n.push(f);
    if(g.index)for(const f of g.index.array)i.push(f+offset);
    else for(let j=0;j<g.attributes.position.count;j++)i.push(j+offset);
    group.remove(item);g.dispose();
  }
  for(const [m,{p,n,i}] of bins) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    geo.setIndex(i);
    const mesh=new THREE.Mesh(geo,m);
    mesh.castShadow=true;
    group.add(mesh);
  }
}

export function createCar({model=0,color='#ff6225',wheels=0,wing=0,kit=0}={}) {
  const root=new THREE.Group();
  const supercar=model===0, gt=model===1, muscle=model===2;
  const pixel=model===3,rally=model===4,apex=model===5,ev=model===6;
  const hatch=pixel||rally;
  const bodyX=pixel?.925:1,bodyZ=pixel?.852:apex?.936:1;
  const bodyY=pixel?.976:1,lift=rally?.122:0;
  const profile=bodyProfiles[model],canopy=tops[model];
  const shape=z=>section(profile,z),roof=z=>section(canopy,z);
  const front=-1.39,rear=1.4,axles=[front,rear],radius=.359;
  const opening=rally?.466:.406,rollingRadius=pixel?.318:rally?.413:apex?.343:radius;
  const groups=[],movable=[],rolling=[];
  function group(label,parent=root,offset=null) {
    const g=new THREE.Group();g.name=label;parent.add(g);groups.push(g);
    if(offset)movable.push([g,offset]);
    return g;
  }
  const shell=group('Monocoque'),top=group('Canopy',root,[0,.64,.04]);
  const aero=group('Aero',root,[0,.42,.58]),noise=group('Diffuser',root,[0,.05,.62]);
  const nose=group('Splitter',root,[0,.04,-.62]);
  const metal=(color,metalness=.29,roughness=.4)=>new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide});
  const lit=color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.47,roughness:.208,clearcoat:1,clearcoatRoughness:.123,side:THREE.DoubleSide});
  const glass=metal(0x091224,.72,.128),inlay=metal(0x090c14,.27,.34),rubber=metal(0x131419,.06,.69),
    black=metal(0x05060a,.02,.76),gun=metal(0x343844,.74,.33),silver=metal(0xbfc8ce,.85,.19),
    red=metal(0xe31417,.34,.27),brass=metal(0xd89f58,.73,.225),
    beam=lit(0xe9fcff),ice=lit(0x66d6ff),amber=lit(0xffa000),tail=lit(0xff1232),stop=lit(0xff5360);
  const smoked=lit(0x690314);
  const grille=metal(0x040609,.16,.51), fin=metal(0x111319,.41,.48), mirrorBlack=metal(0x050815,.56,.183);
  const basic=(g,m,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
    const o=new THREE.Mesh(geo,m);o.rotation.set(rx,ry,rz);o.position.set(x,y,z);g.add(o);return o;
  };
  const box=(g,m,x,y,z,w,h,l,...r)=>basic(g,m,new THREE.BoxGeometry(w,h,l),x,y,z,...r);
  const rod=(g,m,p1,p2,r,seg=8)=>{
    const a=new V(...p1),b=new V(...p2),v=b.clone().sub(a),c=a.lerp(b,.5);
    const part=basic(g,m,new THREE.CylinderGeometry(r,r,v.length(),seg),c.x,c.y,c.z);
    part.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());
  };
  const path=(g,m,pts,r=.006)=>{
    const curve=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)));
    basic(g,m,new THREE.TubeGeometry(curve,Math.max(6,Math.round(pts.length*1.35)),r,6,false));
  };
  function surface(g,m,nu,nv,callback,flip=false) {
    const p=[],i=[];
    for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++) {
      p.push(...callback(u/nu,v/nv,u,v));
      if(u===nu||v===nv)continue;
      const a=v*(nu+1)+u,b=a+nu+1;
      if(flip)i.push(a,a+1,b,a+1,b+1,b);else i.push(a,b,a+1,b,b+1,a+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(i);geo.computeVertexNormals();
    basic(g,m,geo);
  }
  function face(g,m,pts) {
    const p=pts.flat(),i=[];
    for(let j=2;j<pts.length;j++)i.push(0,j-1,j);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(i);geo.computeVertexNormals();basic(g,m,geo);
  }
  const series=(n,cb)=>Array.from({length:n+1},(_,i)=>cb(i/n,i));
  function deck(z,u,side=1,dy=0){
    const [,w,y,h]=shape(z);
    const shoulder=sat((u-.44)/.42),ledge=sat((u-.895)/.105);
    const blend=shoulder*shoulder*(3-2*shoulder);
    return [side*u*w,mix(y,h,blend)-.019*u*u+dy-.061*ledge*ledge,z];
  }
  function sidePoint(z,t,s,dx=0) {
    const [,w,,h]=shape(z),waist=Math.sin(t*pi),span=supercar?.099:.057;
    const arch=Math.min(...axles.map(az=>Math.abs(az-z)));
    const carve=span*sat((arch-.435)/.6);
    const shoulder=.061+.083*Math.sin((z+.89)/1.66*pi)**2;
    const sideSculpt=sat((arch-.512)/.34)*(
      .016*Math.exp(-(((t-shoulder)/.062)**2))+
      .019*Math.exp(-(((t-.81+.146*sat(z+.72))/.122)**2))
    );
    return [s*(w+.006*Math.sin(t*Tau)-.073*t*t-.026*t**9-waist*carve+sideSculpt-.014*Math.sin(sat((t-.15)/.57)*pi)**2+dx),mix(h-.08,.139,t),z];
  }
  function archT(z) {
    const d=Math.min(...axles.map(az=>Math.abs(z-az)));
    const center=pixel?.332:rally?.329:.359;
    const y=d<opening?center+(pixel?.863:1)*Math.sqrt(opening**2-d*d):mix(center-.001,.139,sat((d-opening)/.032));
    const h=shape(z)[3]-.08;
    return sat((h-y)/(h-.139));
  }
  const zRows=series(114,t=>mix(-2.3,2.3,t));
  for(const az of axles) {
    for(const s of sides)zRows.push(az+s*(opening+.032),az+s*(opening+.002));
    zRows.push(...series(34,t=>az+opening*Math.cos(t*pi)));
  }
  zRows.sort((a,b)=>a-b);
  for(const s of sides) {
    surface(shell,paint,32,94,(u,t)=>deck(mix(-2.3,2.3,t),u,s),s<0);
    surface(shell,paint,21,zRows.length-1,(u,t,j,k)=>sidePoint(zRows[k],u*archT(zRows[k]),s),s<0);
    surface(shell,black,1,zRows.length-1,(u,t,j,k)=>{
      const z=zRows[k],p=sidePoint(z,archT(z),s);p[0]*=1-.31*u;return p;
    },s<0);
    for(const az of axles) {
      const arch=zRows.filter(z=>Math.abs(z-az)<opening+.033);
      const edge=(u,t,j,k)=>sidePoint(arch[k],Math.max(0,archT(arch[k])-u*.052),s,.004+Math.sin(u*pi)*.012);
      surface(shell,hatch?inlay:paint,3,arch.length-1,edge,s>0);
      if(rally){
        const cladding=(u,t,j,k)=>{
          const z=arch[k];
          return sidePoint(z,Math.max(.003,archT(z)-u*(.116-.044*Math.sin(t*pi))),s,.007+.047*Math.sin(u*pi)**.34);
        };
        surface(shell,fin,5,arch.length-1,cladding,s>0);
        for(let j=0;j<7;j++){
          const z=az+.465*Math.cos((j+.35)*pi/6.7);
          const bolt=sidePoint(z,Math.max(.003,archT(z)-.047),s,.054);
          basic(shell,gun,new THREE.CylinderGeometry(.014,.014,.015,6),...bolt,0,0,pi/2);
        }
        box(shell,rubber,s*.9,.116,az+.489,.246,.29,.026,.119);
        box(shell,red,s*.9,.016,az+.487,.225,.032,.02,.119);
      }
      path(shell,inlay,arch.map(z=>sidePoint(z,archT(z),s,.001)),.008);
      surface(shell,black,1,36,(u,v)=>{
        const y=(pixel?.334:rally?.328:.359)+(pixel?.349:opening-.003)*Math.sin(v*pi),z=az+(opening-.002)*Math.cos(v*pi);
        return [s*.745,Math.max(.135,mix(.13,y,u)),z];
      });
      box(shell,black,.716*s,.251,az,.064,.211,.825);
      if(hatch)box(shell,black,.669*s,.484,az,.023,.676,opening*2);
    }
    const door=[[-.892,.018],[-.879,.099],[-.839,.208],[-.781,.393],[-.753,.592],[-.682,.745],[-.587,.811],[-.374,.842],[-.103,.852],[.163,.836],[.36,.804],[.491,.731],[.567,.623],[.612,.51],[.656,.364],[.704,.182],[.727,.077],[.73,.018]];
    path(shell,inlay,door.map(([z,t])=>sidePoint(z,t,s,.003)),.0052);
    path(shell,inlay,series(42,t=>sidePoint(mix(-.893,.733,t),.018,s,.003)),.0046);
    for(const d of sides){
      const z=d*2.023;
      path(shell,inlay,series(13,t=>sidePoint(z+d*.132*t*t,.206+.793*t,s,.004)),.0045);
      path(shell,inlay,series(13,t=>sidePoint(z+d*.264*t,.206-.049*t,s,.004)),.005);
      if(hatch){
        if(d===-1)path(shell,amber,series(6,t=>sidePoint(mix(-2.205,-2.11,t),.157,s,.009)),.011);
        else path(shell,red,series(6,t=>sidePoint(mix(2.09,2.22,t),.63,s,.012)),.012);
      }else if(d===-1){
        surface(shell,grille,4,14,(u,v)=>sidePoint(mix(-2.009+.09*v,-1.824-.088*v,u),.298+.405*v+.093*(1-u),s,.005));
        for(let j=0;j<3;j++){
          const f=.12+j*.236;
          path(shell,fin,series(5,t=>sidePoint(mix(-2.009+.09*f,-1.824-.088*f,t),.298+.405*f+.093*(1-t),s,.011)),.007);
        }
        path(shell,amber,series(8,t=>sidePoint(mix(-2.228,-2.089,t),.1+.017*t,s,.008)),.008);
      }else{
        path(shell,red,series(8,t=>sidePoint(mix(2.08,2.24,t),.711-.02*t,s,.006)),.011);
      }
    }
    const [hx,hy,hz]=sidePoint(.47,.158,s);
    box(shell,inlay,hx,hy,hz,.024,.038,.172,0,0,0);
    box(shell,gun,hx+s*.014,hy+.005,hz,.013,.018,.134);
    if(model>=3){
      if(pixel) {
        // Offset bonnet stripes and a checker finish along the rocker panels.
        if(s<0)for(const [a,b] of [[.146,.302],[.343,.383]]){
          surface(shell,mirrorBlack,7,24,(u,v)=>{
            const z=mix(-2.299,-1.134,v);
            return deck(z,mix(a,b,u)/shape(z)[1],s,.007);
          },s<0);
        }
        surface(shell,mirrorBlack,27,4,(u,v)=>sidePoint(mix(-.953,.955,u),mix(.618,.763,v),s,.006));
        path(shell,silver,series(24,t=>sidePoint(mix(-.951,.953,t),.641,s,.009)),.007);
        for(let j=0;j<10;j++){
          const f=.644+.056*(j%2);
          surface(shell,silver,2,2,(u,v)=>sidePoint(.328+(j+u)*.061,f+.056*v,s,.009));
        }
        path(shell,mirrorBlack,series(28,t=>sidePoint(mix(-.942,.939,t),.322,s,.01)),.022);
        path(shell,silver,series(28,t=>sidePoint(mix(-.942,.939,t),.325,s,.03)),.0048);
        box(shell,red,hx+s*.023,hy+.009,hz+.026,.006,.017,.042);
      }
      if(rally) {
        // A continuous set of diagonal graphics wraps down into the sills.
        for(const [start,width,m] of [[-.929,.583,grille],[-.268,.138,silver],[-.087,.052,red]]){
          surface(shell,m,12,16,(u,v)=>{
            const z=start+width*u+v*.782;
            return sidePoint(z,.863-.835*v,s,.009);
          },s>0);
        }
        path(shell,fin,series(24,t=>sidePoint(mix(-.926,.935,t),.803,s,.006)),.04);
        rod(shell,inlay,[s*.981,.133,-.926],[s*.981,.133,.907],.054,14);
        for(const z of [-.69,.69])rod(shell,gun,[s*.761,.161,z],[s*.989,.116,z],.043);
        for(let j=0;j<5;j++){
          const k=.632+.058*j;
          path(shell,fin,series(6,t=>sidePoint(mix(k,k-.105,t),.192+.304*t,s,.022)),.014);
        }
      }
      if(apex) {
        // Projecting side pod with a recessed radiator.
        surface(shell,inlay,19,12,(u,v)=>{
          const z=mix(.104+.237*v,.955-.034*v,u);
          return sidePoint(z,mix(.398-.28*u,.586+.216*u,v),s,.013+.033*u);
        });
        surface(shell,paint,13,18,(u,v)=>{
          const z=mix(.105,.956,v),a=Math.sin(pi*u);
          return sidePoint(z,mix(.396-.285*v,.38-.382*v,u),s,.009+.12*v*a);
        });
        path(shell,paint,series(14,t=>sidePoint(mix(.362,.936,t),.582+.221*t,s,.016+.042*t)),.029);
        for(let j=0;j<6;j++){
          const f=j/6;
          path(shell,gun,series(6,t=>sidePoint(mix(.794,.86,t),mix(.21+.519*f,.176+.56*f,t),s,.067)),.011);
        }
        for(const [a,b,m] of [[.014,.146,inlay],[.16,.177,silver]]){
          surface(shell,m,5,28,(u,v)=>{
            const z=mix(-2.299,-.822,v);
            return deck(z,mix(a,b,u)/shape(z)[1],s,.008);
          },s<0);
        }
      }
      if(ev) {
        // Curved carbon channels blend into the large rear haunches.
        const channel=(u,v,d=0)=>{
          const z=mix(-.822,.948,u);
          const low=.702+.053*Math.sin(u*pi)-.479*u**5;
          return sidePoint(z,mix(low-.062-.181*u**3,low+.16*(1-u)+.194*u**2,v),s,.008+d+.032*u);
        };
        surface(shell,mirrorBlack,33,8,(u,v)=>channel(u,v));
        path(shell,ice,series(32,t=>channel(t,.022,.005)),.009);
        path(shell,gun,series(30,t=>channel(t,.977,.009)),.017);
        for(let j=0;j<5;j++)path(shell,fin,series(12,t=>channel(.824+j*.021-t*.044,.12+t*.72,.011)),.011);
        path(shell,mirrorBlack,series(20,t=>deck(mix(-1.944,-1.154,t),.653-.056*Math.sin(t*pi),s,.007)),.019);
        surface(shell,grille,6,14,(u,v)=>deck(mix(1.196,1.928,v),.75+.086*u-.027*v,s,.007));
        for(let j=0;j<8;j++){
          const z=1.246+j*.086;
          path(shell,gun,series(6,t=>deck(z+.025*t,.719+.119*t,s,.015)),.009);
        }
      }

    }else if(supercar){
      surface(shell,black,8,9,(u,v)=>{
        const z=mix(mix(.205,.632,v),mix(.934,.858,v),u);
        return sidePoint(z,mix(.29-.17*u,.46+.34*u,v),s,.008);
      });
      surface(shell,paint,6,15,(u,v)=>{
        const z=mix(.282,.941,v),t=.304-.178*v+.015*u;
        return sidePoint(z,t+.029*u,s,.004+v*.034*Math.sin(u*pi));
      });
      path(shell,paint,[[.923,.134],[.944,.19],[.916,.52],[.842,.798]].map(([z,t])=>sidePoint(z,t,s,.017)),.019);
      for(let j=0;j<4;j++)path(shell,gun,series(4,v=>sidePoint(mix(.918-j*.062,.842-j*.046,v),mix(.169+j*.02,.704-j*.046,v),s,.008)),.007);
    }else{
      for(let j=0;j<3;j++)path(shell,gun,series(5,v=>sidePoint(mix(-.93,-.834,v)+j*.058,mix(.171,.43,v),s,.005)),.017);
    }
    // Rocker panels and carbon end plates.
    const skirt=group('Side sill',root,[.59*s,.01,0]);
    const lip=(apex?.91:.963)+kit*.039;
    const sill=(u,v,j)=>{
      const z=mix(-.959,.962,v),k=Math.abs(v*2-1)**4;
      return [[.85*s,.185+k*.052,z],[s*(lip-.047+k*.031),.181+k*.074,z],
        [s*(lip-.034+k*.032),.1,z],[.829*s,.108,z]][j];
    };
    surface(skirt,kit===0?paint:inlay,3,12,sill,s<0);
    for(const v of [0,1])face(skirt,inlay,[0,1,2,3].map(j=>sill(0,v,j)));
    path(skirt,inlay,series(18,t=>sill(0,t,2)),.011);
    if(kit) {
      box(skirt,gun,s*(lip-.07),.09,0,.147,.033,1.92);
      face(skirt,paint,[[s*lip,.105,.938],[s*lip,.27,.938],[s*lip,.101,kit===2?.279:.611]]);
    }
    // Hood shut lines.
    for(const k of [0,1]){
      path(shell,k?paint:inlay,series(22,t=>deck(mix(-2.286,canopy[0][0]+.228,t),mix(.456,.722,t)+.038*k,s,.004)),k?.009:.005);
    }
    if(!muscle&&!pixel&&!ev){
      surface(shell,inlay,5,11,(u,v)=>deck(mix(-1.895,-1.392,v),mix(.228+v*.067,.321+v*.192,u),s,.006));
      for(let j=0;j<5;j++){
        const v=j/5+.108;
        path(shell,gun,series(5,u=>deck(mix(-1.895,-1.392,v),mix(.228+v*.067,.321+v*.192,u),s,.013)),.008);
      }
    }
  }
  box(shell,black,0,.197,0,apex?1.264:1.57,.126,apex?4.34:4.45);
  if(muscle||rally){
    surface(shell,paint,14,8,(u,v)=>deck(-1.98+.978*v,(u-.5)*(.692+.19*v),1,.105*(1-v)*(1-(2*u-1)**8)));
    face(shell,black,series(15,u=>deck(-1.983,(u-.5)*.692,1,.1*(1-(2*u-1)**8))));
  }
  // Front and rear fascia surfaces follow the deck edges.
  for(const s of sides)for(const d of sides) {
    surface(shell,paint,28,13,(u,v)=>{
      const a=deck(2.3*d,u,s),b=sidePoint(2.3*d,v,s);
      return [u*b[0],mix(a[1],.139,v),2.3*d];
    },s===d);
  }
  // Bent glass and a single roof interrupted by a continuous shoulder rail.
  const z0=canopy[0][0],z1=canopy[canopy.length-1][0];
  const A=[-.154,-.094,.049,-.503,-.261,-.21,-.229][model], B=[.605,.732,.79,1.752,1.33,.261,.611][model];
  function crown(z,t,s=1,dy=0) {
    const [,,,width,h,centre]=roof(z);
    const u=Math.abs(t);
    return [t*width*s,mix(centre,h,.76*u*u+.24*u**7)+dy,z];
  }
  function windowPoint(z,t,s,dx=0) {
    const [,w,y,w1,h]=roof(z);
    const floor=deck(z,w/shape(z)[1])[1];
    return [s*(mix(w,w1,t)+.034*Math.sin(t*pi)*sat((h-y)*3)+dx),mix(Math.min(floor-.039,y),h,t),z];
  }
  function roofEdge(z,t) {
    return mix(z,z+(z===A?.128:z===B?-.107:z===z0?.052:-.065)*t*t,1);
  }
  const roofFinish=pixel?grille:ev?glass:supercar?inlay:paint;
  if(apex) {
    // Twin cockpit speedster. A half-height curved screen surrounds two
    // harness seats with independent roll hoops and tapered rear fairings.
    surface(top,glass,43,17,(u,v)=>{
      const f=2*u-1;
      return crown(mix(z0+.066*f*f,A-.17*f*f,v),f);
    });
    path(top,gun,series(40,t=>crown(A-.17*(2*t-1)**2,2*t-1)),.018);
    path(top,fin,series(28,t=>crown(z0+.066*(2*t-1)**2,2*t-1)),.028);
    const upholstery=metal(0x0d1016,.05,.91);
    box(top,upholstery,0,.699,-.092,1.466,.063,1.296);
    box(top,fin,0,.793,-.449,1.351,.128,.228);
    box(top,black,0,.775,.112,.198,.107,.699);
    for(const s of sides){
      surface(top,glass,8,12,(u,v)=>windowPoint(mix(z0+.065,A-.17,v),u,s),s>0);
      path(top,inlay,series(17,t=>crown(mix(z0+.053,A-.17,t),1,s)),.023);
      path(top,gun,[crown(A-.17,1,s),[s*.754,.779,-.168],[s*.756,.701,.072]],.022);
      surface(top,upholstery,8,8,(u,v)=>[s*mix(.63,.798,u),mix(.746,.675,u),mix(-.61,.651,v)]);
      path(top,paint,series(18,t=>[s*.79,.683+.015*Math.cos(t*Tau),mix(-.647,.729,t)]),.024);
      const x=.353*s;
      box(top,upholstery,x,.749,.003,.466,.048,.518);
      for(const t of sides)box(top,grille,x+.215*t,.792,.044,.054,.108,.442);
      for(let j=0;j<4;j++)box(top,fin,x,.778,-.137+j*.072,.271,.008,.018);
      const seat=basic(top,upholstery,new THREE.SphereGeometry(1,20,13),x,.827,.282,-.211);
      seat.scale.set(.259,.259,.109);
      const pad=basic(top,fin,new THREE.SphereGeometry(1,16,11),x,.819,.189,-.211);
      pad.scale.set(.161,.207,.055);
      const head=basic(top,inlay,new THREE.SphereGeometry(1,16,12),x,1.008,.343,-.206);
      head.scale.set(.132,.136,.073);
      for(const d of sides){
        path(top,red,[[x+.097*d,.781,.129],[x+.106*d,.911,.151],[x+.095*d,1.012,.248],[x+.087*d,1.026,.348]],.024);
      }
      path(top,gun,[[x-.215,.699,.432],[x-.188,1.003,.469],[x-.134,1.126,.499],[x,1.188,.496],[x+.134,1.126,.499],[x+.188,1.003,.469],[x+.215,.699,.432]],.036);
      const fairing=(u,v)=>{
        const f=2*u-1,z=.516+v*1.366,w=.326-.238*v;
        const dx=x+f*w,y=deck(z,Math.abs(dx)/shape(z)[1])[1];
        return [dx,y-.024+.407*Math.cos(f*pi*.5)**.58*(1-v)**1.27,z];
      };
      surface(shell,paint,20,15,fairing);
      face(shell,inlay,series(16,t=>fairing(t,0)));
      path(shell,black,series(17,t=>fairing(t,0)),.012);
      path(shell,gun,series(15,t=>fairing(.5,t)),.007);
    }
    rod(top,gun,[-.361,.837,-.42],[-.361,.873,-.248],.021);
    basic(top,inlay,new THREE.TorusGeometry(.126,.021,7,32),-.361,.873,-.248,-.3);
    box(top,gun,-.361,.87,-.251,.231,.036,.024);
    box(top,red,-.361,.872,-.225,.038,.038,.022);
    for(let j=0;j<8;j++){
      const z=.689+.114*j;
      box(shell,inlay,0,shape(z)[2]+.011,z,.182+.039*j,.021,.052,.092);
    }

  } else for(const [start,end,m] of [[z0,A,glass],[A,B,roofFinish],[B,z1,glass]]){
    surface(top,m,36,21,(u,v)=>{
      const f=2*u-1,z=mix(roofEdge(start,f),roofEdge(end,f),v);
      return crown(z,f);
    });
    if(start!==A)for(const id of [start,end]){
      path(top,inlay,series(32,t=>crown(roofEdge(id,2*t-1),2*t-1,1,.002)),.013);
    }
  }
  for(const s of sides) {
    const windowStart=z0+.185,windowEnd=supercar?1.093:pixel?1.833:rally?1.556:ev?1.343:1.214;
    const frontSlope=hatch?.382:.212,rearSlope=hatch?.204:.48;
    function sideGlass(u,v) {
      const z=mix(windowStart+frontSlope*v,windowEnd-rearSlope*v,u);
      if(hatch)return windowPoint(z,mix(.125+.018*u**6,.956-.018*u**6,v),s,.011);
      const inset=.093+.13*Math.max(0,1-u*7)**2+.332*u**9;
      return windowPoint(z,mix(inset,1-.056-.27*u**9,v),s,.0085);
    }
    if(!apex){
    surface(top,pixel||ev?mirrorBlack:paint,11,64,(u,t)=>windowPoint(mix(z0,z1,t),u,s),s>0);
    surface(top,glass,38,9,(u,v)=>sideGlass(u,v),s<0);
    for(const v of [0,1]){
      path(top,inlay,series(33,t=>sideGlass(t,v)),v===0?.018:.012);
      path(top,inlay,series(9,t=>sideGlass(v,t)),.012);
    }
    // B pillars and shadow gutters.
    const bPillar=(u,v)=>sideGlass(((pixel?.633:rally?.499:.54)-windowStart+u*(hatch?.119:supercar?.039:.068)-frontSlope*v)/(windowEnd-windowStart-(frontSlope+rearSlope)*v),v);
    surface(top,inlay,4,8,(u,v)=>{
      const p=bPillar(u,v);p[0]+=s*.005;return p;
    });
    path(top,pixel?mirrorBlack:paint,series(42,t=>crown(mix(z0+.031,z1-.041,t),.999,s)),.026);
    path(top,inlay,series(40,t=>crown(mix(z0+.051,z1-.08,t),.953,s,.003)),.008);
    surface(top,pixel?mirrorBlack:paint,6,17,(u,v)=>{
      const z=mix(roofEdge(B,1),z1,v),t=mix(.958-(supercar?.356:.132)*v,1,u);
      return crown(z,t,s,.006+Math.sin(u*pi)*.009);
    },s<0);
    }
    // Aero mirrors with LED repeaters.
    const mz=windowStart+.226,my=windowPoint(mz,.26,s)[1]+.049;
    rod(top,inlay,windowPoint(mz,.153,s),[1.006*s,my,mz+.069],.023);
    const cap=basic(top,mirrorBlack,new THREE.SphereGeometry(1,18,12),1.041*s,my+.025,mz+.057,0,-s*.22);
    cap.scale.set(.13,.049,.07);
    const casing=basic(top,grille,new THREE.SphereGeometry(1,18,12),1.041*s,my+.008,mz+.063,0,-s*.22);
    casing.scale.set(.133,.047,.074);
    const mirror=basic(top,glass,new THREE.SphereGeometry(1,16,8),1.041*s,my+.013,mz+.096,0,-s*.22);
    mirror.scale.set(.115,.039,.045);
    path(top,ice,[[1.155*s,my+.016,mz+.056],[1.117*s,my+.016,mz+.011],[1.04*s,my+.016,mz-.008]],.004);
  }
  if(hatch){
    // Hatchback liftgate, heated rear window, upright wiper and roof trim.
    for(let j=0;j<6;j++){
      const z=mix(B+.095,z1-.073,j/5);
      path(top,gun,series(18,t=>crown(z,(t*2-1)*.845,1,.006)),.002);
    }
    const glassBase=z1-.064;
    path(top,fin,[crown(glassBase,.009,1,.022),crown(glassBase-.106,.243,1,.026),crown(glassBase-.147,.519,1,.034)],.015);
    path(top,inlay,series(14,t=>crown(glassBase-.141,.076+.661*t,1,.039)),.014);
    for(const s of sides){
      path(top,silver,series(28,t=>windowPoint(mix(z0+.193,z1-.113,t),.113,s,.012)),.009);
      path(top,pixel?mirrorBlack:inlay,series(13,t=>crown(mix(B,z1,t),.935,s,.016)),.025);
      if(rally){
        // Tubular roof rack, tie-downs and four rally spots on a light bar.
        for(const z of [-.131,.664,1.153])box(top,inlay,s*.608,1.551,z,.11,.12,.124);
        rod(top,gun,[s*.612,1.639,-.349],[s*.612,1.639,1.255],.031);
        rod(top,inlay,[s*.612,1.639,-.349],[s*.612,1.542,-.358],.024);
        rod(top,inlay,[s*.612,1.639,1.255],[s*.612,1.51,1.195],.024);
        for(const x of [.191,.494]){
          basic(top,inlay,new THREE.CylinderGeometry(.111,.123,.121,24),x*s,1.692,-.289,pi/2);
          basic(top,silver,new THREE.CylinderGeometry(.091,.087,.015,24),x*s,1.692,-.359,pi/2);
          basic(top,amber,new THREE.TorusGeometry(.081,.009,6,24),x*s,1.692,-.373);
          box(top,beam,x*s,1.692,-.373,.127,.026,.009);
        }
      }
    }
    if(pixel){
      // An offset pair of stripes continues across the piano-black roof.
      for(const [a,b] of [[.146,.302],[.343,.383]]){
        surface(top,paint,7,26,(u,t)=>{
          const x=mix(a,b,u);
          return crown(mix(roofEdge(A,x/.739)+.013,roofEdge(B,x/.739)-.013,t),x/.739,-1,.008);
        },true);
      }
      basic(top,inlay,new THREE.SphereGeometry(.052,12,8),0,1.537,1.46);
      rod(top,inlay,[0,1.565,1.471],[0,1.779,1.622],.009);
    }else{
      for(const z of [-.289,.023,.36,.702,1.14])box(top,fin,0,1.627,z,1.23,.041,.073);
      box(top,inlay,0,1.677,.668,1.084,.091,.642);
      for(let j=0;j<7;j++)box(top,gun,(j-3)*.138,1.735,.668,.063,.029,.61);
      for(const z of [.507,.822])box(top,red,0,1.758,z,1.105,.021,.036);
    }

  }else if(supercar){
    for(let j=0;j<6;j++){
      const z=1.102+j*.124;
      surface(top,inlay,18,2,(u,v)=>crown(z+.069*v,(u*2-1)*.764,1,.012+.026*v));
      path(top,gun,series(18,t=>crown(z+.069,(t*2-1)*.764,1,.039)),.005);
    }
  }else if(!apex&&!ev){
    for(let j=0;j<7;j++)path(top,gun,series(18,t=>crown(.91+j*.068,(t*2-1)*.89,1,.004)),.0015);
  }
  if(!apex)path(top,stop,series(14,t=>crown(B+.02,(2*t-1)*.414,1,.011)),.012);
  // Sculpt the splitter and diffuser around the quarter panels.
  function airfoil(g,d,width,depth,y,t,m,lip){
    const blade=(u,v,j)=>{
      const x=(v*2-1),q=Math.abs(x),angle=q**6;
      const z=d*(depth-.14*angle);
      return [[x*width*.988,y+.049*angle,z-.297*d],
        [x*width,y+.024*angle,z],
        [x*width,y+t+.024*angle,z],
        [x*width*.971,y+t+.049*angle,z-.293*d]][j];
    };
    surface(g,m,3,34,blade,d===-1);
    for(const k of [0,1])face(g,m,[0,1,2,3].map(i=>blade(i/3,k,i)));
    if(lip)path(g,lip,series(30,u=>blade(2/3,u,2)),.008);
  }
  airfoil(nose,-1,.976+.024*kit,2.369+.064*kit,.089-.011*kit,.059,inlay,kit?paint:gun);
  airfoil(noise,1,.987+.02*kit,2.365+.028*kit,.106,.05,inlay,kit?paint:gun);
  // Apertures sit a few millimetres forward of the painted end panels.
  function flat(g,m,coords,z,s=1) {
    // Tessellate the inserts so they also follow the curved bumper skin.
    const points=coords.map(([x,y])=>new THREE.Vector2(s*x,y));
    const tri=THREE.ShapeUtils.triangulateShape(points,[]);
    for(const [i,j,k] of tri){
      const [a,b,c]=[points[i],points[j],points[k]];
      surface(g,m,7,4,(u,v)=>[mix(mix(a.x,b.x,u),c.x,v),mix(mix(a.y,b.y,u),c.y,v),z]);
    }
  }
  const rearHeight=shape(2.3)[2],frontHeight=shape(-2.3)[2];
  const H=frontHeight,R=rearHeight;
  if(model>=3) {
    // Rounded inset plates follow the bumper taper, as do the light tubes
    // and recessed reflectors. Each face uses the same coordinates in metres.
    function outline(x,y,z,w,h,r) {
      const pts=[];
      for(const dir of [0,1,2,3]){
        const dx=(dir===0||dir===3?1:-1)*(w*.5-r);
        const dy=(dir<2?1:-1)*(h*.5-r);
        for(let j=0;j<=5;j++){
          const a=pi*.5*(dir+j/5);
          pts.push([x+dx+r*Math.cos(a),y+dy+r*Math.sin(a),z]);
        }
      }
      return pts;
    }
    function panel(g,m,x,y,z,w,h,r) {
      const pts=outline(x,y,z,w,h,r);
      surface(g,m,6,pts.length,(u,v,j,k)=>{
        const a=pts[k%pts.length];
        return [mix(x,a[0],u),mix(y,a[1],u),z];
      });
    }
    function led(g,m,x,y,z,w,h,r,thick) {
      const a=outline(x,y,z,w,h,r);
      path(g,m,[...a,a[0]],thick);
    }
    function pipe(x,y,r,d=2.392){
      basic(noise,black,new THREE.CylinderGeometry(r,r,.093,28),x,y,d-.048,pi/2);
      basic(noise,silver,new THREE.TorusGeometry(r,.009,6,28),x,y,d);
      basic(noise,gun,new THREE.TorusGeometry(r*.744,.006,6,24),x,y,d-.001);
    }
    if(pixel){
      // PIXEL has a dark, two-level grille and square daytime running lights.
      panel(shell,mirrorBlack,0,.644,-2.318,1.58,.258,.096);
      panel(shell,grille,0,.637,-2.336,.87,.195,.055);
      for(let j=0;j<4;j++)box(shell,gun,0,.566+j*.042,-2.344,.819,.012,.011);
      box(shell,red,.301,.697,-2.357,.125,.022,.013);
      box(shell,silver,.366,.697,-2.357,.044,.022,.013);
      panel(nose,fin,0,.422,-2.321,1.572,.094,.044);
      path(nose,silver,series(24,t=>[t*1.533-.766,.431,-2.356]),.013);
      flat(nose,grille,[[-.498,.192],[-.443,.354],[.443,.354],[.498,.192]],-2.328);
      for(let j=0;j<4;j++)box(nose,inlay,0,.212+j*.039,-2.344,.911-.041*j,.017,.023);
      for(const s of sides) {
        const x=.606*s,y=.641;
        panel(shell,inlay,x,y,-2.341,.318,.237,.072);
        led(shell,silver,x,y,-2.352,.292,.214,.069,.011);
        led(shell,beam,x,y,-2.362,.256,.183,.05,.0125);
        for(const dx of [-.057,.057]){
          for(const dy of [-.03,.03]){
            const mat=dx*s>0&&dy<0?amber:beam;
            box(shell,mat,x+dx,y+dy,-2.365,.078,.039,.015);
          }
        }
        panel(nose,grille,s*.62,.276,-2.343,.202,.158,.063);
        basic(nose,amber,new THREE.TorusGeometry(.052,.012,6,21),s*.62,.274,-2.367);
        basic(nose,glass,new THREE.CylinderGeometry(.039,.039,.014,22),s*.62,.274,-2.368,pi/2);
        path(shell,inlay,[[.542*s,1.01,2.314],[.511*s,.847,2.314],[.49*s,.549,2.314],[.426*s,.491,2.314],[.018*s,.491,2.314]],.006);
        panel(shell,mirrorBlack,s*.671,.784,2.325,.292,.353,.068);
        led(shell,tail,s*.671,.784,2.343,.237,.293,.04,.014);
        for(const row of [-1,0,1])for(const col of [-1,0,1]){
          const m=row===-1?(col===0?beam:amber):row===0&&col===0?smoked:stop;
          box(shell,m,s*.67+col*.067,.784+row*.082,2.357,.046,.057,.015);
        }
        panel(noise,tail,s*.615,.254,2.358,.178,.032,.014);
      }
      panel(shell,inlay,0,.781,2.316,.357,.027,.01);
      panel(noise,fin,0,.388,2.334,1.514,.105,.048);
      path(noise,silver,series(21,t=>[t*1.469-.734,.404,2.356]),.014);
      flat(noise,inlay,[[-.692,.141],[-.591,.269],[.591,.269],[.692,.141]],2.335);
      pipe(.4,.201,.054);
      pipe(.253,.201,.054);
      for(let j=0;j<6;j++)box(noise,gun,-.417+j*.087,.202,2.351,.024,.087,.016,0,0,-.337);
    }else if(rally){
      // TORQUE has a brush bar, skid plates, tow shackles and six spotlights.
      flat(shell,grille,[[-.535,.783],[.535,.783],[.426,.429],[-.426,.429]],-2.326);
      for(let j=0;j<9;j++)box(shell,gun,(j-4)*.097,.598,-2.344,.031,.309,.027);
      for(const s of sides) {
        panel(shell,fin,.648*s,.693,-2.337,.367,.206,.036);
        for(let j=0;j<2;j++){
          const x=(.56+j*.148)*s;
          basic(shell,beam,new THREE.TorusGeometry(.059,.012,6,24),x,.69,-2.365);
          basic(shell,glass,new THREE.CylinderGeometry(.046,.046,.014,22),x,.69,-2.351,pi/2);
          box(shell,ice,x,.69,-2.371,.074,.016,.011);
        }
        box(shell,amber,.654*s,.562,-2.342,.257,.034,.018);
        flat(nose,fin,[[.326,.177],[.726,.233],[.826,.442],[.45,.49]],-2.363,s);
        path(nose,gun,[[s*.729,.209,-2.354],[s*.794,.425,-2.371],[s*.57,.438,-2.412],[s*.37,.422,-2.458]],.039);
        path(nose,inlay,[[s*.32,.204,-2.416],[s*.389,.598,-2.453],[s*.337,.696,-2.458],[0,.696,-2.457]],.034);
        const x=.183*s;
        basic(nose,inlay,new THREE.CylinderGeometry(.119,.119,.107,32),x,.534,-2.419,pi/2);
        basic(nose,amber,new THREE.TorusGeometry(.091,.014,6,25),x,.534,-2.482);
        box(nose,beam,x,.535,-2.488,.136,.041,.02);
        basic(nose,red,new THREE.TorusGeometry(.056,.016,6,20),s*.52,.259,-2.406);
        panel(shell,grille,s*.663,.864,2.323,.444,.222,.041);
        for(let j=0;j<3;j++){
          const tx=s*(.534+j*.132);
          box(shell,smoked,tx,.869,2.343,.109,.177,.027);
          box(shell,tail,tx,.871,2.366,.077,.151,.018);
          box(shell,stop,tx,.901,2.384,.077,.032,.011);
        }
        box(shell,beam,.652*s,.693,2.333,.182,.031,.021);
        box(shell,amber,.786*s,.693,2.333,.063,.031,.021);
        path(shell,inlay,[[s*.416,1.01,2.313],[s*.416,.613,2.313],[s*.391,.523,2.313],[0,.513,2.313]],.006);
        flat(noise,fin,[[.258,.148],[.797,.234],[.868,.473],[.269,.411]],2.341,s);
        path(noise,gun,[[s*.373,.39,2.418],[s*.757,.422,2.373],[s*.828,.386,2.339]],.041);
        pipe(s*.593,.276,.072,2.431);
        basic(noise,red,new THREE.TorusGeometry(.056,.016,6,20),s*.314,.245,2.409);
      }
      for(const [g,d] of [[nose,-1],[noise,1]]) {
        const z=d*2.389;
        flat(g,gun,[[-.429,.421],[.429,.421],[.291,.138],[-.291,.138]],z);
        for(let j=-2;j<=2;j++)box(g,inlay,j*.107,.278,z+d*.007,.038,.167,.019);
      }
    }else if(apex){
      // APEX sports a low oval inlet and independent projector housings.
      panel(nose,inlay,0,.234,-2.329,.854,.178,.085);
      led(nose,gun,0,.234,-2.35,.832,.166,.078,.012);
      for(let j=0;j<10;j++)box(nose,fin,(j-4.5)*.071,.233,-2.349,.015,.132,.019);
      for(const s of sides){
        const lamp=(u,v,dy=.015)=>{
          const z=mix(-2.266,-1.684,v);
          return deck(z,mix(.611,.824,v)+.139*Math.sin(pi*v)**.52*(u*2-1),s,dy);
        };
        surface(shell,grille,14,22,(u,v)=>lamp(u,v));
        for(const t of [.084,.927])path(shell,beam,series(17,v=>lamp(t,.021+.96*v,.023)),.009);
        for(const v of [.299,.516,.726])path(shell,ice,series(9,t=>lamp(.206+t*.579,v,.024)),.019);
        flat(nose,grille,[[.385,.347],[.721,.397],[.661,.196],[.458,.169]],-2.329,s);
        for(let j=0;j<3;j++)path(nose,gun,[[s*(.47-.014*j),.2+.052*j,-2.347],[s*(.65+.014*j),.234+.053*j,-2.347]],.011);
        box(shell,beam,s*.555,.397,-2.341,.236,.023,.012,0,0,s*.163);
        panel(shell,grille,.56*s,.611,2.319,.513,.19,.093);
        for(let j=0;j<2;j++){
          const x=(.443+.233*j)*s;
          basic(shell,smoked,new THREE.CylinderGeometry(.089,.089,.032,26),x,.614,2.341,pi/2);
          basic(shell,tail,new THREE.TorusGeometry(.07,.015,8,26),x,.614,2.366);
          basic(shell,stop,new THREE.TorusGeometry(.044,.007,6,24),x,.614,2.368);
        }
        flat(noise,grille,[[.282,.299],[.681,.458],[.825,.442],[.75,.145],[0,.129],[0,.245]],2.321,s);
        pipe(.559*s,.292,.074,2.393);
        for(let j=0;j<3+kit;j++){
          box(noise,gun,s*(.07+.081*j),.159,2.331,.017,.163,.259,-.141);
        }
        box(noise,tail,s*.694,.302,2.342,.054,.021,.036);
      }
    }else{
      // ZENITH uses a closed front fairing, folded DRLs and a full-width
      // tail signature. There are no exhaust outlets on the electric chassis.
      panel(nose,grille,0,.208,-2.331,1.483,.114,.045);
      path(nose,ice,series(24,t=>[1.29*(t-.5),.164+.047*Math.sin(pi*t),-2.367]),.007);
      for(const s of sides) {
        surface(shell,mirrorBlack,19,8,(u,v)=>{
          const z=mix(-2.297,-1.848,v);
          return deck(z,mix(.401+.379*v,.927+.032*v,u),s,.01);
        });
        path(shell,beam,series(15,t=>deck(-2.261+.056*t,.426+.502*t,s,.022)),.015);
        path(shell,ice,series(15,t=>deck(-2.247+.364*t,.934+.021*t,s,.022)),.01);
        for(let j=0;j<5;j++){
          const z=-2.139+j*.049;
          path(shell,beam,series(6,t=>deck(z+.027*t,.697+.036*j+.071*t,s,.021)),.009);
        }
        flat(shell,mirrorBlack,[[.154,.281],[.718,.321],[.78,.496],[.538,.369]],-2.321,s);
        path(shell,ice,[[.16*s,.285,-2.33],[.572*s,.351,-2.34],[.772*s,.469,-2.342]],.01);
        flat(nose,fin,[[.447,.137],[.76,.131],[.771,.339],[.646,.317]],-2.351,s);
        for(let j=0;j<3;j++)path(nose,gun,[[s*(.53+.071*j),.144,-2.361],[s*(.648+.045*j),.264+.022*j,-2.371]],.012);
        flat(shell,mirrorBlack,[[0,.731],[.907,.756],[.824,.527],[.564,.564],[0,.569]],2.319,s);
        path(shell,tail,[[0,.643,2.342],[.546*s,.664,2.342],[.862*s,.714,2.342],[.77*s,.611,2.342],[.56*s,.59,2.342]],.013);
        path(shell,stop,[[0,.673,2.346],[.524*s,.695,2.346],[.86*s,.723,2.346]],.008);
        flat(noise,inlay,[[0,.143],[.833,.138],[.877,.443],[.678,.487],[.341,.291],[0,.291]],2.339,s);
        for(let j=0;j<7+kit;j++){
          const u=j/(6+kit);
          box(noise,fin,s*(.055+u*.725),.174+.052*u*u,2.326,.019,.126+.119*u*u,.129+.033*kit,-.271,0,-s*u*.329);
        }
        path(noise,ice,[[s*.108,.273,2.362],[s*.366,.269,2.367],[s*.655,.425,2.37],[s*.81,.439,2.367]],.007);
      }
    }
    if(kit===2)for(const s of sides)for(const y of [.187,.271]){
      face(nose,fin,[[.826*s,y,-2.303],[1.036*s,y,-2.381],[1.052*s,y+.118,-1.944],[.923*s,y+.123,-1.882]]);
      rod(nose,inlay,[1.036*s,y,-2.381],[1.052*s,y+.118,-1.944],.014);
    }

  }else{
  flat(nose,grille,[[-.489,.155],[.489,.155],[.355,H-.139],[.21,H-.123],[-.21,H-.123],[-.355,H-.139]],-2.316);
  for(let j=0;j<8;j++){
    const f=j/8;
    path(nose,fin,series(8,t=>[(t*2-1)*mix(.455,.326,f),mix(.174,H-.147,f),-2.322]),.006);
  }
  for(const s of sides){
    const vent=[[.497,.175],[.748,.174],[.8,H-.144],[.718,H-.128],[.419,H-.15]];
    flat(nose,grille,vent,-2.324,s);
    for(let j=1;j<=4;j++){
      const v=j/5;
      box(nose,fin,s*(.622-v*.02),mix(.181,H-.135,v),-2.332,.196+v*.048,.011,.017,.09);
    }
    path(nose,paint,[[s*.51,.143,-2.33],[s*.43,H-.26,-2.335],[s*.383,H-.146,-2.311]],.025);
    path(nose,paint,[[s*.725,.144,-2.324],[s*.745,H-.228,-2.319],[s*.798,H-.148,-2.311]],.024);
    path(nose,grille,[[s*.457,.158,-2.346],[s*.385,H-.237,-2.351],[s*.356,H-.147,-2.343]],.015);
    rod(nose,grille,[s*.747,.155,-2.328],[s*.796,H-.147,-2.331],.011);
    if(kit===2){
      for(const y of [.2,.298]){
        face(nose,gun,[[.875*s,y,-2.289],[1.033*s,y,-2.371],[1.063*s,y+.097,-1.937],[.953*s,y+.12,-1.88]]);
        rod(nose,inlay,[1.033*s,y,-2.371],[1.063*s,y+.097,-1.937],.013);
      }
    }
    if(!muscle){
      // Flush headlamp cover wraps from the nose over the wheel arch.
      const lightMap=(u,v,dy=.016)=>{
        const t=mix(.502+.358*v,.927+.019*v,u);
        return deck(mix(-2.3,-2.081+.416*u+.104*Math.sin(v*pi),v),t,s,dy);
      };
      surface(shell,grille,24,16,(u,v)=>lightMap(u,v),s<0);
      path(shell,ice,series(16,t=>lightMap(.918,.071+t*.888,.022)),.012);
      path(shell,beam,series(16,t=>lightMap(.864,.096+t*.79,.023)),.0065);
      path(shell,beam,series(13,t=>lightMap(.041+.862*t,.115+.084*t,.024)),.012);
      for(let j=0;j<3;j++){
        const v=.28+.153*j;
        path(shell,beam,series(9,t=>lightMap(.236+.487*t,v-.056*t,.021)),.012);
      }
      path(shell,amber,series(9,t=>lightMap(.985,.665+.225*t,.023)),.007);
      flat(shell,grille,[[.412,H+.008],[.798,H+.014],[.789,H-.072],[.646,H-.109],[.503,H-.071]],-2.313,s);
      path(shell,beam,[[s*.441,H-.012,-2.32],[s*.637,H-.059,-2.321],[s*.779,H-.031,-2.32]],.014);
    }else{
      flat(shell,grille,[[0,H-.023],[.818,H-.023],[.807,H-.181],[0,H-.207]],-2.322,s);
      for(let j=0;j<2;j++){
        basic(shell,beam,new THREE.TorusGeometry(.056,.009,6,32),(.556+.156*j)*s,H-.106,-2.344);
        basic(shell,glass,new THREE.CylinderGeometry(.046,.046,.018,24),(.556+.156*j)*s,H-.106,-2.34,pi*.5);
      }
      rod(shell,amber,[s*.457,H-.163,-2.344],[s*.778,H-.163,-2.344],.007);
    }
    // Tail panel, reverse lights and reflectors.
    flat(shell,inlay,[[0,R-.049],[.908,R-.061],[.87,R-.244],[.28,R-.222],[0,R-.187]],2.308,s);
    if(supercar){
      flat(shell,smoked,[[0,R-.065],[.909,R-.082],[.853,R-.216],[.352,R-.187],[0,R-.162]],2.319,s);
      path(shell,tail,[[0,R-.083,2.326],[.447*s,R-.082,2.326],[.854*s,R-.095,2.326],[.967*s,R-.095,2.313],[1.027*s,R-.067,2.046]],.024);
      path(shell,stop,[[0,R-.075,2.354],[.531*s,R-.075,2.354],[.863*s,R-.09,2.354]],.009);
      for(let j=0;j<5;j++){
        const x=.351+j*.103;
        rod(shell,tail,[x*s,R-.115,2.325],[(x+.055)*s,R-.166,2.325],.013);
        rod(shell,tail,[(x+.055)*s,R-.166,2.325],[(x+.103)*s,R-.109,2.325],.013);
      }
    }else if(gt){
      for(let j=0;j<2;j++){
        const x=(.52+j*.228)*s,y=R-.139;
        basic(shell,red,new THREE.CylinderGeometry(.107,.107,.037,36),x,y,2.327,pi/2);
        basic(shell,tail,new THREE.TorusGeometry(.079,.021,8,42),x,y,2.344);
        basic(shell,stop,new THREE.TorusGeometry(.058,.006,6,40),x,y,2.355);
        basic(shell,inlay,new THREE.CylinderGeometry(.041,.041,.018,24),x,y,2.35,pi/2);
      }
      box(shell,tail,.203*s,R-.131,2.321,.406,.026,.018);
    }else{
      for(let j=0;j<3;j++) {
        const x=s*(.455+.151*j);
        box(shell,red,x,R-.147,2.314,.113,.171,.028,0,0,-s*.24);
        box(shell,tail,x,R-.147,2.336,.076,.142,.024,0,0,-s*.24);
        box(shell,stop,x,R-.109,2.353,.076,.035,.021,0,0,-s*.24);
      }
    }
    box(shell,beam,s*.318,R-.267,2.314,.084,.021,.018);
    flat(noise,grille,[[0,.129],[.826,.123],[.878,R-.299],[.47,R-.363],[.292,.332],[0,.315]],2.318,s);
    for(let j=0;j<6;j++){
      const x=.558+.048*j;
      rod(noise,gun,[x*s,.316,2.317],[(x+.027)*s,R-.365,2.317],.009);
    }
    for(let j=0;j<2;j++){
      const x=(.558+.155*j)*s,y=.236;
      basic(noise,black,new THREE.CylinderGeometry(.069,.069,.081,32),x,y,2.34,pi/2);
      basic(noise,supercar?brass:silver,new THREE.TorusGeometry(.064,.01,8,32),x,y,2.387);
      basic(noise,gun,new THREE.TorusGeometry(.045,.005,6,24),x,y,2.383);
    }
    box(noise,tail,s*.366,.203,2.336,.113,.019,.02);
    for(let j=0;j<2+kit;j++){
      box(noise,gun,s*(.09+.119*j),.127,2.268,.019,.142,.287+kit*.033,-.16);
    }
  }
  }
  // Nose and tail emblems.
  for(const s of sides){
    rod(shell,silver,[s*.072,frontHeight-.047,-2.327],[0,frontHeight-.096,-2.327],.01);
    rod(shell,silver,[s*.068,R-.121,2.356],[0,R-.169,2.356],.01);
    rod(shell,silver,[s*.046,R-.118,2.356],[0,R-.148,2.356],.005);
  }
  const py=R-.351;
  box(shell,black,0,py,2.321,.462,.178,.027);
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=144;
    const c=canvas.getContext('2d');c.fillStyle='#e7e8da';c.fillRect(0,0,384,144);
    c.textAlign='center';c.fillStyle='#102234';c.font='bold 24px sans-serif';
    c.fillText('N I G H T   S H I F T',192,31);
    c.font='bold 98px monospace';c.fillText(['13-88','66-03','39-20','08-64','47-01','01-11','99-09'][model],192,122);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    basic(shell,new THREE.MeshBasicMaterial({map}),new THREE.PlaneGeometry(.439,.157),0,py,2.34);
  }
  if(wing!==2){
    const big=wing===1,base=pixel?1.438:rally?1.337:R;
    const y=base+(hatch?(big?.253:.101):(big?.414:.225)),span=big?1.091:hatch?.836:.921;
    const mount=pixel?1.872:rally?1.633:1.928;
    for(const s of sides){
      const x=(hatch?.681:.536)*s;
      face(aero,inlay,[[x,base-.021,mount],[x,base-.071,mount+.193],[x,y,2.281],[x,y,2.146]]);
      rod(aero,gun,[x,base-.031,mount+.045],[x,y,2.168],.021);
      if(big){
        box(aero,inlay,s*span,y+.026,2.173,.022,.179,.357,-.114);
        box(aero,paint,s*(span+.013),y+.064,2.173,.007,.026,.351,-.114);
      }
    }
    if(hatch&&!big){
      surface(aero,mirrorBlack,15,5,(u,v)=>[(u*2-1)*.701,mix(base-.044,y,v),mix(mount,2.133,v)]);
    }
    const foil=(u,v,j)=>{
      const x=2*v-1,q=Math.abs(x)**4,h=y+q*.045,z=2.193+q*.036;
      return [[x*span,h,z-.139],[x*span,h+.012,z-.092],[x*span,h+.039,z+.108],
        [x*span,h+.009,z+.115],[x*span,h-.019,z-.071],[x*span,h,z-.139]][j];
    };
    surface(aero,big?inlay:gun,5,36,foil);
    for(const v of [0,1])face(aero,inlay,[0,1,2,3,4].map(j=>foil(0,v,j)));
    path(aero,big?gun:paint,series(36,t=>foil(0,t,2)),.009);
  }
  // Build a single spinning wheel about the X axle. The caliper follows
  // steering and suspension, but remains fixed as the disc rotates.
  const wheelFinish=[gun,brass,silver][wheels];
  const wheel=group('Wheel'),hub=group('Hub');
  root.remove(wheel,hub);
  const disk=(g,m,r,x,h,n=44)=>basic(g,m,new THREE.CylinderGeometry(r,r,h,n),x,0,0,0,0,pi/2);
  const rim=(g,m,r,x,t,n=52)=>basic(g,m,new THREE.TorusGeometry(r,t,6,n),x,0,0,0,pi/2);
  const polar=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)];
  const keys=[[-.143,.275],[-.149,.303],[-.144,.333],[-.112,.354],[-.08,radius],
    [-.056,radius],[-.052,.352],[-.046,.352],[-.042,radius],[.038,radius],[.044,.351],[.052,.351],
    [.058,radius],[.094,.358],[.129,.346],[.145,.328],[.149,.303],[.144,.275],[-.143,.275]];
  surface(wheel,rubber,keys.length-1,52,(u,v,j)=>polar(...keys[j],v*Tau));
  rim(wheel,black,.313,.147,.003);
  rim(wheel,black,.287,.146,.003);
  rim(wheel,wheelFinish,.268,.143,.014);
  rim(wheel,wheels===1?brass:silver,.278,.148,.004);
  disk(wheel,inlay,.264,-.028,.146);
  disk(wheel,gun,.222,.065,.032);
  rim(wheel,silver,.211,.081,.0026);
  for(let j=0;j<36;j++){
    const angle=j*Tau/36;
    basic(wheel,black,new THREE.CircleGeometry(.006,5),...polar(.082,j%2?.195:.174,angle),0,pi/2);
  }
  box(hub,red,.096,.008,.189,.055,.183,.066);
  box(hub,red,.098,.003,.214,.047,.138,.034);
  box(hub,silver,.126,0,.196,.003,.081,.007);
  const count=[5,12,6][wheels];
  for(let j=0;j<count;j++){
    const a=j*Tau/count;
    for(const sign of (wheels===2?[1]:sides)){
      const halfWidth=[.013,.007,.034][wheels];
      const edge=(v,side,back=false)=>{
        const angle=a+sign*[.132,.073,0][wheels]*v-.14*v;
        const x=.119+.034*Math.sin(v*pi*.76)-(back?.027:0),r=.045+.227*v;
        const [,y,z]=polar(x,r,angle);
        const w=halfWidth*side*(wheels===2?1-.49*v:1.12-.18*v);
        return [x,y-w*Math.sin(angle),z+w*Math.cos(angle)];
      };
      surface(wheel,wheelFinish,3,5,(u,v,i)=>edge(v,i<2?-1:1,i===0||i===3));
      if(wheels===0)path(wheel,silver,series(5,v=>edge(v,sign)),.0028);
    }
  }
  disk(wheel,wheelFinish,.069,.125,.046,28);
  disk(wheel,black,.032,.154,.015,18);
  disk(wheel,brass,.018,.163,.005,8);
  for(let j=0;j<5;j++){
    basic(wheel,silver,new THREE.CylinderGeometry(.008,.008,.011,6),...polar(.149,.049,Tau*j/5),0,0,pi/2);
  }
  if(rally){
    for(let j=0;j<32;j++)for(const s of sides){
      const a=Tau*(j+.19*s)/32;
      box(wheel,rubber,...polar(s*.072,.357,a),.127,.016,.043,a,-.18*s,0);
    }
  }
  // Taper the corner sections of both fascias. Use the same deformation
  // on their lamps, aperture surrounds and fins to avoid floating trim.
  function bumper(x,y,z){
    const t=sat((Math.abs(z)-1.825)/.505),w=t*t*(3-2*t);
    const corner=Math.max(0,Math.abs(x)-.25),side=corner*corner;
    if(hatch)return z-Math.sign(z)*w*(side*.219+.054*Math.max(0,.36-y));
    if(z<0)return z+w*((supercar?.408:gt?.351:.273)*side+(y-.287)*.169);
    return z-w*(side*.212+Math.max(0,.49-y)*.109);
  }
  for(const g of groups)batch(g,[shell,nose,noise].includes(g)?bumper:null);
  // Keep the tyres circular when shortening a chassis or lifting a body.
  const sprung=new Set(root.children);
  for(const g of sprung){g.scale.set(bodyX,bodyY,bodyZ);g.position.y=lift;}
  for(const s of sides)for(const z of axles){
    const frontWheel=z===front;
    const wheelPivot=group(frontWheel?'Front wheel':'Rear wheel',root,[s*.835,.041,0]);
    const carrier=group('Steering',wheelPivot);
    carrier.position.set(s*(rally?.931:frontWheel?.862:.879)*bodyX,rollingRadius,z*bodyZ);
    const wheelCopy=wheel.clone(),hubCopy=hub.clone();
    carrier.scale.set(s*bodyX,rollingRadius/radius,rollingRadius/radius);
    carrier.add(wheelCopy,hubCopy);
    rolling.push({carrier,wheelCopy,frontWheel});
  }
  // Small additive halos share a texture, so the lamp shape remains
  // legible from a distance without a full-screen bloom pass.
  const rearGlare=[];
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [p,a] of [[0,1],[.12,.66],[.28,.28],[.5,.105],[.85,.015],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    const map=new THREE.CanvasTexture(c);
    const glow=(x,y,z,w,h,color,intensity)=>{
      const m=new THREE.SpriteMaterial({color,transparent:true,map,blending:THREE.AdditiveBlending,depthWrite:false,opacity:intensity});
      const o=new THREE.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);shell.add(o);
      return m;
    };
    for(const s of sides){
      const x=.63*s;
      rearGlare.push(glow(x,R-.118,bumper(x,R-.118,2.392),1.03,.58,0xff0723,.64));
      glow(x,H-(hatch?.176:.048),bumper(x,H,-2.376),.662,.373,0x80daff,.43);
      if(!muscle&&!hatch)glow(.733*s,H+.122,bumper(.733,H+.122,-2.225),.63,.31,0x8dceff,.34);
    }
  }
  const darkTail=tail.color.clone(),darkStop=stop.color.clone();
  function update(dt=0,speed=0,steer=0,braking=false) {
    for(const {carrier,wheelCopy,frontWheel} of rolling){
      if(frontWheel)carrier.rotation.y=-steer*.419;
      wheelCopy.rotation.x=(wheelCopy.rotation.x-dt*speed/rollingRadius)%Tau;
    }
    for(const m of rearGlare)m.opacity=braking?1:.64;
    tail.color.copy(darkTail).multiplyScalar(braking?2.6:1.06);
    stop.color.copy(darkStop).multiplyScalar(braking?3.2:1.06);
  }
  function explode(t){
    for(const [obj,offset] of movable) {
      obj.position.fromArray(offset).multiplyScalar(sat(t));
      if(sprung.has(obj))obj.position.y+=lift;
    }
  }
  return {root,update,explode};
}
