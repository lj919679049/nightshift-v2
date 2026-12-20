import * as T from '../lib/three.module.js'

// Decorative roadside modules use fixed positions outside the three racing lanes.
export function decor(stage,tiles){
  const transforms=[],colors=[],dummy=new T.Object3D()
  function box(s,u,y,w,h,d,color,tilt=0){
    dummy.position.set(stage.center(s)+u,y,-s)
    dummy.scale.set(w,h,d);dummy.rotation.set(0,0,tilt)
    dummy.updateMatrix()
    transforms.push(dummy.matrix.clone())
    colors.push(new T.Color(color))
  }
  for(const [key,kind] of Object.entries(tiles)){
    const m=(+key+.5)*stage.length/8
    for(const side of [-1,1]){
      if(kind===0){
        box(m,side*10.6,3,.39,6,.42,0x171328)
        box(m,side*10.56,3,.42,5.7,.47,0xff3e97)
        box(m,0,6.27,21.6,.65,.5,0x211838)
        box(m,0,6.25+side*.29,21.6,.079,.54,0xff83bf)
        for(let n=1;n<=8;n++)box(m,side*n*1.19,6.25,.48,.23,.54,0xa7faff,-side*.39)
      }else if(kind===1){
        for(let n=0;n<10;n++){
          const s=m+n*3-12
          box(s,side*10.65,1.08,.15,2.16,.14,0x113c58)
          box(s,side*10.58,1.5,.12,1.56,.2,0x4bf5ff)
        }
      }else{
        for(let n=-4;n<5;n++){
          const s=m+n*3
          box(s,side*10.38,.095,.72,.19,.76,0x11152b)
          for(let j=0;j<5;j++)box(s,side*10.38,.26+j*.16,.53-j*.095,.17,.53-j*.095,j===2?0xffefdd:0xff5a23)
        }
      }
    }
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),transforms.length)
  transforms.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colors[i])})
  return mesh
}
