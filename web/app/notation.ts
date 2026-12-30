export const tuning = [40,45,50,55,59,64];
export const strings = ["E","A","D","G","B","e"];
export const names = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
export const pitch = (p:number)=>names[p%12]+(Math.floor(p/12)-1);

export type Frets = (number|null)[] | null;
export type Attack = {start:number; pitches:number[]; frets:Frets};

// A single note can use any fret from low E open to high e fret 20.
// Preserve pitch class when the recorded octave is outside that range.
function individual(midi:number){
  let target=midi;
  while(target<tuning[0])target+=12;
  while(target>tuning[5]+20)target-=12;
  const string=tuning.findLastIndex(base=>base<=target);
  return {string,fret:target-tuning[string],octaves:(target-midi)/12};
}

export function positions({pitches,frets}:Attack){
  const remaining=frets?.flatMap((f,string)=>f===null?[]:[
    {midi:tuning[string]+f,string,fret:f,octaves:0}
  ]) ?? [];
  return pitches.map(midi=>{
    const index=remaining.findIndex(p=>p.midi===midi);
    const {string,fret,octaves}=index<0?individual(midi):remaining.splice(index,1)[0];
    const shift=octaves===0?"":(octaves>0?"↑":"↓")+Math.abs(octaves)+" oct";
    return {key:pitch(midi),tab:strings[string]+"-"+fret,string,fret,shift};
  });
}

export function pairs(a:Attack){
  return positions(a).map(({key,tab,shift})=>({key,tab:shift?tab+" ("+shift+")":tab}));
}

export function columns(a:Attack){
  if(a.frets)return [{frets:a.frets,mark:""}];
  return positions(a).map(({string,fret,shift},i)=>({
    frets:strings.map((_,j)=>j===string?fret:null),
    mark:[a.pitches.length>1?"Pick "+(i+1):"",shift].filter(Boolean).join(" ")
  }));
}

// One fixed-width column per eighth. A number marks a new attack.
export function tabLines(slots:number,notes:{slot:number;string:number;fret:number}[]){
  const lines=strings.map(()=>Array<string>(slots).fill("---"));
  for(const n of notes)lines[n.string][n.slot]=String(n.fret).padEnd(3,"-");
  return lines.map((line,i)=>strings[i]+"|"+line.join("")+"|").reverse().join("\n");
}
