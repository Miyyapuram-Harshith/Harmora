// Normalized squared difference for one sustained guitar string.
// Only accept a clear local minimum and refine the lag by interpolation.
export function frequency(samples:Float32Array,rate:number){
  const max=Math.ceil(rate/65),count=samples.length-max;
  if(count<max)return null;
  let energy=0;
  for(let i=0;i<count;i++)energy+=samples[i]**2;
  if(energy/count<.000025)return null;
  const scores=new Float64Array(max+1);
  const low=Math.floor(rate/400);
  for(let lag=low;lag<=max;lag++){
    let diff=0,power=0;
    for(let i=0;i<count;i+=2){
      const a=samples[i],b=samples[i+lag];
      diff+=(a-b)**2;
      power+=a*a+b*b;
    }
    scores[lag]=diff/(power||1);
    const p=lag-1;
    if(p>low && scores[p]<.15 && scores[p]<scores[p-1] && scores[p]<=scores[lag]){
      const denominator=scores[p-1]-2*scores[p]+scores[lag];
      const correction=(scores[p-1]-scores[lag])/(2*denominator);
      return rate/(p+correction);
    }
  }
  return null;
}
export function deviation(hz:number,midi:number){
  return Math.round(1200*Math.log2(hz/440)-100*(midi-69));
}
