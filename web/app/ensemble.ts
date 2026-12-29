import type {Arrangement} from "./arrangement";
import type {Score} from "./scores";

export type Settings={bpm:number;from:number;to:number;loop:boolean;step:number;count:boolean};
export type Frame={time:number;tempo:number;pass:number;count:number};
export type Channel="lead"|"backing"|"click";

function tone(bus:GainNode,hz:number,at:number,length:number,level:number,type:OscillatorType){
  const ctx=bus.context;
  const wave=ctx.createOscillator(),env=ctx.createGain();
  wave.type=type;
  wave.frequency.value=hz;
  const end=at+length;
  env.gain.setValueAtTime(0,at);
  env.gain.linearRampToValueAtTime(level,at+Math.min(.009,length/5));
  env.gain.exponentialRampToValueAtTime(level*.4,at+length*.75);
  env.gain.linearRampToValueAtTime(0,end);
  wave.connect(env).connect(bus);
  wave.start(at);wave.stop(end);
}

// Schedule notes on the audio clock. The UI clock only paints the playhead.
export function ensemble(score:Score,data:Arrangement,settings:Settings,position:number,
  mix:Record<Channel,boolean>,draw:(f:Frame)=>void,finish:()=>void){
  const ctx=new AudioContext();
  const buses={lead:ctx.createGain(),backing:ctx.createGain(),click:ctx.createGain()};
  for(const key of Object.keys(buses) as Channel[]){
    buses[key].gain.value=mix[key]?1:0;
    buses[key].connect(ctx.destination);
  }
  const countBus=ctx.createGain();countBus.connect(ctx.destination);
  const from=data.bars[settings.from].start,to=data.bars[settings.to].end;
  const initial=position>=from&&position<to?position:from;
  const beat=60/score.bpm;
  function schedule(start:number,at:number,tempo:number,pass:number){
    const scale=score.bpm/tempo;
    for(const part of ["lead","backing"] as const){
      for(const n of data[part]){
        if(n.start>=to||n.end<=start)continue;
        const onset=Math.max(start,n.start);
        const duration=(Math.min(to,n.end)-onset)*scale;
        if(duration<.01)continue;
        tone(buses[part],440*2**((n.midi-69)/12),at+(onset-start)*scale,
          duration*.97,part==="lead" ? .16 : .062,part==="lead"?"triangle":"sine");
      }
    }
    for(let i=Math.ceil(start/beat-1e-6);i<(settings.to+1)*score.beats;i++){
      tone(buses.click,i%score.beats===0?1450:880,at+Math.max(0,i*beat-start)*scale,.044,.09,"sine");
    }
    return {start,at,end:at+(to-start)*scale,tempo,scale,pass};
  }
  const firstBeat=ctx.currentTime+.06;
  const tick=60/settings.bpm;
  const count=settings.count?score.beats:0;
  for(let i=0;i<count;i++)tone(countBus,i?880:1450,firstBeat+i*tick,.05,.11,"sine");
  let current=schedule(initial,firstBeat+count*tick,settings.bpm,1);
  let upcoming:ReturnType<typeof schedule>|undefined;
  let closed=false;
  function stop(){
    if(closed)return;
    closed=true;window.clearInterval(timer);void ctx.close();
  }
  const timer=window.setInterval(()=>{
    const now=ctx.currentTime;
    if(settings.loop&&!upcoming&&now>=current.end-.35){
      upcoming=schedule(from,Math.max(now,current.end),Math.min(180,current.tempo+settings.step),current.pass+1);
    }
    if(now>=current.end){
      if(!upcoming){stop();finish();return}
      current=upcoming;upcoming=undefined;
    }
    draw({time:current.start+Math.max(0,now-current.at)/current.scale,tempo:current.tempo,
      pass:current.pass,count:Math.max(0,Math.min(count,Math.ceil((current.at-now)/tick)))});
  },35);
  return {stop,resume:ctx.resume(),mute:(key:Channel,on:boolean)=>{
    if(!closed)buses[key].gain.setTargetAtTime(on?1:0,ctx.currentTime,.012);
  }};
}
