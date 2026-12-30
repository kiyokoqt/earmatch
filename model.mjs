export const hz=[80,300,2000,4000,8000]
export function round(lo=-6,hi=6,flip=Math.random()<.5){
 const mid=(lo+hi)/2
 const pair=[(lo+mid)/2,(mid+hi)/2]
 if(flip)pair.reverse()
 return {pair,choose:i=>i===2?[(lo+mid)/2,(mid+hi)/2]:pair[i]<mid?[lo,mid]:[mid,hi]}
}
