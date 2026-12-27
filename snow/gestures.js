import {classify,poseLatch} from './pose.js?v=7'
const $=id=>document.getElementById(id)
const paths=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
const label={open:'张手 · 散开',fist:'握拳 · 聚合',pinch:'捏合 · 看照片',none:'请保持手势'}

export function gestures(onPose,prepare,findTarget){
  const panel=$('handPanel'),toggle=$('handToggle'),hud=$('handHud')
  const focus=$('handFocus'),pointer=$('pointer'),state=$('handState'),error=$('handError')
  const ctx=$('skeleton').getContext('2d')
  let live=null
  function guide(open){
    panel.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    error.textContent=''
    error.hidden=true
  }
  function stop(){
    const session=live
    live=null
    guide(false)
    if(session){
      clearTimeout(session.timer)
      clearTimeout(session.timeout)
      session.worker?.terminate()
      session.detector?.close()
      session.stream?.getTracks().forEach(track=>track.stop())
      session.video.srcObject=null
      session.video.remove()
    }
    toggle.setAttribute('aria-pressed','false')
    focus.hidden=pointer.hidden=hud.hidden=true
    ctx.clearRect(0,0,288,216)
  }
  function fail(s,msg){
    if(live!==s)return
    stop()
    guide(true)
    error.textContent=msg
    error.hidden=false
  }
  function display(s,points){
    if(live!==s)return
    const video=s.video
    const pose=classify(points,video.videoWidth/video.videoHeight)
    const now=performance.now()
    const fire=s.latch(pose,now)
    ctx.clearRect(0,0,288,216)
    if(!points){
      focus.hidden=pointer.hidden=true
      state.textContent='请将手放进画面'
      s.point=null
      return
    }
    const x=i=>288*(1-points[i].x),y=i=>216*points[i].y
    ctx.lineWidth=3
    ctx.strokeStyle='#86eaff'
    ctx.beginPath()
    for(const path of paths){
      ctx.moveTo(x(path[0]),y(path[0]))
      for(const i of path.slice(1))ctx.lineTo(x(i),y(i))
    }
    ctx.stroke()
    for(let i=0;i<21;i++){
      ctx.fillStyle=i===4||i===8?'#ffce74':'#f6fcff'
      ctx.beginPath()
      ctx.arc(x(i),y(i),i===4||i===8?5.2:3.2,0,Math.PI*2)
      ctx.fill()
    }
    const aim={x:(x(4)+x(8))/576,y:(y(4)+y(8))/432}
    if(!s.point)s.point=aim
    else for(const key of ['x','y'])s.point[key]+=(aim[key]-s.point[key])*.47
    pointer.style.left=s.point.x*100+'%'
    pointer.style.top=s.point.y*100+'%'
    pointer.hidden=pose==='fist'||!$('viewer').hidden
    const target=pointer.hidden?null:findTarget(s.point.x*innerWidth,s.point.y*innerHeight)
    focus.hidden=!target
    if(target){
      focus.style.left=target.x+'px'
      focus.style.top=target.y+'px'
      focus.style.width=target.size+13+'px'
      focus.style.height=target.size*1.13+13+'px'
    }
    state.textContent=label[pose]
    if(fire)onPose(pose,s.point)
  }
  function schedule(s){
    if(live===s)s.timer=setTimeout(()=>frame(s),s.detector?95:48)
  }
  async function frame(s){
    if(live!==s)return
    const video=s.video
    if(video.readyState<2||s.previous===video.currentTime)return schedule(s)
    s.previous=video.currentTime
    try{
      if(s.detector){
        const result=s.detector.detectForVideo(video,performance.now())
        display(s,result.landmarks[0]||null)
        schedule(s)
      }else{
        const frame=await createImageBitmap(video)
        if(live!==s){frame.close();return}
        s.worker.postMessage({frame,time:performance.now()},[frame])
      }
    }catch{
      if(!s.detector)return fallback(s)
      fail(s,'识别中断，请重新开启手势。')
    }
  }
  function ready(s){
    if(live!==s)return
    clearTimeout(s.timeout)
    state.textContent='请将手放进画面'
    s.previous=-1
    schedule(s)
  }
  async function fallback(s){
    if(live!==s||s.fallback)return
    s.fallback=true
    s.worker?.terminate()
    try{
      const {HandLandmarker,FilesetResolver}=await import('./hands/vision.js')
      const set=await FilesetResolver.forVisionTasks(new URL('./hands',import.meta.url).href)
      if(live!==s)return
      const detector=await HandLandmarker.createFromOptions(set,{
        baseOptions:{modelAssetPath:new URL('./hands/hand_landmarker.task',import.meta.url).href,delegate:'CPU'},
        runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.48,minTrackingConfidence:.5
      })
      if(live!==s){detector.close();return}
      s.detector=detector
      ready(s)
    }catch{fail(s,'手势模型加载失败。请检查网络后重试，或点「散开」体验。')}
  }
  async function start(){
    stop()
    prepare()
    const video=document.createElement('video')
    video.playsInline=true
    video.muted=true
    video.setAttribute('webkit-playsinline','')
    video.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:.001;pointer-events:none'
    document.body.append(video)
    const s=live={video,latch:poseLatch()}
    hud.hidden=false
    state.textContent='等待授权'
    toggle.setAttribute('aria-pressed','true')
    if(!navigator.mediaDevices?.getUserMedia){
      fail(s,'当前浏览器无法使用摄像头。可在电脑 Chrome 或 Edge 打开此链接，或用「散开」按钮。')
      return
    }
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false})
      if(live!==s){stream.getTracks().forEach(t=>t.stop());return}
      s.stream=stream
      stream.getVideoTracks()[0].onended=()=>fail(s,'摄像头已断开，请检查设备后重试。')
      video.srcObject=stream
      s.timeout=setTimeout(()=>fail(s,'识别加载较慢，请检查网络后重试。'),90000)
      await video.play()
      if(live!==s)return
      state.textContent='加载手势模型…'
    }catch(e){
      fail(s,e.name==='NotAllowedError'?'未获得摄像头权限。请允许此网站使用摄像头，或点「散开」。':'摄像头不可用，请检查是否已连接或被占用。也可点「散开」。')
      return
    }
    if(!window.Worker||!window.createImageBitmap||!window.OffscreenCanvas)return fallback(s)
    try{
      s.worker=new Worker(new URL('./hand-worker.js?v=7',import.meta.url))
      s.worker.onmessage=({data})=>{
        if(live!==s||s.fallback)return
        if(data.ready)return ready(s)
        if(data.error)return fallback(s)
        display(s,data.points)
        schedule(s)
      }
      s.worker.onerror=()=>fallback(s)
      s.worker.postMessage({init:true})
    }catch{fallback(s)}
  }
  toggle.onclick=()=>{if(live)stop();else{prepare();guide(panel.hidden)}}
  $('handStart').onclick=start
  $('handCancel').onclick=$('handStop').onclick=stop
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',stop)
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)stop()})
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target))guide(false)
  })
  return {stop}
}
