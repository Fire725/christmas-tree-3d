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

function numbers(stage){
  const rim=new T.MeshStandardMaterial({color:0xffac34,metalness:.64,roughness:.23,emissive:0x411700})
  return digitShapes().map((shape,index)=>{
    const geometry=new T.ExtrudeGeometry(shape,{
      depth:.47,bevelEnabled:true,bevelSegments:6,bevelSize:.057,bevelThickness:.072,curveSegments:36
    })
    geometry.center()
    const enamel=new T.MeshStandardMaterial({
      color:index?0xffb726:0xed1033,metalness:.29,roughness:.24,emissive:index?0x683006:0x560116
    })
    const digit=new T.Mesh(geometry,[enamel,rim])
    stage.add(digit)
    return digit
  })
}

function background(stage){
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{time:{value:0},aspect:{value:1}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time,aspect;
      void main(){
        vec2 uv=p*vec2(max(1.,aspect),max(1.,1./aspect));
        float a=atan(uv.y,uv.x);
        float radius=length(uv);
        float light=pow(max(0.,cos(14.*a+time*.55)),3.)*.065;
        vec3 sky=mix(vec3(.005,.018,.061),vec3(.037,.184,.209),exp(-1.35*radius*radius));
        sky+=vec3(.96,.56,.26)*light*exp(-radius);
        sky+=vec3(.15,.056,.017)*exp(-4.*radius);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  })
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),material)
  sky.frustumCulled=false
  sky.renderOrder=-1
  stage.add(sky)
  return material.uniforms
}

function confetti(stage){
  const count=200
  const centers=new T.BufferAttribute(new Float32Array(count*3),3)
  const geo=new T.OctahedronGeometry(.024)
  const stars=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),count)
  stars.frustumCulled=false
  const colors=[0xffce61,0xfff4df,0x7ffff0,0xff5358]
  for(let i=0;i<count;i++){
    centers.setXYZ(i,Math.random()*Math.PI*2,Math.random(),Math.random()*.9+.35)
    stars.setColorAt(i,new T.Color(colors[i%colors.length]))
  }
  const star=new T.Object3D()
  stage.add(stars)
  return t=>{
    for(let i=0;i<count;i++){
      const angle=centers.getX(i)+t*.095
      const distance=(centers.getY(i)+t*.17)%1
      const r=.42+distance*4.7
      star.position.set(r*Math.cos(angle),r*Math.sin(angle),-.55)
      star.rotation.z=angle
      star.scale.set((1+distance*3)*centers.getZ(i),.82,1)
      star.updateMatrix()
      stars.setMatrixAt(i,star.matrix)
    }
    stars.instanceMatrix.needsUpdate=true
  }
}

export function makeSurprise(renderer,environment){
  const stage=new T.Scene()
  stage.environment=environment
  stage.environmentIntensity=.8
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,30)
  camera.position.z=8
  const sun=new T.DirectionalLight(0xfff4de,2.8)
  sun.position.set(-4,7,6)
  const edge=new T.DirectionalLight(0xffce7d,3.7)
  edge.position.set(4,3,-2)
  stage.add(sun,edge,new T.HemisphereLight(0xfffff2,0xb36b6f,1.23))
  const sky=background(stage)
  const digits=numbers(stage)
  const drift=confetti(stage)
  function render(time,aspect,thumbnail=false){
    const extent=thumbnail?1.895:2.18
    camera.right=extent*Math.max(1,aspect)
    camera.left=-camera.right
    camera.top=extent*Math.max(1,1/aspect)
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    sky.time.value=time
    sky.aspect.value=aspect
    drift(time)
    digits.forEach((digit,i)=>{
      const sign=i?1:-1
      const phase=sign*1.8
      const kick=thumbnail?0:Math.sin(32*time+phase)*.58+Math.sin(49*time+phase)*.42
      const bounce=thumbnail?0:Math.sin(time*12+phase)
      const intro=thumbnail?1:T.MathUtils.smoothstep(time,0,.32)
      digit.position.set(sign*.911+kick*.052,.092*bounce+.053*kick,0)
      digit.rotation.set(-.20+.065*kick,-sign*.32+.12*bounce+.065*kick,sign*.071+kick*.087)
      digit.scale.setScalar(.75+.25*intro+.026*bounce)
    })
    renderer.render(stage,camera)
  }

  // Use the actual 3D digits for the tree card and menu thumbnail.
  const art=document.createElement('canvas')
  art.width=art.height=512
  renderer.setSize(512,512,false)
  render(0,1,true)
  art.getContext('2d').drawImage(renderer.domElement,0,0,512,512)
  $('mini').src=art.toDataURL('image/png')
  const texture=new T.CanvasTexture(art)
  texture.colorSpace=T.SRGBColorSpace
  const modal=$('special'),audio=$('soundtrack'),music=$('boxTrack')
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
    resumeMusic=!music.paused
    music.pause()
    modal.hidden=false
    $('controls').parentElement.hidden=true
    $('extras').hidden=true
    audio.currentTime=0
    play()
    $('specialExit').focus()
  }
  function close(){
    modal.hidden=true
    audio.pause()
    $('controls').parentElement.hidden=false
    $('extras').hidden=false
    if(resumeMusic)music.play().catch(()=>{})
  }
  button.onclick=()=>audio.paused?play():audio.pause()
  audio.onplay=()=>{button.textContent='暂停'}
  audio.onpause=()=>{button.textContent=audio.ended?'重播':'继续'}
  audio.onended=()=>{button.textContent='重播'}
  audio.ontimeupdate=()=>{
    progress.style.transform='scaleX('+(audio.currentTime/audio.duration||0)+')'
    $('time').textContent='0:'+String(Math.floor(audio.currentTime)).padStart(2,'0')
  }
  $('specialExit').onclick=close
  window.addEventListener('keydown',e=>{
    if(!modal.hidden && e.key==='Escape')close()
  })
  return {
    open,texture,
    get active(){return !modal.hidden},
    draw(){render(audio.currentTime,innerWidth/innerHeight)}
  }
}
