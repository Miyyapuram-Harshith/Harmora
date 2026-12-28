// Practice-sheet transforms never mutate detected pitches or the local player.
const names="C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
const natural:Record<string,number>={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mod=(n:number)=>(n%12+12)%12;
function pc(s:string){return mod(natural[s[0]]+(s[1]==="♯"?1:s[1]==="♭"?-1:0))}
const intervals:Record<string,number[]>={
  "":[0,4,7],m:[0,3,7],dim:[0,3,6],aug:[0,4,8],sus2:[0,2,7],sus4:[0,5,7],
  "5":[0,7],"6":[0,4,7,9],m6:[0,3,7,9],"7":[0,4,7,10],maj7:[0,4,7,11],
  m7:[0,3,7,10],"ø7":[0,3,6,10],dim7:[0,3,6,9],add9:[0,4,7,14],
  "9":[0,4,7,10,14],m9:[0,3,7,10,14],maj9:[0,4,7,11,14]
};
export function transform(input:string,shift=0,simple=false){
  const parts=/^([A-G][♯♭]?)([^/]*)(?:\/([A-G][♯♭]?))?$/.exec(input.replaceAll("#","♯").replaceAll("b","♭"));
  if(!parts || !Object.hasOwn(intervals,parts[2]))return null;
  const root=mod(pc(parts[1])+shift);
  let quality=parts[2];
  if(simple && intervals[quality].length>3)quality=quality==="ø7"||quality==="dim7"?"dim":/^m(?!aj)/.test(quality)?"m":"";
  const bass=parts[3]&&!simple?mod(pc(parts[3])+shift):root;
  const tones=intervals[quality].map(n=>mod(n+root));
  if(!tones.includes(bass))tones.push(bass);
  return {label:names[root]+quality+(bass===root?"":"/"+names[bass]),bass,tones,
    keys:[bass,...tones.filter(n=>n!==bass).sort((a,b)=>mod(a-bass)-mod(b-bass))].map(n=>names[n])};
}
export type SymbolInfo=NonNullable<ReturnType<typeof transform>>;
export type Cue={start:number;end:number;label:string;section?:string;words?:string};

export function parseSheet(text:string,bpm:number){
  if(!Number.isFinite(bpm)||bpm<30||bpm>240)throw Error("Use 30–240 BPM.");
  const cues:Cue[]=[];
  let section="";
  for(const line of text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)){
    if(/^\[[^\]]+\]$/.test(line) && !transform(line.slice(1,-1))){
      section=line.slice(1,-1);continue;
    }
    const parts=line.includes("[")?[...line.matchAll(/\[([^\]]+)\]([^\[]*)/g)].map(m=>[m[1],m[2].trim()]):
      line.split(/[\s|]+/).filter(Boolean).map(label=>[label,""]);
    if(!parts.length || (line.includes("[") && (!line.startsWith("[")||parts.length!==line.split("[").length-1)))
      throw Error("Start each lyric line with a chord in square brackets.");
    for(const [label,words] of parts){
      if(!transform(label))throw Error("Unsupported chord “"+label+"”. Check the chord spelling.");
      if(cues.length>=500)throw Error("Keep the sheet under 501 chords.");
      const bar=240/bpm;
      cues.push({start:cues.length*bar,end:(cues.length+1)*bar,label,section,words});
    }
  }
  if(!cues.length)throw Error("Enter at least one chord.");
  return cues;
}

// Search contiguous strummable strings. Reject shapes with wrong bass,
// missing chord tones, more than four fretted strings or a wide stretch.
export function voicing(info:SymbolInfo,uke=false){
  const open=uke?[67,60,64,69]:[40,45,50,55,59,64];
  const result:{frets:number[];cost:number}[]=[];
  for(let skip=0;skip<=open.length-info.tones.length;skip++){
    const frets=Array<number>(open.length).fill(-1);
    function visit(i:number,held:number[],notes:number[]){
      if(i===open.length){
        if(mod(Math.min(...notes))!==info.bass||new Set(notes.map(mod)).size!==info.tones.length)return;
        const cost=skip*2+Math.max(...frets)+held.reduce((a,b)=>a+b,0)/4;
        result.push({frets:[...frets],cost});return;
      }
      for(const tone of info.tones){
        const fret=mod(tone-open[i]);
        const next=fret?[...held,fret]:held;
        if(next.length>4||Math.max(...next)-Math.min(...next)>3)continue;
        frets[i]=fret;
        visit(i+1,next,[...notes,open[i]+fret]);
      }
    }
    visit(skip,[],[]);
  }
  return result.sort((a,b)=>a.cost-b.cost).slice(0,3).map(r=>r.frets);
}
export function clock(seconds:number){
  return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
}

// Collapse nearly contiguous harmonic fragments, never authored bars.
export function chordChanges(cues:Cue[]){
  const result:Cue[]=[];
  for(const cue of cues){
    const last=result.at(-1);
    if(last && last.label===cue.label && cue.start>=last.end && cue.start-last.end<.06)
      last.end=cue.end;
    else result.push({...cue});
  }
  return result;
}
