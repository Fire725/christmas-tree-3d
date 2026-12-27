// Classic worker for MediaPipe's WASM importScripts loader. No frames leave this worker.
let detector
self.onmessage=async({data})=>{
  try{
    if(data.init){
      const {FilesetResolver,HandLandmarker}=await import('./hands/vision.js')
      const set=await FilesetResolver.forVisionTasks(new URL('./hands',self.location.href).href)
      detector=await HandLandmarker.createFromOptions(set,{
        baseOptions:{modelAssetPath:new URL('./hands/hand_landmarker.task',self.location.href).href,delegate:'CPU'},
        runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,
        minHandPresenceConfidence:.48,minTrackingConfidence:.5
      })
      self.postMessage({ready:true})
      return
    }
    const result=detector.detectForVideo(data.frame,data.time)
    self.postMessage({points:result.landmarks[0]||null})
  }catch(error){
    self.postMessage({error:error.message||'hand model error'})
  }finally{
    if(data.frame)data.frame.close()
  }
}
