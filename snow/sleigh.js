import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

const red=0xd51a29,cream=0xfff4df,gold=0xffbc45,dark=0x321828,fur=0x995333
const ball=new T.SphereGeometry(1,14,10)
const box=new T.BoxGeometry(1,1,1)
const up=new T.Vector3(0,1,0)
function sculpt(parent){
  const parts=[]
  function place(geometry,color,x,y,z,w=1,h=1,d=1,rotation=0){
    const pose=new T.Object3D()
    pose.scale.set(w,h,d)
    pose.position.set(x,y,z)
    if(typeof rotation==='number')pose.rotation.z=rotation
    else pose.quaternion.copy(rotation)
    pose.updateMatrix()
    const shape=geometry.clone().applyMatrix4(pose.matrix)
    const rgb=new T.Color(color).toArray()
    const colors=[]
    for(let i=0;i<shape.attributes.position.count;i++)colors.push(...rgb)
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(shape)
  }
  function oval(color,x,y,z,w,h=w,d=w,angle=0){
    place(ball,color,x,y,z,w,h,d,angle)
  }
  function rod(color,p,q,r,s=r){
    const a=new T.Vector3(...p),b=new T.Vector3(...q)
    const c=a.clone().lerp(b,.5)
    const dir=b.sub(a)
    const length=dir.length()
    const rotation=new T.Quaternion().setFromUnitVectors(up,dir.normalize())
    place(new T.CylinderGeometry(s,r,length,9),color,c.x,c.y,c.z,1,1,1,rotation)
  }
  function curve(color,path,radius){
    const spline=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    place(new T.TubeGeometry(spline,22,radius,6,false),color,0,0,0)
  }
  function finish(){
    const model=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true,emissive:0x220f09,shininess:35,fog:false}))
    parent.add(model)
    return model
  }
  return {place,oval,rod,curve,finish}
}

function santa(parent){
  const {place,oval,rod,curve,finish}=sculpt(parent)
  for(const z of [-.29,.29]){
    curve(gold,[[-1.2,-.4,z],[-.81,-.46,z],[.85,-.46,z],[1.12,-.27,z],[1.06,-.17,z],[.96,-.2,z]],.044)
    for(const x of [-.57,.57])rod(gold,[x,-.42,z],[x,-.02,z],.043)
    curve(gold,[[-1.16,.85,z],[-.88,.8,z],[-.51,.42,z],[.51,.27,z],[.92,.6,z],[1.1,.64,z]],.05)
    curve(gold,[[.56,.76,z],[.96,.42,z],[1.38,.35,z],[2.56,.52,z],[4.22,.61,z]],.013)
  }
  place(box,red,0,.11,0,1.73,.45,.64)
  place(box,0x930d28,-.86,.4,0,.3,.91,.64,.34)
  place(box,red,.82,.29,0,.22,.68,.64,-.45)
  place(box,gold,0,-.1,0,1.83,.067,.67)
  oval(0x266747,-.58,.69,0,.44,.49,.42)
  oval(gold,-.62,1.13,0,.15,.07,.15)
  oval(red,.08,.69,0,.415,.505,.39)
  oval(dark,.1,.54,0,.442,.082,.39)
  oval(cream,.09,1.12,0,.354,.378,.372)
  oval(0xffbb8c,.243,1.18,.05,.287,.263,.302)
  oval(cream,.346,.991,.11,.28,.281,.29)
  oval(0xff9271,.52,1.155,.153,.086)
  oval(dark,.417,1.252,.264,.032)
  rod(red,[.086,1.334,0],[-.215,1.805,0],.34,.066)
  rod(red,[-.215,1.805,0],[-.551,1.508,0],.124,.025)
  oval(cream,.08,1.386,0,.402,.098,.389)
  oval(cream,-.549,1.482,0,.112)
  rod(red,[.03,.87,.29],[.486,.752,.31],.138,.107)
  oval(cream,.46,.752,.31,.088,.144,.125)
  oval(0x174639,.58,.779,.31,.129)
  finish()
}

function reindeer(parent,x,offset){
  const animal=new T.Group()
  parent.add(animal)
  const {oval,rod,finish}=sculpt(animal)
  oval(fur,0,0,0,.509,.224,.193)
  oval(cream,-.448,.1,0,.137,.07,.095,-.48)
  oval(fur,.367,.189,0,.182,.351,.153,-.45)
  oval(cream,.476,.19,0,.098,.21,.154,-.48)
  oval(fur,.558,.465,0,.222,.163,.157)
  oval(fur,.716,.42,0,.177,.106,.114)
  oval(red,.875,.44,0,.068)
  oval(red,.362,.273,0,.193,.042,.167,.42)
  oval(gold,.488,.236,.08,.05)
  oval(red,-.08,0,0,.051,.232,.206)
  for(const sign of [-1,1]){
    const z=sign*.112
    oval(dark,.641,.49,z,.031)
    oval(fur,.389,.55,z,.12,.052,.048,-.48)
    rod(0xbc8440,[.51,.57,z],[.32,.871,z*1.63],.031,.023)
    rod(0xbc8440,[.32,.871,z*1.63],[.079,.985,z*2],.023,.009)
    for(let j=0;j<3;j++){
      const a=.415-j*.128,b=.724+j*.106
      rod(gold,[a,b,z*(1.27+j*.34)],[a+.067,b+.173,z*(1.45+j*.34)],.02,.006)
    }
  }
  finish()
  const legs=[]
  for(const end of [-1,1]){
    for(const side of [-1,1]){
      const shoulder=new T.Group()
      animal.add(shoulder)
      shoulder.position.set(.306*end,-.05,.098*side)
      const thigh=sculpt(shoulder)
      thigh.rod(fur,[0,0,0],[0,-.281,0],.095,.044)
      thigh.finish()
      const knee=new T.Group()
      shoulder.add(knee)
      knee.position.y=-.265
      const shin=sculpt(knee)
      shin.rod(fur,[0,0,0],[0,-.268,0],.042,.029)
      shin.oval(dark,.02,-.281,0,.066,.048,.052)
      shin.finish()
      legs.push({shoulder,knee,side,end})
    }
  }
  return t=>{
    const phase=t*5+offset
    animal.position.set(x,.274+Math.sin(phase)*.074,0)
    animal.rotation.z=.086*Math.cos(phase)
    for(const leg of legs){
      const stride=Math.sin(phase+leg.side*.69)
      leg.shoulder.rotation.z=leg.end*(.61+stride*.77)
      leg.knee.rotation.z=-leg.end*(.76-.51*stride)
    }
  }
}
export function flight(scene,camera,halo){
  const team=new T.Group()
  scene.add(team)
  santa(team)
  const deer=[reindeer(team,2.03,.45),reindeer(team,3.86,1.57)]
  const trace=new T.BufferGeometry()
  const dust=new T.BufferAttribute(new Float32Array(360),3)
  trace.setAttribute('position',dust)
  const tail=new T.Points(trace,new T.PointsMaterial({color:0xffc95d,size:.23,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
  tail.frustumCulled=false
  team.add(tail)
  let start
  return (t,angle)=>{
    start??=t
    const phase=((t-start+4.6)%22)/14
    team.visible=phase<=1
    if(!team.visible)return
    const arc=(phase-.5)*(.88+Math.min(1.65,camera.aspect)*.48)
    const direction=arc-angle
    const r=23
    team.position.set(Math.sin(direction)*r,11.68+Math.sin(phase*3.14)*.44,-Math.cos(direction)*r)
    team.rotation.set(0,-direction,.055*Math.cos(t*1.4),'YXZ')
    team.scale.setScalar(.928)
    for(const move of deer)move(t)
    for(let i=0;i<dust.count;i++){
      const u=(t*.72+i*.137)%1
      dust.setXYZ(i,-1-u*4.6,.01-u*u*.47+Math.sin(49*i)*u*.422,Math.sin(i*2.1)*u*.394)
    }
    dust.needsUpdate=true
  }
}
