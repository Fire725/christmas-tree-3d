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

function treeGeometry(profile){
  const vertices=[],colors=[]
  const {levels,width,lift,droop,spread,green,snow}=profile
  function face(a,b,c,color){
    vertices.push(...a,...b,...c)
    const rgb=new T.Color(color).multiplyScalar(.73+.38*random()).toArray()
    colors.push(...rgb,...rgb,...rgb)
  }
  const point=(angle,rad,h)=>[Math.sin(angle)*rad,h,Math.cos(angle)*rad]
  for(let layer=0;layer<levels;layer++){
    const fraction=layer/levels
    const y=lift+fraction*(.93-lift)
    const r=width*Math.pow(1-fraction,spread)
    const n=13-Math.floor(fraction*6)
    for(let i=0;i<n;i++){
      const a=tau*i/n+layer*2.39+random()*.12
      const length=r*(.69+.48*random())
      const level=y+.04*random()
      const trunk=[0,level+1.04/levels,0]
      const mid=point(a,length*.6,level+.02)
      const left=point(a-3.7/n,length*.7,level-.012)
      const right=point(a+3.7/n,length*.7,level-.012)
      const tip=point(a,length,level-droop)
      face(trunk,left,tip,green)
      face(trunk,tip,right,green)
      for(let k=-2;k<=2;k++){
        const angle=a+k*1.58/n
        const end=point(angle,length*(1-.1*Math.abs(k)),level-droop-.027*random())
        const p=point(angle-.93/n,length*.77,level+.004)
        const q=point(angle+.93/n,length*.77,level+.004)
        const snowy=random()<snow
        face(mid,p,end,snowy?0x9dbbd6:green)
        face(mid,end,q,snowy?0xe4f3ff:green)
      }
      face(trunk,left,mid,0xb0c8df)
      face(trunk,mid,right,0xe2ecff)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

function birch(){
  const branches=[]
  function limb(from,to,radius){
    const delta=to.clone().sub(from)
    const geometry=new T.CylinderGeometry(radius*.36,radius,delta.length(),5)
    const pivot=from.clone().lerp(to,.5)
    geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()))
    branches.push(geometry.translate(pivot.x,pivot.y,pivot.z))
  }
  limb(new T.Vector3(),new T.Vector3(.02,1,0),.019)
  for(let i=0;i<18;i++){
    const a=i*2.4,h=.23+i*.038
    const base=new T.Vector3(.02*h,h,0)
    const end=new T.Vector3(Math.cos(a)*.22,.25+random()*.12,Math.sin(a)*.22)
      .multiplyScalar(1-h*.68).add(base)
    limb(base,end,.008)
    for(let j=0;j<4;j++){
      const fork=base.clone().lerp(end,.35+j*.14)
      const tip=fork.clone().add(new T.Vector3(.062*Math.cos(a+j),.09,.069*Math.sin(a+j)))
      limb(fork,tip,.0036)
    }
  }
  return mergeGeometries(branches)
}

function forest(scene){
  const species=[
    {levels:12,width:.195,lift:.1,droop:.046,spread:.81,green:0x103e35,snow:.67},
    {levels:8,width:.33,lift:.16,droop:.024,spread:.76,green:0x236656,snow:.87},
    {levels:14,width:.13,lift:.08,droop:.092,spread:.52,green:0x123738,snow:.32},
    {levels:7,width:.28,lift:.39,droop:-.006,spread:.45,green:0x1a5843,snow:.51}
  ]
  const batches=species.map(()=>[])
  const bare=[],trunks=[]
  for(let i=0;i<132;i++){
    const a=tau*(i+random()*.42)/132
    const r=18+random()*13
    const x=Math.sin(a)*r,z=-Math.cos(a)*r
    const size=3+random()*4.3
    const pose=new T.Object3D()
    pose.position.set(x,height(x,z)-.09,z)
    pose.rotation.set(0,random()*tau,(random()-.5)*.095)
    pose.scale.setScalar(size)
    pose.updateMatrix()
    if(i%6===2){
      bare.push(pose.matrix)
    }else{
      batches[Math.floor(random()*species.length)].push(pose.matrix)
      trunks.push(pose.matrix)
    }
  }
  function plant(geometry,material,poses){
    const group=new T.InstancedMesh(geometry,material,poses.length)
    poses.forEach((matrix,i)=>group.setMatrixAt(i,matrix))
    scene.add(group)
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  species.forEach((profile,i)=>plant(treeGeometry(profile),mat,batches[i]))
  plant(new T.CylinderGeometry(.01,.021,.74,6).translate(0,.37,0),new T.MeshLambertMaterial({color:0x332328}),trunks)
  plant(birch(),new T.MeshLambertMaterial({color:0xbabecb}),bare)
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
const cottages=[
    [-.29,'alpine'],[.307,'tower'],[1.1,'lodge'],[1.89,'loft'],[2.52,'tower'],
    [3.32,'lodge'],[4.08,'alpine'],[4.74,'loft'],[5.46,'lodge']
  ]
  for(const [a,style] of cottages){
    const r=16+random()*1.25
    const house=new T.Object3D()
    const x=r*Math.sin(a),z=-r*Math.cos(a)
    house.position.set(x,height(x,z)-.29,z)
    house.rotation.y=-a+(random()-.5)*.59
    house.scale.setScalar(.81+.13*random())
    house.updateMatrix()
    const block=(...args)=>add(house.matrix,...args)
    const beam=0x442322, snow=0xe6f4ff
    function lamp(x,y,z){
      lamps.push(new T.Vector3(x,y,z).applyMatrix4(house.matrix))
    }
    function pane(x,y,w,h,z=1.79){
      block(beam,w+.15,h+.15,.14,x,y,z)
      block(0xffaf44,w,h,.06,x,y,z+.086,0,true)
      block(beam,.043,h,.04,x,y,z+.14)
      block(beam,w,.044,.04,x,y,z+.14)
      block(snow,w+.17,.079,.255,x,y-h/2-.068,z+.134)
      glows.push(new T.Vector3(x,y,z+.26).applyMatrix4(house.matrix))
    }
    function gable(cx,eave,width,rise,depth,color){
      const slope=Math.atan2(rise,width/2)
      const length=Math.hypot(rise,width/2)
      const count=Math.ceil(rise/.122)
      for(let i=0;i<count;i++){
        block(color,width*(1-i/count),rise/count+.003,depth,cx,eave+i*rise/count,0)
      }
      for(const s of [-1,1]){
        const mid=cx+width*s/4
        block(beam,length+.46,.26,depth+.54,mid,eave+rise*.5,0,-s*slope)
        block(snow,length+.48,.23,depth+.57,mid,eave+rise*.5+.195,0,-s*slope)
        for(let i=1;i<=12;i++){
          lamp(cx+s*width*i/24,eave+rise*(1-i/12)-.056,depth/2+.34)
        }
      }
    }
    const wall={alpine:0x91422a,tower:0x31535d,lodge:0x7d2930,loft:0xd19e62}[style]
    const eave={alpine:2.94,tower:2.12,lodge:1.42,loft:3.54}[style]
    block(wall,4,eave+.52,3.5,0,eave/2-.26,0)
    block(beam,.76,1.96,.18,0,.87,1.79)
    block(0xd08740,.088,1.94,.09,-.42,.87,1.91)
    pane(0,1.38,.39,.47,1.91)
    for(const s of [-1,1]){
      block(beam,.149,eave,.16,s*1.91,eave/2,1.78)
      pane(s*1.22,1.09,.79,.79)
      for(const z of [-.85,.71]){
        block(beam,.14,.96,.85,s*2,1.09,z)
        block(0xffb155,.08,.77,.65,s*2.065,1.09,z,0,true)
        block(beam,.09,.78,.059,s*2.083,1.09,z)
      }
    }
    if(style==='tower'){
      gable(0,eave,4.2,1.12,3.5,wall)
      const tx=-.94
      block(0x426372,1.42,4.36,1.45,tx,2.08,1.33)
      gable(tx,4.16,1.63,1.58,4.12,0x426372)
      pane(tx,3.44,.68,1.01,2.08)
      pane(tx,1.55,.63,.91,2.08)
      block(beam,1.59,.22,1.75,tx,2.69,1.35)
      block(snow,1.68,.105,1.82,tx,2.83,1.35)
      block(0xebaa50,.06,.51,.06,tx,6.04,0)
      lamp(tx,6.31,0)
    }else if(style==='lodge'){
      gable(0,eave,4.16,3.06,3.5,wall)
      pane(0,2.68,1.25,1.12)
      block(beam,3.94,.12,.18,0,1.91,1.84)
      for(const s of [-1,1])block(beam,.11,2.64,.15,.83*s,2.66,1.88,.59*s)
    }else{
      gable(0,eave,4.1,style==='loft'?1.18:1.97,3.5,wall)
      for(const u of [-1.23,0,1.23])pane(u,eave-.53,.66,.71)
      if(style==='alpine'){
        block(beam,4.38,.16,1.1,0,1.95,2.21)
        for(let k=-8;k<=8;k++)block(beam,.075,.52,.08,k*.25,2.26,2.74)
        block(snow,4.19,.108,.17,0,2.56,2.74)
        pane(0,3.66,.68,.67)
      }else{
        block(beam,4.16,.15,.13,0,2.23,1.9)
        for(const s of [-1,1]){
          block(beam,.095,1.33,.12,s*.57,2.88,1.84)
          block(beam,.12,1.66,.145,s*1.17,4.01,1.84,s*.98)
        }
        block(0x7c222e,2.41,.21,1.19,0,1.94,2.16)
        block(snow,2.5,.14,1.24,0,2.09,2.16)
      }
    }
    if(style!=='tower'){
      block(0x643b31,.48,1.85,.52,1.43,eave+.92,-.64)
      block(snow,.62,.19,.64,1.43,eave+1.86,-.64)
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
