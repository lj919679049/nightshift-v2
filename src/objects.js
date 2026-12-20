import * as THREE from '../lib/three.module.js';

// Traffic shares three batches per body style. Shadows are pooled with track props.
// Paint is an instance tint, glass, wheels, lamps and chrome retain their own colours.
function vehicle(root, van, capacity) {
  const solids = [], colour = [], glow = [];
  const body = van ? 1.74 : 1.44;
  const nose = van ? -1.04 : -.82;
  const tail = van ? 1.85 : 1.21;
  const span = van ? 2.32 : 2.18;
  // Build a continuous body from transverse sections [z, half width, belt line, crown].
  const shell = [
    [-span,.74,.72,.8],[-span+.16,.87,.78,.88],[-1.4,.935,.85,.94],
    [nose,.932,.9,.97],[.4,.925,.93,.98],[1.39,.94,.96,1.016],
    [span-.18,.91,.923,.98],[span,.81,.85,.941]
  ];
  const point = (x,y,z) => [x,y,z];
  function triangle(out, c, a,b,d) {out.push([a,c],[b,c],[d,c]);}
  function quad(out,c,a,b,d,e) {triangle(out,c,a,b,d); triangle(out,c,a,d,e);}
  function box(out, c, x, y, z, w, h, l) {
    const a = x-w/2, b = x+w/2, u = y-h/2, v = y+h/2, q = z-l/2, r = z+l/2;
    quad(out,c,[a,u,q],[b,u,q],[b,v,q],[a,v,q]);
    quad(out,c,[a,u,r],[a,v,r],[b,v,r],[b,u,r]);
    quad(out,c,[a,u,q],[a,v,q],[a,v,r],[a,u,r]);
    quad(out,c,[b,u,q],[b,u,r],[b,v,r],[b,v,q]);
    quad(out,c,[a,v,q],[b,v,q],[b,v,r],[a,v,r]);
    quad(out,c,[a,u,q],[a,u,r],[b,u,r],[b,u,q]);
  }
  function loft(out, c, rows) {
    for (let i=0; i<rows.length-1; i++) {
      const row = rows[i], next = rows[i+1];
      for (let k=0; k<row.length-1; k++) quad(out,c,row[k],row[k+1],next[k+1],next[k]);
    }
  }
  const sides = shell.map(([z,w,h,t]) => [
    [-w+.06,.22,z], [-w,.37,z], [-w,.57,z], [-w+.022,h,z],[-w+.132,t,z],
    [0,t+.024,z], [w-.132,t,z],[w-.022,h,z],[w,.57,z],[w,.37,z],[w-.06,.22,z]
  ]);
  loft(colour,0xffffff,sides);
  for (const end of [sides[0],sides.at(-1)]) {
    for(let i=0;i<end.length-1;i++) triangle(colour,0xffffff, [0,.5,end[0][2]],end[i],end[i+1]);
  }
  const roofZ1 = nose+.64, roofZ2 = tail - (van ? .17 : .52);
  const roof = [
    [nose-.07,.86,.88], [nose+.2,.8,1.12], [roofZ1,.725,body-.052],
    [roofZ1+.14,.701,body], [roofZ2-.12,.696,body], [roofZ2,.72,body-.05], [tail+.13,.83,.936]
  ].map(([z,w,h])=>[[-.874,.87,z],[-w,h-.046,z],[-w+.09,h,z],[w-.09,h,z],[w,h-.046,z],[.874,.87,z]]);
  loft(solids,0x172c42,roof);
  loft(colour,0xffffff,roof.slice(2,6).map(r=>r.slice(1,5).map(([x,y,z])=>[x,y+.008,z])));
  box(solids,0x121922,0,.26,0,1.79,.18,2*span-.03);
  box(solids,0x151e29,0,.526,-span-.012,1.22,.35,.035);
  box(solids,0x090f13,0,.347,-span-.025,1.55,.155,.03);
  box(solids,0x10151a,0,.316,span+.002,1.45,.146,.036);
  box(glow,0xbad9db,0,.59,span+.02,.44,.135,.032);
  box(glow,0xfec05a,0,.456,-span-.035,.42,.13,.029);
  box(glow,0x13161a,0,.598,span+.039,.31,.048,.008);
  for (let i=0;i<4;i++) box(solids,0x536477,0,.56+i*.04,-span-.033,.72,.009,.027);
  for(const dir of [-1,1]) {
    const line = (y1,z1,w1,y2,z2,w2,thick,c,target) =>
      quad(target,c,[dir*w1,y1,z1],[dir*w2,y2,z2],[dir*w2,y2,z2+thick],[dir*w1,y1,z1+thick]);
    line(.88,nose-.085,.888,body-.05,roofZ1-.043,.742,.084,0xffffff,colour);
    line(.89,tail-.145,.879,body-.045,roofZ2-.095,.73,.18,0xffffff,colour);
    line(.9,.23,.887,body-.035,.23,.727,.106,0x121720,solids);
    box(solids,0x8294a3,dir*.897,.914,(tail+nose)/2,.022,.022,tail-nose-.17);
    box(solids,0x222b33,dir*.932,.298,0,.022,.096,2.08);
    for(const z of [.12,1.012]) box(solids,0x89979c,dir*.92,.793,z,.033,.042,.19);
    box(solids,0x101921,dir*.939,.98,nose+.19,.259,.12,.139);
    box(colour,0xffffff,dir*.942,1.037,nose+.15,.225,.053,.104);
    box(glow,0xf91826,dir*.545,.757,span+.02,.44,.137,.038);
    box(glow,0xff5042,dir*.625,.758,span+.044,.233,.043,.012);
    box(glow,0xd5f4ff,dir*.568,.718,-span-.03,.403,.109,.05);
    box(glow,0xff9234,dir*.765,.663,-span-.025,.058,.095,.055);
    box(solids,0x67788b,dir*.566,.278,span+.043,.174,.076,.119);
    for(const z of [-1.394,1.455]) {
      const edge = (x,r,i) => point(dir*x,.344+r*Math.sin(i*Math.PI/7),z+r*Math.cos(i*Math.PI/7));
      for (let i=0;i<14;i++) {
        quad(solids,0x0a0e14,edge(.77,.345,i),edge(.962,.345,i),edge(.962,.345,i+1),edge(.77,.345,i+1));
        quad(solids,0x10131a,edge(.962,.345,i),edge(.962,.22,i),edge(.962,.22,i+1),edge(.962,.345,i+1));
        triangle(solids,0x3d4553,edge(.962,.22,i),edge(.962,.22,i+1),edge(.962,0,0));
        if (i%2===0) triangle(solids,0xa1acb9,edge(.963,.208,i),edge(.963,.208,i+1),edge(.963,0,0));
      }
    }
  }
  function mesh(data, basic, roughness=.32) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(data.flatMap(v=>v[0]),3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(data.flatMap(v=>new THREE.Color(v[1]).toArray()),3));
    geom.computeVertexNormals();
    const opts = {vertexColors:true,side:THREE.DoubleSide};
    const mat = basic ? new THREE.MeshBasicMaterial(opts) :
      new THREE.MeshStandardMaterial({...opts, roughness, metalness:.57, envMapIntensity:1.3});
    const obj = new THREE.InstancedMesh(geom, mat, capacity);
    obj.frustumCulled = false; obj.visible = false;
    obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(obj);
    return obj;
  }
  const paint = mesh(colour,false,.195), details = mesh(solids,false,.31), lights = mesh(glow,true);
  const parts = [paint,details,lights];
  const matrix = new THREE.Matrix4();
  let count = 0;
  return {
    add(x,z,yaw,color) {
      matrix.makeRotationY(yaw);
      matrix.setPosition(x,0,z);
      for (const part of parts) part.setMatrixAt(count,matrix);
      paint.setColorAt(count++,color);
    },
    commit() {
      for (const part of parts) {
        part.visible = count > 0; part.count = count;
        part.instanceMatrix.needsUpdate = true;
      }
      if (paint.instanceColor) paint.instanceColor.needsUpdate = true;
      count = 0;
    }
  };
}

const tau=Math.PI*2;
const signs=[-1,1];
const paint=[0x25b3b4,0xe6e9f1,0x9e2852,0x4267a4].map(c=>new THREE.Color(c));

// One vertex-colour batch for each repeated structure. Geometry is authored in
// metres, facing the incoming car (+Z). Lit accents are baked into the colours.
function shell(build) {
  const vertices=[],colors=[];
  const cube=new THREE.BoxGeometry();
  const actor=new THREE.Object3D(),point=new THREE.Vector3();
  function emit(g,color,x,y,z,w,h,d,angle=0) {
    actor.position.set(x,y,z);
    actor.scale.set(w,h,d);
    actor.rotation.z=angle;
    actor.updateMatrix();
    const tint=new THREE.Color(color),p=g.attributes.position;
    for(let i=0;i<(g.index?.count||p.count);i++) {
      const idx=g.index?g.index.getX(i):i;
      point.fromBufferAttribute(p,idx).applyMatrix4(actor.matrix);
      vertices.push(point.x,point.y,point.z);
      const shade=g===cube ? .76+.24*g.attributes.normal.getZ(idx)+.16*g.attributes.normal.getY(idx) : 1;
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
  }
  build((...p)=>emit(cube,...p),emit);
  cube.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return g;
}

function barricade() {
  return shell(box=>{
    const red=0xe83938, base=0x263045, trim=0xe1e1d5;
    box(base,0,.73,0,3.39,.89,.21);
    box(red,0,.73,.096,3.32,.8,.061);
    box(trim,0,1.106,.143,3.3,.041,.031);
    box(trim,0,.356,.143,3.3,.041,.031);
    for(const dir of signs) for (const x of [.737,1.161]) {
      for(const up of signs) box(0xfffaf0,dir*x,.731+up*.144,.145,.186,.432,.043,dir*up*.691);
    }
    box(0x201c2a,0,.121,0,3.32,.17,.67);
    for (const d of signs) {
      box(base,d*1.36,.147,0,.49,.275,1.21);
      box(0x595463,d*1.36,.145,.615,.37,.133,.027);
      box(red,d*1.36,.723,-.142,.187,1.13,.216);
      box(base,d*1.36,1.223,-.045,.31,.136,.343);
      box(0xff8c11,d*1.36,1.391,-.04,.215,.218,.198);
      box(0xffeb88,d*1.36,1.417,.059,.19,.094,.036);
      box(0x464351,d*1.55,.73,.19,.161,.824,.098);
      for(const y of [.45,1]) box(0xafbed0,d*1.55,y,.252,.052,.055,.027);
    }
    box(0xdde6f6,0,.772,.21,.866,.866,.092,Math.PI/4);
    box(0xbc1e22,0,.772,.263,.81,.81,.042,Math.PI/4);
    for (const d of signs) box(0xfff8da,0,.77,.298,.122,.682,.046,d*Math.PI/4);
  });
}

function gantry(finish) {
  return shell(box=>{
    const accent=finish?0xffbe42:0x47f3dd,iron=0x32364c,navy=0x0a1425;
    box(navy,0,6,0,21.95,1.32,.83);
    for(const h of [5.34,6.68]) box(accent,0,h,0,21.95,.086,.926);
    box(iron,0,6,.061,9.1,2.06,.974);
    box(navy,0,6,.168,8.9,1.913,.881);
    for(const d of signs) {
      const post=d*10.65;
      box(iron,post,3.16,0,.50,6.38,1.56);
      box(navy,post,.46,0,.7,.92,1.93);
      box(accent,post,3.14,.812,.248,4.44,.115);
      for(const z of signs) box(accent,post,.5,z*.987,.544,.101,.062);
      for(let i=0;i<5;i++) {
        const x=d*(5.33+i*1.18);
        if(finish) {
          for(let j=0;j<3;j++) for(let k=0;k<3;k++) if((i+j+k)%2===0)
            box(0xf3f8ff,x+(k-1)*.391,6+(j-1)*.391,.459,.39,.39,.075);
        } else for(const t of signs) box(accent,x,6+t*.223,.455,.686,.213,.082,t*d*.703);
      }
      for(let i=0;i<4;i++) box(0xf1f6ff,post,1.36+i*.98,.906,.493,.224,.097,d*.528);
    }
    if(finish) {
      for(let i=-20;i<20;i++) for(let k=-1;k<=1;k++) {
        box((k+i)%2?0xeaf0ff:0x21222d,i*.52+.26,.034,k*.52,.523,.016,.52);
      }
    } else box(accent,0,.036,0,21,.019,.245);
  });
}

function token() {
  // Bevelled, reeded edge and raised inner ring on both faces.
  return shell((box,emit)=>{
    function band(r,depth,z,color) {
      const g=new THREE.CylinderGeometry(r,r,depth,36).rotateX(Math.PI/2);
      emit(g,color,0,0,z,1,1,1);
      g.dispose();
    }
    band(.633,.142,0,0xea8212);
    for (let n=0;n<32;n++) {
      const a=n*tau/32;
      box(n%2 ? 0xffdc52:0xffac14,.634*Math.sin(a),.634*Math.cos(a),0,.041,.014,.115,-a);
    }
    for(const d of signs) {
      band(.627,.03,d*.081,0xffe575);
      band(.591,.023,d*.102,0xffab18);
      band(.539,.018,d*.12,0xaf5400);
      band(.492,.019,d*.131,0xffb617);
      // Bevel and gleam of the embossed five-point star.
      const star = new THREE.Shape();
      for(let i=0;i<10;i++) {
        const r=i%2?.205:.412,x=r*Math.sin(i*tau/10),y=r*Math.cos(i*tau/10);
        if(i)star.lineTo(x,y);else star.moveTo(x,y);
      }
      star.closePath();
      const raised=new THREE.ExtrudeGeometry(star,{depth:.025,bevelSize:.013,bevelThickness:.014,bevelSegments:1});
      emit(raised,0xd17609,0,-.024,.158*d,1.06,1.06,d);
      emit(raised,0xfff599,0,.018,.196*d,1,1,d);
      raised.dispose();
    }
  });
}

function placard(i) {
  const c=document.createElement('canvas');
  c.width=1024;c.height=224;
  const ctx=c.getContext('2d');
  const end=i===3,accent=end?'#ffbf35':'#63ffdc';
  ctx.fillStyle='#091120';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=accent;ctx.fillRect(0,0,1024,10);ctx.fillRect(0,214,1024,10);
  ctx.translate(512,116);ctx.transform(1,0,-.19,1,0,0);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='1000 107px Arial, sans-serif';
  ctx.fillStyle='#f3fcff';ctx.fillText(end?'FINISH':'CHECKPOINT',0,1,end?580:642);
  for(const side of signs) {
    ctx.fillStyle=accent;ctx.fillRect(420*side-63,-82,126,165);
    ctx.fillStyle='#0e182b';ctx.font='1000 142px Arial, sans-serif';
    ctx.fillText(String(i+1),420*side,8);
  }
  const texture=new THREE.CanvasTexture(c); texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function flare(star=false) {
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of [[0,1],[.14,.66],[.4,.203],[.8,.041],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  if(star) {
    ctx.fillStyle='white';ctx.beginPath();
    ctx.moveTo(64,0);ctx.lineTo(71,56);ctx.lineTo(128,64);ctx.lineTo(71,72);
    ctx.lineTo(64,128);ctx.lineTo(57,72);ctx.lineTo(0,64);ctx.lineTo(57,56);ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function createObjects(stage) {
  const root=new THREE.Group();
  const batches=[], sedan=vehicle(root,false,10), wagon=vehicle(root,true,10);
  const matrix=new THREE.Matrix4(), scale=new THREE.Vector3(), tint=new THREE.Color();
  function batch(geometry,capacity,params={}) {
    const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:!!geometry.attributes.color,...params});
    material.forceSinglePass=true;
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.frustumCulled=false;mesh.visible=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);
    let count=0;
    batches.push(()=>{
      mesh.visible=count>0;
      mesh.count=count;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      count=0;
    });
    return (x,y,z,yaw=0,w=1,h=1,d=1,color=null,strength=1)=>{
      if(count>=capacity)return;
      matrix.makeRotationY(yaw).scale(scale.set(w,h,d)).setPosition(x,y,z);
      mesh.setMatrixAt(count,matrix);
      if(color!==null)mesh.setColorAt(count,tint.set(color).multiplyScalar(strength));
      count++;
    };
  }
  const props=batch(barricade(),16), gates=[batch(gantry(false),3),batch(gantry(true),1)];
  const labels=Array.from({length:4},(_,i)=>batch(new THREE.PlaneGeometry(8.76,1.87),1,{map:placard(i)}));
  const coin=batch(token(),32);
  const soft=flare();
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,map:soft};
  const glow=batch(new THREE.PlaneGeometry(),128,add);
  const glint=batch(new THREE.PlaneGeometry(),128,{...add,map:flare(true)});
  const patch=batch(new THREE.PlaneGeometry().rotateX(-Math.PI/2),96,add);
  const shadow=batch(new THREE.PlaneGeometry().rotateX(-Math.PI/2),36,
    {map:soft,transparent:true,depthWrite:false,color:0x030617,opacity:.96});
  const bursts=[];
  let group=null,live=new Set();

  function update(state,time) {
    if(group!==state.items) {
      group=state.items;
      live.clear();bursts.length=0;
    }
    for(const item of group) {
      const gap=item.s-state.s;
      if (!item.active) {
        if(live.delete(item)&&item.kind==='coin'&&Math.abs(gap)<12) {
          bursts.push({start:time,u:item.u});
        }
        continue;
      }
      if(gap< -17 || gap>(item.kind==='gate'?285:204))continue;
      const x=stage.center(item.s)+item.u,z=-item.s;
      const yaw=-Math.atan(stage.slope(item.s));
      const fade=Math.min(1,Math.max(0,(186-gap)/73));
      if (item.kind==='coin') {
        live.add(item);
        const phase=time*3.24+item.s*.042;
        const h=1.29+.12*Math.sin(phase*1.1);
        coin(x,h,z,yaw+phase*.8);
        glow(x,h,z+.04,yaw,2.87,2.87,1,0xffaf1e,.86*fade);
        patch(x,.058,z,yaw,2.74,1,3.3,0xff9700,.47*fade);
        const flash=Math.max(0,Math.sin(phase*2.17))**4;
        if(flash>.01)glint(x+.25,h+.38,z+.21,yaw,.64,1.04,1,0xfff6b1,flash*2.7*fade);
      } else if (item.kind==='traffic') {
        (item.variant%2?wagon:sedan).add(x,z,yaw,paint[item.variant]);
        shadow(x,.042,z,yaw,4.4,1,7.42);
        for(const side of signs) {
          const sin=Math.sin(yaw),cos=Math.cos(yaw);
          const tx=x+cos*side*.59+sin*2.39, tz=z-sin*side*.59+cos*2.39;
          glow(tx,.753,tz,yaw,1.62,.77,1,0xff182a,fade*.72);
          patch(tx,.052,tz,yaw,1.34,1,3.74,0xff1430,fade*.52);
        }
      } else if (item.kind==='barrier') {
        props(x,0,z,yaw);
        shadow(x,.042,z,yaw,6.1,1,2.93);
        const pulse=.52+.52*Math.sin(time*8+item.variant);
        for(const d of signs) {
          const ledX=x+d*1.36*Math.cos(yaw),ledZ=z-d*1.36*Math.sin(yaw);
          glow(ledX,1.4,ledZ+.079,yaw,1.6,1.6,1,0xff7a0c,(.8+pulse)*fade);
          patch(ledX,.054,ledZ,yaw,1.57,1,2.42,0xf82612,.24*fade);
        }
      } else if (item.kind==='gate') {
        // Track edges are x = centre(s) ± 11, so gate feet share the same z.
        const end=item.variant===3;
        gates[+end](x,0,z);
        labels[item.variant](x,6,z+.624);
        for(const d of signs) {
          const col=end?0xffaa22:0x34fcd8;
          glow(x+d*10.65,3.2,z+.916,0,2.2,9,1,col,.45*fade);
          patch(x+d*10,.054,z,0,4.88,1,4,col,.67*fade);
        }
      }
    }
    for(let i=bursts.length-1;i>=0;i--) {
      const b=bursts[i], f=(time-b.start)/.42;
      if(f<0||f>=1){bursts.splice(i,1); continue;}
      const cx=stage.center(state.s)+b.u;
      for(let k=0;k<9;k++) {
        const angle=tau*k/9+.7*f;
        const x=cx+Math.cos(angle)*(.42+f*1.72);
        const y=1.23+f*1.5+Math.sin(angle)*(.17+f*.9);
        const size=.44-.29*f;
        glint(x,y,state.z-1.32+f*2.31,state.yaw,size,size*1.6,1,k%2?0xffda47:0xfffa9f,2.47*(1-f));
      }
    }
    sedan.commit();wagon.commit();
    for(const commit of batches)commit();
  }

  function dispose() {
    const maps=new Set();
    for (const m of root.children) {
      m.dispose();m.geometry.dispose();m.material.dispose();
      if(m.material.map)maps.add(m.material.map);
    }
    maps.forEach(map=>map.dispose());
    bursts.length=0;live.clear();group=null;
    root.removeFromParent();root.clear();
  }
  return {root,update,dispose};
}
