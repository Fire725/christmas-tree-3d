import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

const viewer=document.getElementById('viewer')
const photo=document.getElementById('photo')
const print=document.getElementById('print')
const counter=document.getElementById('counter')
const colors=['#ffbd61','#ff94a1','#95edff','#fff2ce','#9dffcf','#c7acff']
const glyphs=['✦','♥','❄','✧','✴','✶']
let current=0, count=0, swipeX=0

function show(index,origin){
  current=(index+count)%count
  viewer.hidden=false
  photo.style.backgroundPosition=(current%6)*20+'% '+Math.floor(current/6)*20+'%'
  counter.textContent='✧  '+(current+1)+' / '+count+'  ✧'
  print.getAnimations().forEach(a=>a.cancel())
  const from=origin?'translate('+(origin.x-innerWidth/2)+'px,'+(origin.y-innerHeight/2)+'px) scale(.11)':'rotateY(85deg) scale(.8)'
  print.animate([{transform:from},{transform:'rotate(-2deg) scale(1.045)',offset:.75},{transform:'none'}],
    {duration:470,easing:'cubic-bezier(.18,.7,.22,1)'})
  viewer.querySelectorAll('i').forEach(p=>p.remove())
  for(let i=0;i<44;i++){
    const p=document.createElement('i')
    const a=i*2.4+current*.31
    const r=print.offsetWidth*(.59+.26*Math.random())
    const x=Math.cos(a)*r,y=Math.sin(a)*r
    p.style.left='50%'
    p.style.top='46%'
    p.style.color=colors[(current+i%3)%colors.length]
    p.style.fontSize=(10+Math.random()*18)+'px'
    p.textContent=glyphs[i%3?current%6:3]
    viewer.append(p)
    p.animate([{transform:'scale(.1)',opacity:0},
      {opacity:1,offset:.22},
      {transform:'translate('+x+'px,'+y+'px) rotate('+current*21+'deg)',opacity:1,offset:.57},
      {transform:'translate('+x*1.25+'px,'+(y*1.25+54)+'px) scale(.1)',opacity:0}],
      {duration:1150+Math.random()*750,delay:i*5,fill:'both',easing:'ease-out'}).onfinish=()=>p.remove()
  }
}
function close(){
  viewer.hidden=true
}
document.getElementById('prev').onclick=()=>show(current-1)
document.getElementById('next').onclick=()=>show(current+1)
document.getElementById('exit').onclick=close
viewer.onclick=e=>{if(e.target===viewer)close()}
print.onpointerdown=e=>{
  swipeX=e.clientX
  print.setPointerCapture(e.pointerId)
}
print.onpointerup=e=>{
  const dx=e.clientX-swipeX
  if(Math.abs(dx)>30)show(current-Math.sign(dx))
}
window.addEventListener('keydown',e=>{
  if(viewer.hidden)return
  if(e.key==='Escape')close()
  if(e.key==='ArrowRight')show(current+1)
  if(e.key==='ArrowLeft')show(current-1)
})

export function hangCards(tree,scene,camera){
  const images=[]
  tree.traverse(o=>{
    if(o.name.startsWith('Portrait'))images.push(o)
  })
  count=images.length
  const atlas=new T.TextureLoader().load('cards.jpg')
  atlas.colorSpace=T.SRGBColorSpace
  atlas.flipY=false
  atlas.anisotropy=4
  const frames=images.map(o=>({
    image:o,
    root:o.parent,
    yaw:Math.atan2(o.parent.position.x,o.parent.position.z),
    tilt:Math.sin(Number(o.name.slice(8))*3.65)*.097,
    index:Number(o.name.slice(8)),
    center:o.getWorldPosition(new T.Vector3()),
    normal:new T.Vector3(0,0,1).transformDirection(o.matrixWorld),
    geometry:o.geometry.clone().applyMatrix4(o.matrixWorld)
  }))
  const portraits=new T.Mesh(mergeGeometries(frames.map(f=>f.geometry)),new T.MeshBasicMaterial({map:atlas,fog:false}))
  scene.add(portraits)
  let lastAngle
  function turn(angle){
    if(lastAngle===angle)return
    lastAngle=angle
    let start=0
    const vertices=portraits.geometry.attributes.position
    const pt=new T.Vector3()
    for(const frame of frames){
      const {root,yaw,image}=frame
      const delta=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
      const face=1-T.MathUtils.smoothstep(Math.abs(delta),1.18,1.83)
      root.rotation.set(-.06,yaw+.49*delta*face,frame.tilt,'YXZ')
      root.scale.setScalar(Math.max(.0001,face))
      root.updateMatrixWorld(true)
      root.traverse(o=>o.userData.refresh?.())
      frame.visible=face>.48
      frame.center.setFromMatrixPosition(image.matrixWorld)
      frame.normal.set(0,0,1).transformDirection(image.matrixWorld)
      const source=image.geometry.attributes.position
      for(let i=0;i<source.count;i++){
        pt.fromBufferAttribute(source,i).applyMatrix4(image.matrixWorld)
        vertices.setXYZ(start++,pt.x,pt.y,pt.z)
      }
    }
    vertices.needsUpdate=true
  }
  function select(x,y){
    let best=Infinity,chosen
    for(const frame of frames){
      if(!frame.visible)continue
      const view=camera.position.clone().sub(frame.center)
      if(view.dot(frame.normal)<view.length()*.085)continue
      const pt=frame.center.clone().project(camera)
      const dx=Math.abs(x-(pt.x+1)*innerWidth/2)
      const dy=Math.abs(y-(1-pt.y)*innerHeight/2)
      const radius=Math.max(18,innerHeight*.34/view.length())
      if(dx>radius || dy>radius*1.13)continue
      const score=Math.hypot(dx,dy)/radius+.04*view.length()
      if(score<best){
        best=score
        chosen=frame
      }
    }
    if(!chosen)return false
    show(chosen.index,{x,y})
    document.getElementById('exit').focus()
    return true
  }
  return {select,turn}
}
