import type {Score} from "./scores";
import type {SymbolInfo} from "./harmony";

export type PartNote={start:number;end:number;midi:number;bar:number};
export type Bar={start:number;end:number;label:string;section:string};
export type Arrangement={bars:Bar[];lead:PartNote[];backing:PartNote[];length:number};

function midi(token:string){
  const match=/^([A-G])([#b]?)([0-8])$/.exec(token);
  if(!match)throw Error("Invalid score note "+token);
  return (+match[3]+1)*12+"C D EF G A B".indexOf(match[1])+(match[2]==="#"?1:match[2]==="b"?-1:0);
}

// Use integer eighth-note positions in the score, then convert once to seconds.
export function arrange(score:Score,parse:(label:string)=>SymbolInfo|null):Arrangement{
  const eighth=30/score.bpm, width=score.beats*2;
  const phrases=score.melody.split("|");
  const lead:PartNote[]=[],backing:PartNote[]=[];
  const symbols=score.harmony.split(" ");
  if(phrases.length!==symbols.length)throw Error("Unmatched bars");
  const bars=symbols.map((label,bar)=>{
    const chord=parse(label);
    if(!chord)throw Error("Invalid chord "+label);
    const start=bar*width*eighth,end=(bar+1)*width*eighth;
    const tokens=phrases[bar].trim().split(/\s+/);
    if(tokens.length!==width)throw Error(score.title+" has wrong meter in bar "+(bar+1));
    tokens.forEach((note,i)=>{
      if(note===".")return;
      if(note==="-"){
        if(i===0 || tokens[i-1]===".")throw Error("Dangling sustain");
        lead[lead.length-1].end=(bar*width+i+1)*eighth;
      }else lead.push({start:(bar*width+i)*eighth,end:(bar*width+i+1)*eighth,midi:midi(note),bar});
    });
    const bass=36+chord.bass;
    for(const tone of chord.tones){
      const pitch=bass+(tone-chord.bass+12)%12;
      backing.push({start,end,midi:pitch,bar});
    }
    return {label,start,end,section:bar<4?"A":"B"};
  });
  return {bars,lead,backing,length:bars[bars.length-1].end};
}

// Standard MIDI type 1, two tracks, 480 ticks per quarter.
function uint(n:number,size:number){return Array.from({length:size},(_,i)=>(n>>>(8*(size-i-1)))&255)}
function variable(n:number){
  const bytes=[n&127];
  while((n>>>=7)>0)bytes.unshift(128|(n&127));
  return bytes;
}
export function exportMidi(data:Arrangement,bpm:number,beats:number){
  const file=[77,84,104,100,0,0,0,6,0,1,0,2,1,224];
  for(const [channel,part] of [data.lead,data.backing].entries()){
    const track=channel===0?[0,255,81,3,...uint(Math.round(60000000/bpm),3),0,255,88,4,beats,2,24,8]:[];
    const events=part.flatMap(n=>[
      {t:n.start,n:n.midi,on:true},{t:n.end,n:n.midi,on:false}
    ]).sort((a,b)=>a.t-b.t||Number(a.on)-Number(b.on));
    let last=0;
    for(const e of events){
      const tick=Math.round(e.t*bpm*8);
      track.push(...variable(tick-last),(e.on?144:128)+channel,e.n,e.on?(channel?54:86):0);
      last=tick;
    }
    track.push(...variable(Math.round(data.length*bpm*8)-last),255,47,0);
    file.push(77,84,114,107,...uint(track.length,4),...track);
  }
  return new Uint8Array(file);
}
