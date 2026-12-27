function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const temp=items[i]
    items[i]=items[j]
    items[j]=temp
  }
  return items
}

// Advance the three top slots through a shuffled deck. Over 34 draws
// everyone visits the top three times, with no repeats on adjacent draws.
export function positionLottery(){
  const tiers=[3,4,5,6,7,9]
  const count=tiers.reduce((a,b)=>a+b,0)
  let deck,previous,round=0
  return function draw(){
    if(round===0){
      do{
        deck=shuffle(Array.from({length:count},(_,i)=>i))
      }while(previous && deck.slice(0,3).some(id=>previous.slice(0,3).includes(id)))
    }
    const result=[]
    for(const size of tiers){
      const tier=deck.slice(result.length,result.length+size)
      do{
        shuffle(tier)
      }while(previous && tier.some((id,i)=>id===previous[result.length+i]))
      result.push(...tier)
    }
    deck.push(...deck.splice(0,3))
    previous=result
    round=(round+1)%count
    return result
  }
}
