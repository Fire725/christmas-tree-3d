// Finger extension is relative to palm size and the finger's base joint,
// so changing a hand's distance to the lens or rolling it does not change the pose.
export function classify(points,aspect=1){
  if(!points || points.length!==21)return 'none'
  const dist=(i,j)=>Math.hypot((points[i].x-points[j].x)*aspect,points[i].y-points[j].y)
  const width=dist(5,17),length=dist(0,9)
  const size=Math.max(width,length*.8)
  if(size<.046)return 'none'
  let straight=0,folded=0,otherUp=0
  for(const start of [5,9,13,17]){
    const tip=start+3,pip=start+1
    const total=dist(start,pip)+dist(pip,pip+1)+dist(pip+1,tip)
    const reach=dist(start,tip)/(total||1)
    const away=(dist(0,tip)-dist(0,pip))/size
    if(reach>.78 && away>.12){
      straight++
      if(start!==5)otherUp++
    }
    if(reach<.69 || away<.024)folded++
  }
  const pinch=dist(4,8)/size
  if(pinch<.36 && otherUp>=2)return 'pinch'
  if(folded>=3 && straight===0)return 'fist'
  if(straight>=3 && pinch>.59)return 'open'
  return 'none'
}

// Emit once per deliberate pose. Losing landmarks for a few frames must
// neither close a photo nor cause a second selection on a held pinch.
export function poseLatch(){
  let pending='',committed='',since=0,frames=0
  return (pose,time)=>{
    if(pose!==pending){
      pending=pose
      since=time
      frames=1
      return false
    }
    frames++
    const hold=pose==='none'?410:pose==='pinch'?125:170
    if(time-since<hold || frames<3 || committed===pose)return false
    committed=pose
    return pose!=='none'
  }
}
