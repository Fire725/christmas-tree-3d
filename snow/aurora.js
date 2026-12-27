import * as T from './three.module.js'

// The far field is a continuous sphere. Reflected rays share the same curtains
// as the sky, but use a rippled elevation below the lake horizon.
export function aurora(scene,panorama){
  const pixels=new Uint8Array(256*256)
  for(let i=0;i<pixels.length;i++)pixels[i]=Math.floor(Math.random()*256)
  const noise=new T.DataTexture(pixels,256,256,T.RedFormat)
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.needsUpdate=true
  const sky=new T.Mesh(new T.SphereGeometry(65,64,36),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{panorama:{value:panorama},grain:{value:noise},day:{value:0},storm:{value:0},time:{value:0}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
    uniform sampler2D panorama,grain;
    uniform float day,storm,time;
    float noise(vec2 p){return texture2D(grain,p/256.).r;}
    float curtain(float x,float y,float wave,float speed){
      float t=time*speed;
      float a=x*10.0+t;
      float k=.16+wave+.04*sin(a)+.029*cos(a*1.63+.23*t)+.011*sin(a*3.7-.37*t);
      float line=y-k+.007*(noise(vec2(a*2.,t))-.5);
      float f=exp(-max(0.,line)*19.)*smoothstep(-.029,.009,line);
      float rays=.63+.23*noise(vec2(a*12.+line*6.,.6*t))+.14*noise(vec2(a*36.+line*21.,.7*t));
      return f*rays;
    }
    void main(){
      vec3 d=normalize(dir);
      float x=atan(d.x,-d.z);
      float y=d.y+.049;
      bool below=y<0.;
      float rip=0.;
      if(below){
        vec2 w=vec2(x*16.,170.*y+time*.41);
        rip=noise(w)-.5+.53*(noise(w*3.1)-.5);
        y=-y*(.70+.11*rip)+.007*rip;
        x+=rip*.014;
      }
      vec3 night=mix(vec3(.009,.019,.080),vec3(.060,.118,.24),exp(-y*10.));
      night+=vec3(.055,.137,.20)*exp(-abs(y)*36.);
      float cloud=noise(vec2(x*8.+4.,y*13.))*.64+.36*noise(vec2(x*23.,y*34.));
      night+=vec3(.027,.037,.08)*cloud;
      float sweep=x+.12*y;
      float green=curtain(sweep,y,.02,.15);
      float violet=curtain(sweep+.074,y,.105,.11);
      float band= .43+.57*pow(sin(x*6.+.24*time),2.);
      night+=band*(green*vec3(.035,.58,.55)+violet*vec3(.332,.122,.52));
      night+=vec3(.037,.074,.164)*exp(-abs(y-.13)*16.)*cloud;
      vec3 noon=mix(vec3(.77,.905,1.),vec3(.08,.39,.78),smoothstep(0.,.44,y));
      vec3 col=mix(night,noon,day);
      vec2 uv=vec2(x/3.141593+.60,clamp(.23+y*3.36,.01,.99));
      vec3 rock=texture2D(panorama,uv).rgb;
      vec3 m=mix(vec3(.016,.034,.086)+sqrt(rock)*vec3(.09,.159,.217),sqrt(rock)*.76+.16,day);
      col=mix(m,col,smoothstep(.303,.52,uv.y));
      if(below){
        col=mix(vec3(.008,.026,.084),col,.49+.20*rip);
        col+=vec3(.08,.19,.32)*exp(-abs(y)*13.)*(.45+.4*rip);
        col+=vec3(.04,.137,.22)*exp(-abs(x-.13)*25.)*(.55+rip)*exp(-y*4.);
      }
      col=mix(col,vec3(.12,.16,.25)+.38*day,.44*storm);
      col+=(texture2D(grain,gl_FragCoord.xy/256.).r-.5)/255.;
      gl_FragColor=vec4(col,1.);
    }`
  }))
  scene.add(sky)
  return sky
}
