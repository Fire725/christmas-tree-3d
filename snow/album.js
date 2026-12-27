import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {positionLottery} from './positions.js'

const viewer=document.getElementById('viewer')
const photo=document.getElementById('photo')
const print=document.getElementById('print')
const counter=document.getElementById('counter')
const colors=['#ffbd61','#ff94a1','#95edff','#fff2ce','#9dffcf','#c7acff']
const glyphs=['✦','♥','❄','✧','✴','✶']
let current=0, count=0, swipeX=0

const greetings=[
  ['愿你岁岁平安','PEACE AND JOY'],
  ['圣诞快乐万事胜意','MERRY CHRISTMAS'],
  ['愿今夜好梦成真','DREAMS COME TRUE'],
  ['愿你被温柔环抱','WARMEST WISHES'],
  ['愿你所遇皆暖','LOVE AND LIGHT'],
  ['愿欢笑常伴你左右','JOY TO YOU'],
  ['愿我们年年相聚','TOGETHER ALWAYS'],
  ['愿满天星光为你闪耀','SHINE BRIGHT'],
  ['愿新岁有雪也有你','HAPPY NEW YEAR'],
  ['愿你心中总有光','STAY GOLDEN'],
  ['愿每个冬天都温暖','WINTER BLESSINGS'],
  ['愿今夜有奇迹降临','CHRISTMAS MAGIC']
]
const wishes=document.getElementById('wishes')
const meteors=document.getElementById('meteors')
const front=document.getElementById('front')
let lastWish=-1
for(let i=0;i<16;i++){
  const sparkle=document.createElement('div')
  sparkle.className='comet'
  sparkle.style.left=(i+Math.random())*6.25+'%'
  sparkle.style.setProperty('--speed',(3.5+Math.random()*4)+'s')
  sparkle.style.setProperty('--wait',(-Math.random()*6)+'s')
  meteors.append(sparkle)
}

function blessing(duration){
  const pick=lastWish<0?Math.floor(Math.random()*greetings.length):
    (lastWish+1+Math.floor(Math.random()*(greetings.length-1)))%greetings.length
  lastWish=pick
  wishes.replaceChildren()
  greetings[pick].forEach((message,column)=>{
    const line=document.createElement('div')
    line.lang=column?'en':'zh'
    line.className='wish'
    line.setAttribute('aria-label',message)
    Array.from(message).forEach((c,i)=>{
      const char=document.createElement('span')
      char.textContent=c
      char.style.setProperty('--wait',(duration*.48+column*110+i*(column?82:138))+'ms')
      line.append(char)
    })
    wishes.append(line)
  })
}

function celebrate(index){
  front.classList.add('shine')
  const bounds=print.getBoundingClientRect()
  for(let i=0;i<44;i++){
    const p=document.createElement('i')
    const a=i*2.4+index*.31
    const r=bounds.width*(.59+.26*Math.random())
    const x=Math.cos(a)*r,y=Math.sin(a)*r
    p.className='spark'
    p.style.left=(bounds.left+bounds.width/2)+'px'
    p.style.top=(bounds.top+bounds.height/2)+'px'
    p.style.color=colors[(index+i%3)%colors.length]
    p.style.fontSize=(10+Math.random()*18)+'px'
    p.textContent=glyphs[i%3?index%6:3]
    viewer.append(p)
    p.animate([{transform:'scale(.1)',opacity:0},
      {opacity:1,offset:.22},
      {transform:'translate('+x+'px,'+y+'px) rotate('+index*21+'deg)',opacity:1,offset:.57},
      {transform:'translate('+x*1.25+'px,'+(y*1.25+54)+'px) scale(.1)',opacity:0}],
      {duration:1150+Math.random()*750,delay:i*5,fill:'both',easing:'ease-out'}).onfinish=()=>p.remove()
  }
}

function clearEffects(){
  print.getAnimations().forEach(animation=>{
    animation.onfinish=null
    animation.cancel()
  })
  front.classList.remove('shine')
  viewer.querySelectorAll('.spark').forEach(p=>p.remove())
}

function show(index,origin){
  clearEffects()
  current=(index+count)%count
  viewer.hidden=false
  photo.style.backgroundPosition=(current%6)*20+'% '+Math.floor(current/6)*20+'%'
  counter.textContent='✧  '+(current+1)+' / '+count+'  ✧'
  const box=print.getBoundingClientRect()
  const dx=origin?origin.x-box.left-box.width/2:0
  const dy=origin?origin.y-box.top-box.height/2:0
  const duration=origin?2950:1640
  const turns=origin?3:1
  const pose=(offset,travel,size,turn,tilt)=>({
    offset,
    transform:'perspective(1150px) translate3d('+dx*travel+'px,'+dy*travel+'px,0) scale('+size+') rotateZ('+tilt+'deg) rotateY('+turn*360+'deg)'
  })
  const animation=print.animate([
    pose(0,1,origin?.14:.84,-turns,-5),
    pose(.28,.43,.58,-turns*.55,4),
    pose(.54,.07,.91,-turns*.16,-3),
    pose(.69,0,1.025,0,0),
    pose(.75,0,1,0,-6),
    pose(.81,0,1,0,5),
    pose(.87,0,1,0,-3.7),
    pose(.93,0,1,0,2.6),
    pose(1,0,1,0,0)
  ],{duration})
  animation.onfinish=()=>celebrate(current)
  blessing(duration)
}
function close(){
  clearEffects()
  viewer.hidden=true
  wishes.replaceChildren()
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

export function hangCards(tree,scene,camera,surprise){
  const images=[]
  tree.traverse(o=>{
    if(o.name.startsWith('Portrait'))images.push(o)
  })
  count=images.length
  const atlas=new T.TextureLoader().load('cards.jpg')
  atlas.colorSpace=T.SRGBColorSpace
  atlas.flipY=false
  atlas.anisotropy=4
  images.sort((a,b)=>b.parent.position.y-a.parent.position.y)
  const draw=positionLottery()
  const slots=images.map(o=>({
    yaw:Math.atan2(o.parent.position.x,o.parent.position.z),
    radius:Math.hypot(o.parent.position.x,o.parent.position.z),
    height:o.parent.position.y
  }))
  const byId=new Map(images.map(o=>[Number(o.name.slice(8)),o]))
  const frames=draw().map((id,i)=>{
    const image=byId.get(id)
    return {
      image,
      root:image.parent,
      slot:slots[i],
      tilt:Math.sin(id*3.65)*.097,
      index:id,
      center:new T.Vector3(),
      normal:new T.Vector3(),
      geometry:image.geometry.clone().applyMatrix4(image.matrixWorld)
    }
  })
  const portraits=new T.Mesh(mergeGeometries(frames.map(f=>f.geometry)),new T.MeshBasicMaterial({map:atlas,fog:false}))
  portraits.frustumCulled=false
  scene.add(portraits)
  // Keep each photo attached to its own physical frame throughout the flight.
  const travelersById=new Map(frames.map(frame=>[frame.index,frame]))
  const secret=frames[0].root.clone(true)
  secret.name='Card67'
  const face=secret.children.find(o=>o.name.startsWith('Portrait'))
  face.name='Secret67'
  face.geometry=new T.PlaneGeometry(.422,.422).translate(0,.022,.033)
  face.material=new T.MeshBasicMaterial({map:surprise.texture,fog:false})
  tree.add(secret)
  frames.push({root:secret,image:face,index:count,slot:{yaw:-.29,height:5.35,radius:.62},
    tilt:-.06,center:new T.Vector3(),normal:new T.Vector3()})
  let movingSince=null,nextMove=10
  function shuffle(time){
    if(movingSince!==null)return
    draw().forEach((id,i)=>{
      const frame=travelersById.get(id)
      frame.destination=slots[i]
      const arc=slots[i].yaw-frame.slot.yaw
      frame.arc=Math.atan2(Math.sin(arc),Math.cos(arc))
    })
    movingSince=time
    nextMove=time+10
  }
  const flecks=new T.BufferGeometry()
  const points=new T.BufferAttribute(new Float32Array(frames.length*4*3),3)
  flecks.setAttribute('position',points)
  flecks.setAttribute('phase',new T.Float32BufferAttribute(Array.from({length:frames.length*4},(_,i)=>i*2.4),1))
  const glitter=new T.Points(flecks,new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    uniforms:{time:{value:0},flash:{value:0},scale:{value:1}},
    vertexShader:`attribute float phase;
      uniform float time, flash, scale;
      varying float intensity;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float pulse=pow(.5+.5*sin(time*2.65+phase),9.);
        intensity=min(1.,.12+.85*pulse+flash);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=scale*(.085+.245*intensity)/max(1.,-eye.z);
      }`,
    fragmentShader:`varying float intensity;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float halo=pow(max(0.,1.-length(p)),4.);
        float rays=max(0.,1.-18.*p.x*p.y)*pow(1.-max(p.x,p.y),2.);
        gl_FragColor=vec4(1.,.85,.43, intensity*(halo+rays));
      }`
  }))
  glitter.frustumCulled=false
  scene.add(glitter)
  let lastAngle
  function turn(angle,t,screenHeight,automatic){
    if(automatic && t>=nextMove)shuffle(t)
    const elapsed=movingSince===null?0:t-movingSince
    const flash=movingSince===null?0:Math.sin(Math.PI*Math.min(1,elapsed/3.6))*.36
    glitter.material.uniforms.time.value=t
    glitter.material.uniforms.flash.value=flash
    glitter.material.uniforms.scale.value=screenHeight
    portraits.material.color.setRGB(1+.68*flash,1+.43*flash,1+.19*flash)
    if(lastAngle===angle && movingSince===null)return
    lastAngle=angle
    let start=0,corner=0
    const vertices=portraits.geometry.attributes.position
    const pt=new T.Vector3()
    for(const frame of frames){
      const {root,slot,image,destination}=frame
      let yaw=slot.yaw,radius=slot.radius,height=slot.height,sway=0
      if(destination){
        const delay=(frame.index%6)*.09
        const mix=T.MathUtils.smootherstep(elapsed-delay,0,3.15)
        const lift=Math.sin(Math.PI*mix)
        yaw+=frame.arc*mix
        radius=T.MathUtils.lerp(radius,destination.radius,mix)+lift*(.22+.12*(frame.index%4))
        height=T.MathUtils.lerp(height,destination.height,mix)+lift*(.12+.09*Math.sin(frame.index*5))
        sway=.21*lift*Math.sin(mix*6.28+frame.index)
        if(mix===1){
          frame.slot=destination
          frame.destination=null
        }
      }
      root.position.set(Math.sin(yaw)*radius,height,Math.cos(yaw)*radius)
      const delta=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
      const face=1-T.MathUtils.smoothstep(Math.abs(delta),1.18,1.83)
      root.rotation.set(-.06,yaw+.49*delta*face,frame.tilt+sway,'YXZ')
      root.scale.setScalar(Math.max(.0001,face))
      root.updateMatrixWorld(true)
      root.traverse(o=>o.userData.refresh?.())
      frame.visible=face>.48
      frame.center.setFromMatrixPosition(image.matrixWorld)
      frame.normal.set(0,0,1).transformDirection(image.matrixWorld)
      for(const x of [-.23,.23]){
        for(const y of [-.254,.254]){
          pt.set(x,y,.046).applyMatrix4(root.matrixWorld)
          points.setXYZ(corner++,pt.x,pt.y,pt.z)
        }
      }
      if(root===secret)continue
      const source=image.geometry.attributes.position
      for(let i=0;i<source.count;i++){
        pt.fromBufferAttribute(source,i).applyMatrix4(image.matrixWorld)
        vertices.setXYZ(start++,pt.x,pt.y,pt.z)
      }
    }
    if(movingSince!==null && !frames.some(frame=>frame.destination))movingSince=null
    vertices.needsUpdate=points.needsUpdate=true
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
    if(chosen.root===secret){
      surprise.open()
      return true
    }
    show(chosen.index,{x,y})
    document.getElementById('exit').focus()
    return true
  }
  return {select,turn,shuffle,restartClock(time){nextMove=time+10},get moving(){return movingSince!==null}}
}
