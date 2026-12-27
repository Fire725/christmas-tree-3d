import * as T from './three.module.js'
import {GLTFLoader} from './GLTFLoader.js'
import {hangCards} from './album.js?v=6'
import {makeSurprise} from './surprise.js?v=6'
import {village,height} from './village.js?v=3'
import {heavens} from './heavens.js'
import {flight} from './sleigh.js'

const $ = id => document.getElementById(id)
const viewer=$('viewer')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(43,1,.08,95)
const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'})
const canvas = renderer.domElement
document.body.prepend(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
scene.fog=new T.FogExp2(0x244468,.017)
const ambient=new T.HemisphereLight(0xe5faff,0x8d674a,1.5)
const key=new T.DirectionalLight(0xffe1aa,2.4)
key.position.set(-4,9,5)
key.castShadow=true
Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:7,near:.1,far:22})
key.shadow.normalBias=.018
key.shadow.mapSize.set(1024,1024)
const rim=new T.DirectionalLight(0x84caff,3.5)
rim.position.set(3,4,-4)
scene.add(key,ambient,rim)
for(const [x,y,z] of [[0,5.7,.35],[1.4,2.4,1.3],[-1.4,1,1.5],[0,2,-1.7]]){
  const light=new T.PointLight(0xffad45,4.8,3,1.8)
  light.position.set(x,y,z)
  scene.add(light)
}

const texture=new T.TextureLoader().load('alps.jpg')
texture.colorSpace=T.SRGBColorSpace
texture.wrapS=T.MirroredRepeatWrapping
texture.repeat.x=2
texture.mapping=T.EquirectangularReflectionMapping
scene.environment=texture
scene.environmentIntensity=.64
const sky=new T.Mesh(new T.SphereGeometry(65,80,48),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{panorama:{value:texture},day:{value:0},storm:{value:0}},
  vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
    uniform sampler2D panorama;
    uniform float day,storm;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(atan(d.x,-d.z)/3.141593+.60,clamp(.255+d.y*1.65,.01,.999));
      vec3 mountain=texture2D(panorama,uv).rgb;
      float sky=smoothstep(.27,.6,uv.y);
      vec3 night=mix(mountain*vec3(.056,.106,.154),vec3(.002,.008,.033)+mountain*.027,sky);
      vec3 noon=mix(mountain*1.3,vec3(.15,.51,.96)+mountain*.52,sky);
      vec3 col=mix(night,noon,day);
      col=mix(col,vec3(.11,.17,.26)*(.28+day),storm*.55);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
}))
scene.add(sky)
const groundGeo=new T.PlaneGeometry(76,76,220,220)
groundGeo.rotateX(-Math.PI/2)
const heights=groundGeo.attributes.position
const tones=new Float32Array(heights.count*3)
const centered=v=>v*Math.pow(Math.abs(v)/38,.82)
for(let i=0;i<heights.count;i++){
  const x=centered(heights.getX(i)),z=centered(heights.getZ(i))
  heights.setXYZ(i,x,height(x,z),z)
  const r=Math.hypot(x,z)
  const shade=(.24+.76*T.MathUtils.smoothstep(r,.95,2.8))*T.MathUtils.clamp(.91+.69*height(x,z),.54,1.24)
  const warmth=Math.exp(-Math.pow((r-1.88)/.59,2))*(.46+.36*Math.cos(Math.atan2(x,z)*7))
  tones.set([shade+warmth*3.2,shade+warmth*.86,shade],3*i)
}
groundGeo.setAttribute('color',new T.BufferAttribute(tones,3))
groundGeo.computeVertexNormals()
const ground=new T.Mesh(groundGeo,new T.MeshStandardMaterial({color:0x9fbddd,roughness:.9,vertexColors:true}))
ground.receiveShadow=true
scene.add(ground)
function haloTexture(shadow=false){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const pen=c.getContext('2d')
  const g=pen.createRadialGradient(64,64,0,64,64,64)
  for(const [offset,a] of shadow?[[0,1],[.46,.9],[1,0]]:[[0,1],[.08,.94],[.21,.4],[.52,.10],[1,0]]){
    g.addColorStop(offset,'rgba(255,255,255,'+a+')')
  }
  pen.fillStyle=g
  pen.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
const halo=haloTexture()
const updateVillage=village(scene,halo,ground)
const updateSky=heavens(scene,camera,halo)
const updateFlight=flight(scene,camera,halo)

const {scene:tree}=await new GLTFLoader().loadAsync('fir.glb?v=3')
const surpriseBox=tree.children.filter(o=>o.name.startsWith('Parcel')).sort((a,b)=>b.position.y-a.position.y)[0]
surpriseBox.position.set(-.16,5.16,.61)
surpriseBox.rotation.y=-.32
surpriseBox.scale.setScalar(.335)
surpriseBox.traverse(o=>{
  if(o.isMesh && /^(Wrap|Cap)/.test(o.name)){
    o.material=o.material.clone()
    o.material.color.set(0xff8000)
    o.material.emissive.set(0xff7100)
    o.material.emissiveIntensity=.63
  }
})
tree.updateMatrixWorld(true)
const surprise=makeSurprise(renderer)
const album=hangCards(tree,scene,camera)
const parcels=[],batches=new Map(),lights=[]
let crown
tree.traverse(o=>{
  if(o.name.startsWith('Parcel'))parcels.push(o)
  if(o.name.startsWith('Crown'))crown=o
  if(o.name.startsWith('Bulb'))lights.push(o.position.clone())
  if(!o.isMesh||o.name.startsWith('Portrait'))return
  const mat=o.material
  if(mat.name.startsWith('Fir')||o.name.startsWith('Bow'))mat.side=T.DoubleSide
  const id=o.geometry.uuid+mat.uuid
  if(!batches.has(id))batches.set(id,[])
  batches.get(id).push(o)
})
for(const objects of batches.values()){
  const {geometry,material}=objects[0]
  const group=new T.InstancedMesh(geometry,material,objects.length)
  if(objects[0].name.startsWith('Bulb'))group.material=new T.MeshBasicMaterial({fog:false})
  const isCard=objects[0].parent.name.startsWith('Card')
  if(isCard)group.frustumCulled=false
  group.castShadow=!isCard && material.name!=='Starlight'
  group.receiveShadow=true
  objects.forEach((o,i)=>{
    if(o.name.startsWith('Bulb')){
      const tint=[0xff2345,0x15dfcd,0x758bff,0xff60ab][Math.floor(i/3)%4]
      group.setColorAt(i,new T.Color(i%3===0?tint:0xffedb0))
    }
    group.setMatrixAt(i,o.matrixWorld)
    o.userData.refresh=()=>{
      group.setMatrixAt(i,o.matrixWorld)
      group.instanceMatrix.needsUpdate=true
    }
  })
  scene.add(group)
}
const bulbs=new T.BufferGeometry().setFromPoints(lights)
const lightColors=new Float32Array(lights.length*3)
bulbs.setAttribute('color',new T.BufferAttribute(lightColors,3))
const twinkle=new T.Points(bulbs,new T.PointsMaterial({
  map:halo,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.79
}))
scene.add(twinkle)
const strands=[0xff365e,0x29ffc5,0x60a4ff,0xff56be].map(c=>new T.Color(c))
const aureole=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffac36,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(aureole)
const gleam=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0}},
  vertexShader:`varying vec2 v;
    void main(){
      v=uv*2.-1.;
      vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      p.xy+=v*.92;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`varying vec2 v;
    uniform float time;
    void main(){
      float r=length(v);
      float a=atan(v.y,v.x);
      float pulse=.58+.42*sin(time*2.9);
      float crossLight=pow(abs(cos(2.*a)),64.)*max(0.,1.-r);
      float rays=pow(abs(sin(5.*a)),32.)*max(0.,1.-r*1.55);
      float core=pow(max(0.,1.-r*2.6),3.);
      gl_FragColor=vec4(1.,.86,.49,core+(.38+.62*pulse)*(crossLight+rays));
    }`
}))
scene.add(gleam)
const modeButton=$('weather'), modes=$('weatherList')
let mode='飘雪',day=false,daylight=0
function menu(open){
  modes.hidden=!open
  modeButton.setAttribute('aria-expanded',String(open))
  $('hint').style.visibility=open?'hidden':'visible'
}
modeButton.onclick=()=>menu(modes.hidden)
const hint=$('hint')
let hintTimer
function message(text){
  hint.textContent=text
  hint.style.opacity=1
  clearTimeout(hintTimer)
  hintTimer=setTimeout(()=>hint.style.opacity=0,4800)
}
$('day').onclick=()=>{
  day=!day
  $('day').querySelector('span').textContent=day?'夜晚':'白天'
  $('day').setAttribute('aria-label',day?'切换到夜晚':'切换到白天')
  $('day').querySelector('svg').innerHTML=day?'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>':sunIcon
  menu(false)
}
const sunIcon=$('day').querySelector('svg').innerHTML
const song=$('boxTrack')
song.volume=.65
$('music').onclick=async()=>{
  menu(false)
  if(!song.paused)return song.pause()
  try{await song.play()}catch{message('请再点一下八音盒播放')}
}
song.onplaying=()=> $('music').setAttribute('aria-pressed','true')
song.onpause=()=> $('music').setAttribute('aria-pressed','false')
const weatherCount=5400
const drops=new Float32Array(weatherCount*3)
for(let i=0;i<weatherCount;i++){
  drops[3*i]=Math.random()*17-8.5
  drops[3*i+1]=Math.random()*14
  drops[3*i+2]=Math.random()*17-8.5
}
const precipitation=new T.BufferGeometry()
precipitation.setAttribute('position',new T.BufferAttribute(drops,3))
const flakes=new T.Points(precipitation,new T.PointsMaterial({color:0xf1faff,size:.068,map:haloTexture(true),transparent:true,depthWrite:false,opacity:.81}))
flakes.frustumCulled=false
const streaks=new T.BufferGeometry()
streaks.setAttribute('position',new T.BufferAttribute(new Float32Array(weatherCount*6),3))
const rain=new T.LineSegments(streaks,new T.LineBasicMaterial({transparent:true,color:0xb3dcff,opacity:.43,depthWrite:false}))
rain.frustumCulled=false
scene.add(flakes,rain)
function weather(next){
  mode=next
  rain.visible=mode==='下雨'
  flakes.visible=mode==='飘雪'||mode==='大雪'
  precipitation.setDrawRange(0,mode==='大雪'?weatherCount:1600)
  flakes.material.size=mode==='大雪'?.096:.061
  sky.material.uniforms.storm.value=mode==='大雪'||rain.visible?1:0
  modeButton.querySelector('span').textContent=mode
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  menu(false)
}
for(const b of modes.children)b.onclick=()=>weather(b.dataset.mode)
weather(mode)
function fall(dt,t){
  if(mode==='晴天')return
  const wet=rain.visible,fast=mode==='大雪'
  const lines=streaks.attributes.position.array
  for(let i=0;i<(wet||fast?weatherCount:1600);i++){
    const j=3*i
    drops[j+1]-=dt*(wet?10:(fast?1.65:.69)+.35*Math.sin(i))
    drops[j]+=dt*(wet?1.1:(fast?.64:.15)+.25*Math.sin(t*1.3+i))
    if(drops[j]>8.5)drops[j]-=17
    if(drops[j]<-8.5)drops[j]+=17
    if(drops[j+1]<0)drops[j+1]+=14
    if(wet){
      lines[2*j]=drops[j]
      lines[2*j+1]=drops[j+1]
      lines[2*j+2]=drops[j+2]
      lines[2*j+3]=drops[j]-.023
      lines[2*j+4]=drops[j+1]+.21
      lines[2*j+5]=drops[j+2]
    }
  }
  ;(wet?streaks:precipitation).attributes.position.needsUpdate=true
}
const toy=new T.Group()
scene.add(toy)
const sphere=new T.SphereGeometry(1,24,16)
function piece(parent,color,x,y,z,w,h=w,d=w){
  const part=new T.Mesh(sphere,new T.MeshStandardMaterial({color,roughness:.56}))
  part.scale.set(w,h,d)
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
const toys=['熊','兔','雪'].map(kind=>{
  const model=new T.Group()
  toy.add(model)
  const bear=kind==='熊',bunny=kind==='兔'
  const fur=bear?0xbc692e:0xfff6e8
  piece(model,fur,0,.34,0,.36,.4,.33)
  piece(model,fur,0,.83,0,.415,.37,.37)
  piece(model,0xcd1034,0,.56,0,.38,.105,.34)
  piece(model,0xc81030,.19,.38,.32,.08,.22,.045).rotation.z=.22
  for(const sign of [-1,1]){
    piece(model,0x231413,sign*.15,.88,.344,.047,.052,.038)
    piece(model,0xffffff,sign*.15+.01,.895,.379,.012)
    piece(model,fur,sign*.36,.38,0,.122,.215,.136).rotation.z=sign*.72
    if(bunny||bear){
      const ear=piece(model,fur,sign*.25,1.14,0,.147,bear?.15:.36,.106)
      ear.rotation.z=-sign*.29
      piece(model,0xf4aa92,sign*.26,1.16,.064,.09,bear?.091:.235,.062).rotation.z=ear.rotation.z
      piece(model,fur,sign*.22,.09,.18,.15,.122,.15)
    }
  }
  if(bear||bunny){
    piece(model,0xffdfb1,0,.743,.34,.167,.12,.065)
    piece(model,bear?0x371a11:0xe89595,0,.78,.406,.065,.048,.026)
  }else{
    piece(model,0xf77a20,0,.79,.4,.06,.06,.145)
    piece(model,0x11374a,0,1.14,0,.424,.05,.392)
    piece(model,0x11374a,0,1.23,0,.282,.242,.275)
    piece(model,0xd31227,0,1.195,0,.29,.055,.28)
    piece(model,0xfff6e8,0,1.47,0,.077)
    for(const y of [.2,.36])piece(model,0x31221c,0,y,.33,.035)
  }
  return model
})
const burst=new T.BufferGeometry()
const sparks=new T.Points(burst,new T.PointsMaterial({map:halo,color:0xffc353,size:.15,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
burst.setAttribute('position',new T.BufferAttribute(new Float32Array(180),3))
sparks.frustumCulled=false
scene.add(sparks)
let opened,started=0,previous=-1
toy.visible=sparks.visible=false
function resetGift(){
  if(!opened)return
  opened.lid.rotation.x=0
  opened.lid.position.y=.83
  refreshGift()
  opened=null
  toy.visible=sparks.visible=false
}
function refreshGift(){
  opened.lid.updateMatrixWorld(true)
  opened.lid.traverse(o=>o.userData.refresh?.())
}
function unwrap(root){
  resetGift()
  const lid=root.children.find(o=>o.name.startsWith('Lid'))
  opened={root,lid}
  previous=(previous+1+Math.floor(Math.random()*2))%3
  toys.forEach((o,i)=>o.visible=i===previous)
  started=performance.now()/1000
  hint.style.opacity=0
}
function animateGift(t){
  if(!opened)return
  const elapsed=Math.max(0,t-started)
  if(elapsed>5)return resetGift()
  const {root,lid}=opened
  const raise=Math.max(0,Math.min(1,elapsed*4,(5-elapsed)*3))
  const pop=Math.max(0,Math.min(1,(elapsed-.12)*2.3,(4.8-elapsed)*2.5))
  const bounce=1+2.7*(pop-1)**3+1.7*(pop-1)**2
  lid.rotation.x=-raise*1.93
  lid.position.y=.83+raise*.17
  refreshGift()
  const size=root.scale.x
  const small=size<.35
  const outward=root.position.clone().setY(0).normalize()
  toy.position.copy(root.position).addScaledVector(outward,bounce*(small?.37:.24))
  toy.position.y+=size*.68+bounce*(size*.48+.11)+.036*Math.sin(elapsed*4)
  // Bring the toy past the outermost hanging cards, even for boxes near the trunk.
  const towardViewer=camera.position.clone().sub(toy.position).normalize()
  toy.position.addScaledVector(towardViewer,bounce*(small?.42:1.04))
  toy.scale.setScalar(Math.max(.001,bounce)*(small?.42:.57))
  toy.visible=pop>0
  toy.quaternion.copy(camera.quaternion)
  toy.rotateZ(.095*Math.sin(elapsed*5))
  sparks.visible=elapsed<1.38
  sparks.position.copy(toy.position)
  sparks.material.opacity=Math.max(0,1-elapsed/1.38)
  const pts=burst.attributes.position
  for(let i=0;i<pts.count;i++){
    const r=(.2+.95*Math.abs(Math.sin(i*32)))*elapsed
    pts.setXYZ(i,r*Math.sin(i*2.4),elapsed*(1.8+Math.cos(i*47)-elapsed*1.85),r*Math.cos(i*2.4))
  }
  pts.needsUpdate=true
}
const target=new T.Vector3()
let angle=0,elevation=.088,zoom=1,baseDistance,focus=3.06
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,1800/Math.max(innerWidth,innerHeight)))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  baseDistance=Math.max(innerHeight<530?8.85:9.42,4.59/camera.aspect)/(.788)
  focus=innerHeight<530?3.42:3.08
}
function orbit(){
  target.set(0,focus,0)
  const radius=baseDistance/zoom
  camera.position.setFromSphericalCoords(radius,Math.PI/2-elevation,angle).add(target)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  sky.position.copy(camera.position)
  crown.rotation.y=angle
  crown.updateMatrixWorld(true)
  crown.userData.refresh()
  aureole.position.copy(crown.position).addScaledVector(camera.position.clone().sub(crown.position).normalize(),.21)
  gleam.position.copy(aureole.position)
}
window.addEventListener('resize',resize)
resize()
$('home').onclick=()=>{
  angle=0
  zoom=1
  elevation=.088
  resize()
  resetGift()
  menu(false)
}
const touches=new Map()
let moved=false,pinching=false,startX,startY
let treeTime=0,solo=null
const picker=$('picker'),shoot=$('shoot'),preview=$('preview')
function pick(){
  menu(false)
  picker.hidden=false
  $('cancel').focus()
}
$('options').onclick=$('reselect').onclick=pick
$('cancel').onclick=()=>picker.hidden=true
picker.onclick=e=>{if(e.target===picker)picker.hidden=true}
function portrait(id){
  if(solo===null)$('home').click()
  solo=id
  album.setSolo(id)
  picker.hidden=true
  hint.style.opacity=0
  $('controls').parentElement.hidden=$('extras').hidden=id!==null
  shoot.hidden=id===null
  Array.from($('grid').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)))
}
for(let i=0;i<album.count;i++){
  const b=document.createElement('button')
  b.style.backgroundPosition=(i%6)*20+'% '+Math.floor(i/6)*20+'%'
  b.setAttribute('aria-label','头像 '+(i+1))
  b.onclick=()=>portrait(i)
  $('grid').append(b)
}
$('leave').onclick=()=>portrait(null)
$('snap').onclick=()=>{
  // Render a clean high-resolution frame only for the still photo.
  const ratio=renderer.getPixelRatio()
  try{
    renderer.setPixelRatio(Math.min(2160/Math.max(innerWidth,innerHeight),Math.sqrt(2600000/(innerWidth*innerHeight))))
    orbit()
    album.turn(angle,treeTime,canvas.height)
    renderer.render(scene,camera)
    $('picture').src=$('save').href=canvas.toDataURL('image/png')
    preview.hidden=false
  }finally{
    renderer.setPixelRatio(ratio)
  }
}
$('back').onclick=()=>preview.hidden=true
window.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  if(!preview.hidden)preview.hidden=true
  else if(!picker.hidden)picker.hidden=true
  else if(solo!==null)portrait(null)
})
function changePositions(){
  menu(false)
  album.shuffle(treeTime)
  hint.style.opacity=0
  $('shuffle').animate([{transform:'scale(.94)'},{transform:'scale(1.05)'},{transform:'none'}],{duration:330})
}
$('shuffle').onclick=changePositions
function separation(){
  const [a,b]=touches.values()
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
canvas.onpointerdown=e=>{
  menu(false)
  pinching=touches.size>0
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  moved=touches.size>1
  startX=e.clientX
  startY=e.clientY
}
const clamp=T.MathUtils.clamp
canvas.onpointermove=e=>{
  const old=touches.get(e.pointerId)
  if(!old)return
  const x=e.clientX,y=e.clientY
  if(Math.hypot(x-startX,y-startY)>5)moved=true
  const dist=touches.size===2?separation():0
  touches.set(e.pointerId,{x,y})
  if(dist){
    zoom=clamp(zoom*separation()/dist,.77,2.65)
    focus=clamp(focus+(y-old.y)*.008,.85,5.4)
  }else if(moved&&!pinching){
    angle-=(x-old.x)*.009
    elevation=clamp(elevation+(y-old.y)*.006,0,1.39)
  }
}
canvas.onwheel=e=>{
  zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.77,2.65)
}
canvas.onpointercancel=e=>touches.delete(e.pointerId)
canvas.onpointerup=e=>{
  touches.delete(e.pointerId)
  if(touches.size)return
  if(moved)return
  if(solo!==null){
    shoot.hidden=!shoot.hidden
    return
  }
  const candidates=[]
  for(const root of parcels){
    const pos=root.position.clone()
    pos.y+=root.scale.x*.56
    if(elevation<.52 && pos.x*camera.position.x+pos.z*camera.position.z<-.3)continue
    const range=pos.distanceTo(camera.position)
    const radius=Math.max(19,root.scale.x*innerHeight*.89/range)
    pos.project(camera)
    const distance=Math.hypot((pos.x+1)*innerWidth/2-e.clientX,(1-pos.y)*innerHeight/2-e.clientY)
    if(distance<radius)candidates.push({root,score:distance/radius+range*.21})
  }
  const hit=candidates.sort((a,b)=>a.score-b.score)[0]
  if(hit?.root===surpriseBox){
    resetGift()
    surprise.open()
  }else if(album.select(e.clientX,e.clientY)){
    resetGift()
    hint.style.opacity=0
  }else if(hit&&hit.root!==opened?.root)unwrap(hit.root)
  else resetGift()
}
let then=0,treeVisible=false
document.addEventListener('visibilitychange',()=>{treeVisible=false})
const nightFog=new T.Color(0x193758),dayFog=new T.Color(0xb4d6ef)
function draw(ms){
  const t=ms/1000
  const elapsed=Math.max(0,t-then)
  const dt=Math.min(.06,elapsed)
  then=t
  if(!viewer.hidden || !preview.hidden || document.hidden){
    treeVisible=false
    return
  }
  if(treeVisible)treeTime+=elapsed
  treeVisible=true
  orbit()
  album.turn(angle,treeTime,canvas.height)
  $('shuffle').disabled=album.moving
  animateGift(t)
  fall(dt,t)
  daylight=clamp(daylight+dt*(day?1.5:-1.5),0,1)
  updateVillage(t,daylight)
  updateSky(t,daylight,sky.material.uniforms.storm.value)
  updateFlight(t,angle)
  sky.material.uniforms.day.value=daylight
  scene.fog.color.lerpColors(nightFog,dayFog,daylight)
  scene.fog.density=.018+sky.material.uniforms.storm.value*.016
  ambient.intensity=.85+daylight*1.5
  key.intensity=(1.12+daylight*2.3)*(1-.48*sky.material.uniforms.storm.value)
  rim.intensity=2.5-daylight
  ground.material.color.setRGB(.095+daylight*.25,.184+daylight*.24,.34+daylight*.21)
  aureole.scale.setScalar(2.45+.24*Math.sin(t*2))
  aureole.material.opacity=.92-.4*daylight
  gleam.material.uniforms.time.value=t
  crown.material.emissiveIntensity=.57+.24*Math.sin(t*2.9)
  for(let i=0;i<lights.length;i++){
    const bright=(1.4+Math.sin(i*17+t*(2+i%3*.45))*.65)*(1-.51*daylight)
    const color=i%3===0?strands[Math.floor(i/3)%strands.length]:null
    lightColors[3*i]=bright*(color?.r??1)
    lightColors[3*i+1]=bright*(color?.g??.39)
    lightColors[3*i+2]=bright*(color?.b??.075)
  }
  bulbs.attributes.color.needsUpdate=true
  renderer.render(scene,camera)
  if(surprise.active)surprise.draw()
}
draw(performance.now())
renderer.setAnimationLoop(draw)
$('cover').style.opacity=0
setTimeout(()=>$('cover')?.remove(),500)
message('滑动旋转 · 点头像看祝福')

