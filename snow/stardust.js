import * as T from './three.module.js'

const tau=Math.PI*2, rand=Math.random
const turns=7.25
function spiral(u){
  const theta=turns*tau*u+.24
  const radius=2.08*Math.pow(1-u,.91)
  return [Math.sin(theta)*radius,.46+5.59*u,Math.cos(theta)*radius]
}
// Attribute kind: mist, silver filament, orbit on the lake, tiny lamps,
// needles of light, filament halo. All have the same reversible flight path.
export function stardust(scene){
  const p=[],attributes=[],cloud=[]
  function emit(x,y,z,u,kind,size=1){
    p.push(x,y,z)
    attributes.push(u,kind,size,rand())
    const phi=rand()*tau,cos=rand()*2-1
    const distance=.37+Math.pow(rand(),1.36)*5.15
    const r=Math.sqrt(1-cos*cos)*distance
    cloud.push(Math.cos(phi)*r,cos*distance*.75,Math.sin(phi)*r)
  }
  for(let i=0;i<39000;i++){
    const t=1-Math.pow(1-rand(),.68)
    const phase=t*10.7,level=Math.floor(phase)
    const angle=rand()*tau
    const tip=Math.pow(rand(),.48)
    const fold=.73+.27*Math.pow(1-(phase-level),1.3)
    const r=(1.98+.135*Math.cos(angle*(15-level)+level))*Math.pow(1-t,.91)*tip*fold
    const y=.48+5.39*t+.097*Math.sin(3*angle+level)+.17*(1-tip)+.064*(rand()-.5)
    emit(Math.sin(angle)*r,y,Math.cos(angle)*r,t,0,.52+1.4*Math.pow(rand(),4))
  }
  for(let i=0;i<8600;i++){
    const u=i/8600
    const [x,y,z]=spiral(u)
    const spread=i%4===0?.005:.035*rand()
    emit(x+spread*(rand()-.5),y+spread*(rand()-.5),z+spread*(rand()-.5),u,1,.66+rand()*.7)
    if(!(i%6))emit(x,y,z,u,5,1+rand())
    if(!(i%41)){
      const sz=i%123===0?1.22:.82
      emit(x,y,z,u,4,sz)
    }
  }
  for(let i=0;i<5600;i++){
    const a=rand()*tau
    const r=[1.56,1.76,2.02,2.21,2.75][i%5]+Math.pow(rand(),4)*.19
    emit(r*Math.cos(a),.07+rand()*.03,r*Math.sin(a),0,2,.4+rand()*.86)
  }
  for(let i=0;i<145;i++){
    const h=rand()*.86
    const a=rand()*tau, r=1.93*Math.pow(1-h,.97)
    emit(Math.sin(a)*r,.58+h*5.37,Math.cos(a)*r,h,3,.4+.74*rand())
  }

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('motion',new T.Float32BufferAttribute(attributes,4))
  geo.setAttribute('cloud',new T.Float32BufferAttribute(cloud,3))
  const clock={value:0},growth={value:0},burst={value:0},height={value:0},sun={value:0},width={value:1}
  function layer(reflected){
    const shader=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{clock,growth,burst,height,sun,width,reflection:{value:reflected?1:0}},
      vertexShader:`attribute vec4 motion;
        attribute vec3 cloud;
        uniform float clock,growth,burst,height,sun,width,reflection;
        varying vec3 col;
        varying float kind,alpha;
        mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
        void main(){
          float u=motion.x, seed=motion.w;
          kind=motion.y;
          float size=motion.z, wave=sin(seed*276.+clock*(1.+seed*2.2));
          float pulse=pow(max(0.,wave),7.);
          float reveal=kind==2.?1.:smoothstep(-.008,.027,growth-u);
          vec3 q=position;
          float drift=kind==0.?-.095:kind==2.?.12:.078;
          q.xz=rot(clock*drift)*q.xz;
          if(kind==0.){
            q.xz*=1.+.042*wave;
            q.y+=.045*sin(seed*154.+clock*1.31);
          }
          if(kind==2.)q.xz*=1.+.036*sin(clock*.71+position.y*174.);
          vec3 dest=cloud;
          dest.xz=rot(.128*clock+.32*sin(clock*.45+seed*8.))*dest.xz;
          dest.xy=rot(.24*clock+.18*dest.z)*dest.xy;
          dest.xz*=width;
          dest.y+=3.04+.17*wave;
          float mixin=smoothstep(.0,.84+.16*seed,burst);
          float flash=sin(mixin*3.14159);
          q=mix(q,dest,mixin)+vec3(dest.x,dest.y-3.,dest.z)*.17*flash;
          if(reflection>.5){
            q.y*=-.78;
            q.xz+=vec2(.11*wave,.09*sin(seed*66.+clock));
            reveal*=.176*(1.-burst)*max(0.,1.+q.y*.415);
          }
          vec4 eye=modelViewMatrix*vec4(q,1.);
          gl_Position=projectionMatrix*eye;
          float front=smoothstep(10.,14.,-eye.z);
          col=mix(vec3(.38,.63,1.),vec3(.95,.985,1.),seed);
          alpha=(.27+.49*pulse+.2*seed)*(1.-.35*front);
          float diameter=2.65*size;
          if(kind==1.){
            diameter=2.45*size;
            col=vec3(.8,.925,1.);
            alpha=.39+.13*wave;
          }
          if(kind==2.){
            diameter=2.15*size;
            alpha=.28+.54*pulse;
          }
          if(kind==3.){
            diameter=19.*size;
            col=seed>.73?vec3(1.,.29,.21):seed>.48?vec3(1.,.76,.26):seed>.28?vec3(.15,1.,.87):vec3(.68,.42,1.);
            alpha=.73+.22*wave;
          }
          if(kind==4.){
            diameter=24.*size*(.51+pulse);
            col=vec3(.96,.97,1.);
            alpha=.12+.88*pulse;
          }
          if(kind==5.){
            diameter=9.*size;
            alpha=.031+.011*wave;
          }
          if(kind!=3.&&kind!=4.){
            diameter=mix(diameter,(2.+pulse*3.2)*size,mixin);
            alpha=mix(alpha,.20+.65*pulse,mixin);
          }
          col=mix(col,vec3(.98,.80,.95),mixin*seed*.52);
          vec3 daylight=mix(vec3(.025,.14,.45),vec3(.32,.68,.95),seed);
          if(kind==1.||kind==4.||kind==5.)daylight=vec3(.93,1.,1.);
          if(kind==3.)daylight=col;
          col=mix(col,daylight,sun);
          if(kind==0.)alpha*=1.+.48*sun;
          if(kind==1.||kind==5.)diameter*=1.+sun*.32;
          alpha*=reveal*(1.+flash*.7);
          gl_PointSize=max(1.,diameter*height*.013/max(1.,-eye.z));
          if(alpha<.002)gl_Position=vec4(3.,3.,3.,1.);
        }`,
      fragmentShader:`uniform float sun;varying vec3 col;
        varying float kind,alpha;
        void main(){
          vec2 v=abs(gl_PointCoord*2.-1.);
          float r=length(v);
          float a=1.-smoothstep(.03,.97,r);
          vec3 c=col;
          if(kind==3.){
            a=pow(max(0.,1.-r),3.)+.8*(1.-smoothstep(.12,.28,r));
            c+=vec3(.63)*(1.-smoothstep(.0,.16,r));
          }
          if(kind==4.){
            a=pow(max(0.,1.-r),4.)+max(0.,1.-36.*v.x*v.y)*max(0.,1.-r);
          }
          if(kind==5.)a*=a;
          float coverage=clamp(a*alpha,0.,1.);
          gl_FragColor=vec4(c*coverage,coverage*sun);
        }`
    })
    const pts=new T.Points(geo,shader)
    pts.frustumCulled=false
    pts.renderOrder=reflected?-2:0
    scene.add(pts)
    return shader
  }
  layer(true)
  layer(false)
  return (time,progress,amount,h,day,aspect,star)=>{
    clock.value=time
    growth.value=progress*1.04
    burst.value=amount
    height.value=h
    width.value=Math.min(1.16,.48+aspect*.68)
    sun.value=day
    const u=Math.min(1,growth.value)
    star.set(...spiral(u)).applyAxisAngle(new T.Vector3(0,1,0),-time*.078)
    star.y=T.MathUtils.lerp(star.y,3.04,amount)
  }
}
