import * as T from './three.module.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {positionLottery} from './positions.js?v=7'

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
  ['愿今夜有奇迹降临','CHRISTMAS MAGIC'],
  ['愿雪落时有人等你','HOME FOR XMAS'],
  ['愿你拆到心愿清单','WISH GRANTED'],
  ['愿你有热可可的冬天','COCOA AND JOY'],
  ['愿你想见的人都在','CLOSE AT HEART'],
  ['愿小事也值得庆祝','LITTLE JOYS'],
  ['愿铃声捎来好消息','JINGLE WITH JOY'],
  ['愿你笑得像个孩子','STAY PLAYFUL'],
  ['愿明天有新的惊喜','MAGIC AWAITS'],
  ['愿你每次出发都顺风','BON VOYAGE'],
  ['愿你一路繁花与星光','BLOOM AND GLOW'],
  ['愿每一份惦念有回音','LOVE RETURNS'],
  ['愿你自在如风','STAY FREE'],
  ['愿我们下场雪再见','SEE YOU IN SNOW'],
  ['愿你梦里有一座雪城','WINTER DREAMS'],
  ['愿你被好运偏爱','LUCK IS YOURS'],
  ['愿夜归总有灯为你亮','A LIGHT FOR YOU'],
  ['愿这刻快乐长长久久','JOY THAT LASTS'],
  ['愿你冬日也有暖阳','WINTER SUN'],
  ['愿新一年勇敢去爱','LOVE BOLDLY'],
  ['愿你眼里永远有星星','KEEP TWINKLING'],
  ['愿你的努力悄悄开花','TIME TO BLOOM'],
  ['愿你慢慢走也能抵达','AT YOUR PACE'],
  ['愿平安夜好梦不醒','SILENT NIGHT'],
  ['愿你收到一封远方的信','FROM AFAR'],
  ['愿你有猫有雪有暖茶','TEA AND PURRS'],
  ['愿我们常常见面','TILL WE MEET'],
  ['愿你把冬天过成童话','A FAIRY TALE'],
  ['愿你爱的人平安健康','BE WELL'],
  ['愿新年有新的勇气','FRESH COURAGE'],
  ['愿每个清晨都有盼头','A BRIGHT DAWN'],
  ['愿相片里的笑容常在','SMILE ALWAYS'],
  ['愿来年还有你在身边','ANOTHER YEAR']
]
const wishes=document.getElementById('wishes')
const meteors=document.getElementById('meteors')
const front=document.getElementById('front')
let lastWish=-1,remaining=[]
for(let i=0;i<29;i++){
  const drop=document.createElement('i')
  drop.className='dust'
  drop.style.left=((i+Math.random())*100/29)+'%'
  drop.style.top='0'
  drop.style.width=(1+Math.random()*2)+'px'
  drop.style.setProperty('--speed',(3+Math.random()*4)+'s')
  drop.style.setProperty('--wait',(-Math.random()*7)+'s')
  meteors.append(drop)
}
for(let i=0;i<16;i++){
  const sparkle=document.createElement('div')
  sparkle.className='comet'
  sparkle.style.left=(i+Math.random())*6.25+'%'
  sparkle.style.setProperty('--speed',(3.5+Math.random()*4)+'s')
  sparkle.style.setProperty('--wait',(-Math.random()*6)+'s')
  meteors.append(sparkle)
}

function blessing(duration){
  if(!remaining.length)remaining=greetings.map((_,i)=>i)
  let slot
  do{slot=Math.floor(Math.random()*remaining.length)}while(remaining[slot]===lastWish)
  const [pick]=remaining.splice(slot,1)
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
  const edge=[[0,0],[100,0],[100,100],[0,100],[27,0],[100,40],[68,100],[0,67]]
  edge.forEach(([x,y],i)=>{
    const glint=document.createElement('i')
    glint.className='glint'
    glint.style.left=x+'%'
    glint.style.top=y+'%'
    glint.style.animationDelay=(-i*.33)+'s'
    print.append(glint)
  })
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
  viewer.querySelectorAll('.spark,.glint').forEach(p=>p.remove())
}

function setImage(element,id){
  if(id===33)element.style.background='url(portrait34.jpg) center/cover'
  else element.style.background='url(cards.jpg) '+(id%6)*20+'% '+Math.floor(id/6)*20+'%/600% 600%'
}
function show(index,origin){
  clearEffects()
  current=(index+count)%count
  viewer.hidden=false
  setImage(photo,current)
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

export function hangCards(tree,scene,camera){
  const images=[]
  tree.traverse(o=>{
    if(o.name.startsWith('Portrait'))images.push(o)
  })
  // Reuse the same brass frame and clip, retaining the new portrait at full resolution.
  const extra=tree.getObjectByName('Card00').clone(true)
  extra.name='Card33'
  const face=extra.getObjectByName('Portrait00')
  face.name='Portrait33'
  face.geometry=face.geometry.clone()
  const uv=face.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i)*6)
  tree.add(extra)
  images.push(face)
  const bottom=images.filter(o=>o===face || o.parent.position.y<1.5)
  const r=Math.hypot(bottom[0].parent.position.x,bottom[0].parent.position.z)
  bottom.forEach((o,i)=>{
    const a=(i+.03)*2*Math.PI/bottom.length
    o.parent.position.set(Math.sin(a)*r,1.14+.048*Math.sin(i*57),Math.cos(a)*r)
  })
  tree.updateMatrixWorld(true)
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
  // Sort only the render buffers, never the randomly assigned slots.
  frames.sort((a,b)=>a.index-b.index)
  const extraMap=new T.TextureLoader().load('portrait34.jpg')
  extraMap.colorSpace=T.SRGBColorSpace
  extraMap.flipY=false
  extraMap.anisotropy=4
  const combined=mergeGeometries(frames.map(f=>f.geometry))
  const first=combined.index.count-face.geometry.index.count
  combined.addGroup(0,first,0)
  combined.addGroup(first,face.geometry.index.count,1)
  const portraits=new T.Mesh(combined,[atlas,extraMap].map(map=>new T.MeshBasicMaterial({map,fog:false})))
  portraits.frustumCulled=false
  scene.add(portraits)
  // Keep each photo attached to its own physical frame throughout the flight.
  const travelersById=new Map(frames.map(frame=>[frame.index,frame]))
  let movingSince=null,solo=null
  function shuffle(time){
    if(movingSince!==null)return
    draw().forEach((id,i)=>{
      const frame=travelersById.get(id)
      frame.destination=slots[i]
      const arc=slots[i].yaw-frame.slot.yaw
      frame.arc=Math.atan2(Math.sin(arc),Math.cos(arc))
    })
    movingSince=time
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
  let lastAngle,lastBurst,lastGrowth
  function turn(angle,t,screenHeight,spread=0,growth=1){
    const elapsed=movingSince===null?0:t-movingSince
    const flash=movingSince===null?0:Math.sin(Math.PI*Math.min(1,elapsed/3.6))*.36
    glitter.material.uniforms.time.value=t
    glitter.material.uniforms.flash.value=flash
    glitter.material.uniforms.scale.value=screenHeight
    for(const mat of portraits.material)mat.color.setRGB(1+.68*flash,1+.43*flash,1+.19*flash)
    if(lastAngle===angle && movingSince===null && spread===0 &&
      lastBurst===spread && growth===lastGrowth)return
    lastBurst=spread
    lastGrowth=growth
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
      const hidden=solo!==null && frame.index!==solo
      if(solo!==null){
        yaw=angle
        radius=1.48
        height=hidden?-100:3.04
      }
      root.position.set(Math.sin(yaw)*radius,height,Math.cos(yaw)*radius)
      const delta=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
      const face=1-T.MathUtils.smoothstep(Math.abs(delta),1.18,1.83)
      root.rotation.set(-.06,yaw+.49*delta*face,solo===null?frame.tilt+sway:0,'YXZ')
      const reveal=T.MathUtils.smootherstep(growth,.79+slot.height*.018,1)
      let scale=solo===null?face*.87*reveal:hidden?0:2.5
      if(spread>0 && solo===null){
        // Five tilted orbits rotate continuously, independently of the camera.
        const ring=frame.index%5
        const phase=(Math.floor(frame.index/5)+(ring%2)*.47)*2*Math.PI/(ring===4?6:7)+ring*.62
        const theta=phase+t*(.18+ring*.017)
        const r=(2.18+.5*Math.cos((ring-2)*.87))*Math.min(1.34,.4+camera.aspect*.75)
        const altitude=3.04+(ring-2)*1.04+.31*Math.sin(2*theta+ring)+.082*Math.sin(t*1.22+frame.index)
        const depth=Math.cos(theta-angle)
        pt.set(Math.sin(theta)*r,altitude,Math.cos(theta)*r)
        root.position.lerp(pt,spread)
        root.position.y+=Math.sin(Math.PI*spread)*Math.sin(phase)*.5
        root.quaternion.slerp(camera.quaternion,spread)
        root.rotateZ(spread*.12*Math.sin(theta+t*.32))
        const extent=.3+.82*T.MathUtils.smoothstep(depth,-.45,1)
        scale=T.MathUtils.lerp(scale,extent,spread)
      }
      root.scale.setScalar(Math.max(.0001,scale))
      root.updateMatrixWorld(true)
      root.traverse(o=>o.userData.refresh?.())
      frame.visible=scale>.30 && solo===null
      frame.center.setFromMatrixPosition(image.matrixWorld)
      frame.normal.set(0,0,1).transformDirection(image.matrixWorld)
      for(const x of [-.23,.23]){
        for(const y of [-.254,.254]){
          pt.set(x,y,.046).applyMatrix4(root.matrixWorld)
          points.setXYZ(corner++,pt.x,scale>.06?pt.y:-100,pt.z)
        }
      }
      const source=image.geometry.attributes.position
      for(let i=0;i<source.count;i++){
        pt.fromBufferAttribute(source,i).applyMatrix4(image.matrixWorld)
        vertices.setXYZ(start++,pt.x,pt.y,pt.z)
      }
    }
    if(movingSince!==null && !frames.some(frame=>frame.destination))movingSince=null
    vertices.needsUpdate=points.needsUpdate=true
  }
  function findFrame(x,y,nearest=false){
    let best=Infinity,chosen
    for(const frame of frames){
      if(!frame.visible)continue
      const view=camera.position.clone().sub(frame.center)
      if(view.dot(frame.normal)<view.length()*.085)continue
      const pt=frame.center.clone().project(camera)
      const dx=Math.abs(x-(pt.x+1)*innerWidth/2)
      const dy=Math.abs(y-(1-pt.y)*innerHeight/2)
      const radius=Math.max(18,innerHeight*.34/view.length())
      if(pt.z>1||pt.z< -1||Math.abs(pt.x)>1.04||Math.abs(pt.y)>1.04)continue
      if(!nearest && (dx>radius || dy>radius*1.13))continue
      const score=nearest?Math.hypot(dx,dy)+view.length()*2:Math.hypot(dx,dy)/radius+.04*view.length()
      if(score<best){
        best=score
        chosen=frame
      }
    }
    return chosen
  }
  function aim(x,y){
    const frame=findFrame(x,y,true)
    if(!frame)return null
    const center=frame.center.clone().project(camera)
    const size=innerHeight*.62*frame.root.scale.x/camera.position.distanceTo(frame.center)
    return {x:(center.x+1)*innerWidth/2,y:(1-center.y)*innerHeight/2,size}
  }
  function select(x,y,nearest=false){
    const chosen=findFrame(x,y,nearest)
    if(!chosen)return false
    const location=chosen.center.clone().project(camera)
    show(chosen.index,{x:(location.x+1)*innerWidth/2,y:(1-location.y)*innerHeight/2})
    document.getElementById('exit').focus()
    return true
  }
  return {select,aim,close,turn,shuffle,count,setImage,setSolo(id){solo=id;lastAngle=undefined},get moving(){return movingSince!==null}}
}
