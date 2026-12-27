function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const temp=items[i]
    items[i]=items[j]
    items[j]=temp
  }
  return items
}

// Three independent groups each contribute one of the top three photos.
// Distinct strides break up each trio on the next turn. Since 11 is prime,
// each group visits all 11 offsets before a new draw.
export function positionLottery(){
  const allocations=[
    [1,2,1,2,3,2],
    [1,1,2,2,2,3],
    [1,1,2,2,2,3]
  ]
  const ids=Array.from({length:33},(_,i)=>i)
  let groups,steps,previous,round=0
  return function draw(){
    if(round===0){
      steps=shuffle([3,4,5,6,7,8])
      do{
        const deck=shuffle(ids.slice())
        groups=allocations.map(()=>deck.splice(0,11))
      }while(previous && groups.some(group=>previous.slice(0,3).includes(group[0])))
    }
    const tiers=allocations[0].map(()=>[])
    groups.forEach((group,i)=>{
      let offset=round*steps[i]
      allocations[i].forEach((size,tier)=>{
        for(let j=0;j<size;j++)tiers[tier].push(group[offset++%11])
      })
    })
    const result=[]
    for(const tier of tiers){
      // At a cycle boundary the new deck may overlap the previous tier.
      do{
        shuffle(tier)
      }while(previous && tier.some((id,i)=>id===previous[result.length+i]))
      result.push(...tier)
    }
    previous=result
    round=(round+1)%11
    return result
  }
}
