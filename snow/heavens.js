import * as T from './three.module.js'

function lunarMap(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  const g=ctx.createRadialGradient(180,144,26,256,256,256)
  g.addColorStop(0,'#fffff8')
  g.addColorStop(.88,'#fff7d7')
  g.addColorStop(1,'#def8ff')
  ctx.fillStyle=g
  ctx.beginPath()
  ctx.arc(256,256,255,0,Math.PI*2)
  ctx.fill()
  ctx.clip()
  for(let i=0;i<6700;i++){
    const x=Math.random()*512,y=Math.random()*512
    const shadow=Math.sin(x*.036+y*.012)+Math.cos(y*.041)+Math.cos(x*.063-y*.03)
    const r=(i<80?37:i<400?14:4)*Math.random()
    ctx.fillStyle=shadow>.4?'rgba(92,129,168,.13)':'rgba(255,255,255,.19)'
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function heavens(scene,camera,halo){
  const sky=new T.Group()
  scene.add(sky)
  const p=[],seed=[]
  for(let i=0;i<23500;i++){
    const a=Math.random()*Math.PI*2,y=.009+Math.random()*.72
    const r=Math.sqrt(1-y*y)
    p.push(53*r*Math.sin(a),53*y,53*r*Math.cos(a))
    seed.push(Math.random())
  }
  const field=new T.BufferGeometry()
  field.setAttribute('position',new T.Float32BufferAttribute(p,3))
  field.setAttribute('seed',new T.Float32BufferAttribute(seed,1))
  const starMat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0},alpha:{value:1},size:{value:1}},
    vertexShader:`attribute float seed;
      uniform float time, size;
      varying float light;
      void main(){
        light=(.74+.26*sin(seed*550.+time*(1.+seed*2.)))*smoothstep(.8,4.,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=size*(1.55+pow(seed,9.)*10.5);
      }`,
    fragmentShader:`uniform float alpha;
      varying float light;
      void main(){
        vec2 p=abs(gl_PointCoord-.5)*2.;
        float glow=pow(max(0.,1.-length(p)),4.);
        float ray=max(0.,1.-25.*min(p.x,p.y))*(1.-max(p.x,p.y));
        gl_FragColor=vec4(.82,.93,1.,(glow*1.26+ray*.62)*alpha*light);
      }`
  })
  sky.add(new T.Points(field,starMat))
  const disc=new T.Sprite(new T.SpriteMaterial({map:lunarMap(),fog:false,depthWrite:false}))
  const mist=new T.Sprite(new T.SpriteMaterial({map:halo,color:0x8acfff,blending:T.AdditiveBlending,fog:false,depthWrite:false}))
  disc.scale.setScalar(2.31)
  disc.renderOrder=2
  disc.material.color.setHex(0xeef6ff)
  mist.scale.setScalar(14)
  sky.add(disc,mist)
  return (t,day,storm)=>{
    sky.position.copy(camera.position)
    const alpha=(1-day)*(1-.78*storm)
    starMat.uniforms.alpha.value=alpha
    starMat.uniforms.time.value=t
    starMat.uniforms.size.value=Math.min(2,devicePixelRatio)*1.1
    disc.position.set(Math.min(6.65,13.3*camera.aspect),9.75,-49)
    mist.position.copy(disc.position)
    mist.material.opacity=.97*alpha
    disc.material.opacity=alpha
  }
}
