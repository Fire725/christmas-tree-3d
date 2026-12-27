import * as T from './three.module.js'

const $=id=>document.getElementById(id)

function digitShapes(){
  const six=new T.Shape()
  six.moveTo(1.18,2.13)
  six.bezierCurveTo(.53,2.09,.03,1.52,.03,.75)
  six.bezierCurveTo(.03,.26,.34,0,.79,0)
  six.bezierCurveTo(1.25,0,1.56,.32,1.56,.75)
  six.bezierCurveTo(1.56,1.21,1.15,1.55,.61,1.34)
  six.bezierCurveTo(.75,1.6,1.02,1.69,1.29,1.72)
  six.lineTo(1.18,2.13)
  const hole=new T.Path()
  hole.absellipse(.794,.73,.303,.32,0,Math.PI*2,true)
  six.holes.push(hole)
  const seven=new T.Shape()
  seven.moveTo(.035,2.06)
  seven.lineTo(1.53,2.06)
  seven.lineTo(1.53,1.71)
  seven.bezierCurveTo(1.13,1.13,.94,.55,.88,.02)
  seven.lineTo(.285,.02)
  seven.bezierCurveTo(.39,.66,.62,1.18,.943,1.62)
  seven.lineTo(.035,1.62)
  seven.closePath()
  return [six,seven]
}

export function makeSurprise(renderer){
  const stage=new T.Scene()
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,30)
  camera.position.z=8
  const sun=new T.DirectionalLight(0xffffff,3.9)
  sun.position.set(-2,5,8)
  stage.add(sun,new T.HemisphereLight(0xffffff,0x999999,1.1))
  const white=new T.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.38})
  const digits=digitShapes().map((shape,i)=>{
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:.47,bevelEnabled:true,bevelSegments:6,bevelSize:.057,bevelThickness:.072,curveSegments:36
    })
    geometry.center()
    const digit=new T.Mesh(geometry,white)
    digit.position.x=i?.915:-.915
    digit.rotation.set(-.20,i?-.32:.32,0)
    stage.add(digit)
    return digit
  })
  function render(time,aspect){
    camera.right=2.18*Math.max(1,aspect)
    camera.left=-camera.right
    camera.top=2.18*Math.max(1,1/aspect)
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    digits[0].position.y=.38*Math.sin(time*5.6)
    digits[1].position.y=-digits[0].position.y
    renderer.autoClear=false
    renderer.clearDepth()
    renderer.render(stage,camera)
    renderer.autoClear=true
  }
  const modal=$('special'),audio=$('soundtrack'),music=$('musicTrack')
  const button=$('soundButton'),status=$('specialStatus')
  const progress=$('progress').firstElementChild
  let resumeMusic=false
  function play(){
    if(audio.ended)audio.currentTime=0
    status.textContent=''
    audio.play().catch(error=>{
      if(!modal.hidden && error.name!=='AbortError'){
        status.textContent='轻点播放，继续听原声'
        button.textContent='播放'
      }
    })
  }
  function open(){
    if(!modal.hidden)return
    resumeMusic=!music.paused
    music.pause()
    modal.hidden=false
    $('controls').parentElement.hidden=true
    $('extras').hidden=$('actions').hidden=true
    audio.currentTime=0
    $('time').textContent='0:00'
    progress.style.transform='scaleX(0)'
    play()
    $('specialExit').focus()
  }
  function close(){
    modal.hidden=true
    audio.pause()
    $('controls').parentElement.hidden=false
    $('extras').hidden=$('actions').hidden=false
    if(resumeMusic)$('music').click()
    resumeMusic=false
  }
  button.onclick=()=>audio.paused?play():audio.pause()
  audio.onplay=()=>{button.textContent='暂停'}
  audio.onpause=()=>{button.textContent=audio.ended?'重播':'继续'}
  audio.onended=()=>{button.textContent='重播'}
  audio.ontimeupdate=()=>{
    progress.style.transform='scaleX('+(audio.currentTime/audio.duration||0)+')'
    $('time').textContent=Math.floor(audio.currentTime/60)+':'+String(Math.floor(audio.currentTime%60)).padStart(2,'0')
  }
  $('specialExit').onclick=close
  window.addEventListener('keydown',e=>{
    if(!modal.hidden && e.key==='Escape')close()
  })
  return {
    open,
    get active(){return !modal.hidden},
    draw(){render(audio.currentTime,innerWidth/innerHeight)}
  }
}
