import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

const tau=Math.PI*2
let seed=731
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
export function height(x,z){
  const d=Math.hypot(x,z)
  const drift=Math.sin(x*.73+Math.cos(z*1.23))*.22+Math.cos(z*.75-x*.25)*.18
  const ridges=.054*Math.sin(2.8*x+1.65*z)+.025*Math.sin(4.7*z+Math.sin(x*2))
  const bank=Math.exp(-Math.pow((d-3.3)/1.2,2))*(.12+.055*Math.sin(4*x+z))
  const a=Math.atan2(x,z)
  const dune1=Math.exp(-Math.pow((d-2.7-.37*Math.sin(a*6))/.51,2))*(.14+.103*Math.sin(4*a))
  const dune2=Math.exp(-Math.pow((d-5.4+.71*Math.cos(a*4))/.91,2))*(.37+.28*Math.cos(5*a))
  return T.MathUtils.smoothstep(d,1.8,4)*(drift+ridges)+(dune1+dune2+bank)*T.MathUtils.smoothstep(d,1.8,2.43)
}

function treeGeometry(){
  const vertices=[],colors=[]
  function face(a,b,c,color){
    vertices.push(...a,...b,...c)
    const rgb=new T.Color(color).multiplyScalar(.72+.35*random()).toArray()
    colors.push(...rgb,...rgb,...rgb)
  }
  for(let layer=0;layer<12;layer++){
    const y=.11+.071*layer
    const r=.208*(1-layer/14)
    const n=14-Math.floor(layer/2)
    for(let i=0;i<n;i++){
      const a=tau*i/n+layer*2.39
      const length=r*(.77+.32*random())
      const level=y+.038*random()
      const point=(angle,rad,h)=>[Math.sin(angle)*rad,h,Math.cos(angle)*rad]
      const trunk=[0,level+.14,0]
      const left=point(a-4/n,length*.73,level)
      const right=point(a+4/n,length*.73,level)
      const center=point(a,length,level-.047)
      face(trunk,left,center,0x163939)
      face(trunk,center,right,0x0d3837)
      for(let side=-1;side<=1;side++){
        const angle=a+side*2.9/n
        const tip=point(angle,length*(1-.14*Math.abs(side)),level-.023+random()*.025)
        const mid=point(angle,length*.56,level+.087)
        const l=point(angle-1.82/n,length*.8,level+.012)
        const h=point(angle+1.82/n,length*.8,level+.012)
        face(mid,l,tip,0x99b2d1)
        face(mid,tip,h,0xe0edff)
        face(trunk,l,mid,0xc8dbf2)
        face(trunk,mid,h,0x91abc1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

function forest(scene){
  const poses=[]
  for(let i=0;i<132;i++){
    const a=tau*(i+random()*.42)/132
    const r=17+random()*14
    const x=Math.sin(a)*r,z=-Math.cos(a)*r
    const size=3+random()*4.3
    const pose=new T.Object3D()
    pose.position.set(x,height(x,z)-.09,z)
    pose.rotation.set(0,random()*tau,(random()-.5)*.095)
    pose.scale.set(1.28*size,size,1.28*size)
    pose.updateMatrix()
    poses.push(pose.matrix)
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const crowns=new T.InstancedMesh(treeGeometry(),mat,poses.length)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.01,.021,.71,6).translate(0,.355,0),new T.MeshLambertMaterial({color:0x332328}),poses.length)
  poses.forEach((matrix,i)=>{
    crowns.setMatrixAt(i,matrix)
    trunks.setMatrixAt(i,matrix)
  })
  scene.add(crowns,trunks)
  return mat
}

function cabins(scene,halo){
  const wood=[],windows=[],glows=[],lamps=[]
  const box=new T.BoxGeometry()
  function add(parent,color,w,h,d,x,y,z,tilt=0,lit=false){
    const obj=new T.Object3D()
    obj.position.set(x,y,z)
    obj.rotation.z=tilt
    obj.scale.set(w,h,d)
    obj.updateMatrix()
    const world=parent.clone().multiply(obj.matrix)
    const geo=box.clone().applyMatrix4(world)
    const tint=new T.Color(color)
    const data=Array.from({length:geo.attributes.position.count},()=>tint.toArray()).flat()
    geo.setAttribute('color',new T.Float32BufferAttribute(data,3))
    ;(lit?windows:wood).push(geo)
  }
  for(const a of [-.311,.38,1.1,1.89,2.52,3.32,4.08,4.74,5.46]){
    const r=15.9+random()*1.4
    const house=new T.Object3D()
    const x=r*Math.sin(a),z=-r*Math.cos(a)
    house.position.set(x,height(x,z)-.34,z)
    house.rotation.y=-a+.24
    house.scale.setScalar(.72+.23*random())
    house.updateMatrix()
    const block=(...args)=>add(house.matrix,...args)
    const beam=0x421e16
    block(0x754333,4,2.75,3.46,0,.92,0)
    for(let i=0;i<14;i++){
      const width=Math.min(4.05,(3.79-1.1-i*.19)*2.6)
      block(i%2?0x8e5132:0x693524,width,.18,3.53,0,1.08+i*.19,0)
    }
    for(const side of [-1,1]){
      block(beam,3.09,.23,4.19,1.18*side,3,0,-side*.648)
      block(0xe3eeff,3.16,.27,4.22,1.18*side,3.19,0,-side*.648)
      block(beam,.16,2.7,.18,side*1.96,1,1.75)
      for(let i=0;i<12;i++){
        const pt=new T.Vector3(i*.204*side,3.78-i*.155,2.15)
        lamps.push(pt.applyMatrix4(house.matrix))
      }
    }
    block(beam,.72,1.95,.14,0,1,1.83)
    block(0x5f3e32,.48,1.6,.51,1.28,3.36,-.6)
    block(0xf1f6ff,.62,.21,.65,1.28,4.2,-.6)
    for(const [u,v,s] of [[-1.19,1.47,.83],[1.19,1.47,.83],[0,2.95,.6],[0,1.55,.34]]){
      block(beam,s+.15,s+.18,.15,u,v,1.86)
      block(0xffb145,s,s,.07,u,v,1.95,0,true)
      block(beam,.049,s,.04,u,v,2)
      block(beam,s,.053,.04,u,v,2)
      block(0xe1f2ff,s+.16,.075,.28,u,v-s/2-.05,1.98)
      glows.push(new T.Vector3(u,v,2.12).applyMatrix4(house.matrix))
    }
  }
  const interior=new T.MeshBasicMaterial({vertexColors:true,fog:false})
  scene.add(new T.Mesh(mergeGeometries(wood),new T.MeshLambertMaterial({vertexColors:true})))
  scene.add(new T.Mesh(mergeGeometries(windows),interior))
  function lights(points,size,color,map){
    const material=new T.PointsMaterial({size,color,map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
    scene.add(new T.Points(new T.BufferGeometry().setFromPoints(points),material))
    return material
  }
  const lanterns=lights(glows,7,0xff952c,halo)
  const fairy=lights(lamps,.39,0xffcd71,halo)
  return day=>{
    lanterns.opacity=.95-day*.85
    fairy.opacity=1-day*.85
    interior.color.setScalar(1.38-day*1.09)
  }
}

export function village(scene,halo,ground){
  const pine=forest(scene)
  const lighting=cabins(scene,halo)
  const frost=new Uint8Array(256*256)
  for(let i=0;i<frost.length;i++)frost[i]=random()*255
  const grain=new T.DataTexture(frost,256,256,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.magFilter=T.LinearFilter
  grain.repeat.set(25,25)
  grain.needsUpdate=true
  ground.material.bumpMap=grain
  ground.material.bumpScale=.015
  const glitter=[]
  for(let i=0;i<2900;i++){
    const a=random()*tau,r=1.76+random()*6.3
    const x=r*Math.sin(a),z=r*Math.cos(a)
    glitter.push(new T.Vector3(x,height(x,z)+.023,z))
  }
  const shine=new T.Points(new T.BufferGeometry().setFromPoints(glitter),
    new T.PointsMaterial({size:.028,map:halo,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(shine)
  return (t,day)=>{
    pine.color.setRGB(.095+.48*day,.21+.46*day,.37+.43*day)
    lighting(day)
    shine.material.opacity=.63+.2*Math.sin(1.6*t)
  }
}
