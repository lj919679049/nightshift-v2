import * as T from '../lib/three.module.js'

// A cylindrical sky painted once per stage. Noise repeats over the seam, so the
// horizon holds up in the rear-view mirror and during a full photo orbit.
export function makeSky(stage){
  const id=stage.id, w=2048,h=512
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h)
  const rand=(()=>{let k=417;return()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296)})()
  const grid=Float32Array.from({length:65536},rand)
  const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),sat=x=>Math.max(0,Math.min(x,1))
  function noise(x,y,f){
    const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
    const read=(dx,dy)=>grid[((a+dx)&(f-1))+(b+dy&255)*256]
    return mix(mix(read(0,0),read(1,0),u),mix(read(0,1),read(1,1),u),v)
  }
  const palettes=[
    [[58,61,91],[43,43,83],[19,18,48],[9,12,35]],
    [[255,185,119],[255,103,107],[154,76,155],[33,40,105]],
    [[255,187,111],[238,141,99],[144,124,164],[63,88,151]],
    [[123,147,195],[50,66,126],[20,28,88],[6,12,46]]
  ][id]
  for(let x=0;x<w;x++){
    const angle=(x/w-.5)*Math.PI*2,delta=angle-[-.35,-.21,.32,-.36][id]
    const ribbon=.295+.074*Math.sin(angle*5)+.042*Math.cos(angle*11)+.019*Math.cos(angle*20)
    const ray=.5+.35*noise(x*.12,5,256)+.11*Math.sin(angle*229)
    for(let y=0;y<h;y++){
      const t=1-y/h,a=t*1.25-.15,level=sat(a*1.18)*3,k=Math.min(Math.floor(level),2)
      const u=x/w,v=4+a*3.8
      const cloud=noise(u*16,v*2,16)*.4+noise(u*32,v*5,32)*.28+noise(u*64,v*11,64)*.17+noise(u*128,v*23,128)*.09+noise(u*256,v*40,256)*.06
      const brush=smooth(sat((cloud-.45)*4))*sat(a*10)
      const r=Math.hypot(delta,a-(id===1?.157:.205))
      const glow=id===1||id===2?Math.exp(-r*4.5)*.85:0
      const ice=id===3?Math.exp(-Math.abs(a-ribbon)*(a<ribbon?46:10))*ray:0
      for(let c=0;c<3;c++){
        let value=mix(palettes[k][c],palettes[k+1][c],level-k)
        value+=brush*(id===0?18:id===3?-11:18-100*a)
        value+=glow*[139,78,9][c]
        if(glow&&r<.051)value=mix(value,[255,249,193][c],sat((.051-r)*700))
        value+=ice*[16,189,126][c]+(rand()-.5)*3
        img.data[(y*w+x)*4+c]=value
      }
      img.data[(y*w+x)*4+3]=255
    }
  }
  ctx.putImageData(img,0,0)
  if(id===3||id===0)for(let j=0;j<(id===3?2100:220);j++){
    ctx.fillStyle='rgba(225,246,255,'+rand()*.88+')';ctx.beginPath();ctx.arc(rand()*w,rand()*414,rand()*.92+.24,0,6.29);ctx.fill()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping
  const mesh=new T.Mesh(new T.SphereGeometry(400,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:tex}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D sky;
      void main(){vec3 n=normalize(dir);vec2 st=vec2(.5+atan(n.x,-n.z)/6.283185,(asin(n.y)+.15)/1.25);
      gl_FragColor=texture2D(sky,st);
      #include <colorspace_fragment>
      }`
  }))
  mesh.frustumCulled=false;mesh.renderOrder=-500
  const floor=new T.Mesh(new T.PlaneGeometry(1700,stage.length+1700),new T.MeshBasicMaterial({color:[0x22263a,0x508696,0xab6541,0x6177a7][id]}))
  floor.rotation.x=-Math.PI/2;floor.position.set(0,-4,-stage.length/2)
  mesh.add(floor)
  return mesh
}

export function snow(){
  const a=new Float32Array(1300*3)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*48
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(a,3))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`uniform float time;varying float alpha;
    void main(){
      vec3 p=position+vec3(sin(position.y+time)*.63,-time*2.,0.);
      p=mod(p-cameraPosition+24.,48.)-24.;
      alpha=smoothstep(1.,6.,length(p))*(1.-smoothstep(14.,24.,length(p)))*.85;
      vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp(47./-mv.z,1.,6.);
    }`, fragmentShader:`varying float alpha;
    void main(){gl_FragColor=vec4(.84,.92,1.,alpha*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`})
  const mesh=new T.Points(g,mat);mesh.frustumCulled=false
  return {mesh,update(t){mesh.visible=true;mat.uniforms.time.value=t}}
}
